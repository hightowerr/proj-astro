// Anchored test for UC-9 (customer reaches the cancel control from a message), #164.
//
// Criteria: AC-73 to AC-89.
//
// These walk the real token module, the real senders and the real resume route
// against the test database, with Twilio and Resend mocked. The rendered manage
// page is covered by Human Checks TC1 and TC2.
import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildManageUrl } from "@/lib/booking-url";
import { sendConfirmationRequest } from "@/lib/confirmation";
import { db } from "@/lib/db";
import {
  createManageToken,
  deriveManageToken,
  ensureManageToken,
  validateToken,
} from "@/lib/manage-tokens";
import {
  sendAppointmentReminderEmail,
  sendAppointmentReminderSMS,
  sendBookingConfirmationEmail,
  sendBookingConfirmationSMS,
} from "@/lib/messages";
import { createAppointment } from "@/lib/queries/appointments";
import { createShop } from "@/lib/queries/shops";
import {
  appointments,
  bookingManageTokens,
  messageLog,
  policyVersions,
  user,
} from "@/lib/schema";

const mocks = vi.hoisted(() => ({
  sms: vi.fn(async () => ({ sid: "SM_uc9" })),
  email: vi.fn(async () => ({ success: true })),
}));

vi.mock("@/lib/twilio", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/twilio")>()),
  sendTwilioSms: mocks.sms,
}));
vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendEmail: mocks.email,
}));
vi.mock("@/lib/queries/appointments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/queries/appointments")>()),
  syncAppointmentCalendarEvent: vi.fn(async () => true),
}));

const ORIGIN = "https://uc9.example.com";
const SECRET = "uc9-manage-token-secret-at-least-32-chars";

let userId: string;

const nextWeekday = (hour = 9) => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 2);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  const start = String(hour).padStart(2, "0");
  return new Date(`${date.toISOString().slice(0, 10)}T${start}:00:00.000Z`);
};

const sha256 = (value: string) =>
  createHash("sha256").update(value).digest("hex");

// One owner holds one shop, so a second booking in the same test takes a
// later slot in that shop rather than a second shop.
const createBooking = async (suffix = "", hour = 9) => {
  const shop = await createShop({
    ownerUserId: userId,
    name: "UC9 Shop",
    slug: `uc9-${suffix}${userId.slice(0, 8)}`,
  });

  const result = await createAppointment({
    shopId: shop.id,
    startsAt: nextWeekday(hour),
    customer: {
      fullName: "UC9 Customer",
      phone: `+1202555${Math.floor(1000 + Math.random() * 8999)}`,
      email: `uc9_${randomUUID().slice(0, 8)}@example.com`,
      smsOptIn: true,
      emailOptIn: true,
    },
    paymentsEnabled: false,
  });

  return { shopId: shop.id, appointment: result.appointment };
};

const loadTokenRow = async (appointmentId: string) => {
  const row = await db.query.bookingManageTokens.findFirst({
    where: eq(bookingManageTokens.appointmentId, appointmentId),
  });
  if (!row) throw new Error("Manage token row not found");
  return row;
};

const lastSmsBody = () => {
  const call = mocks.sms.mock.calls.at(-1) as unknown as [{ body: string }];
  return call[0].body;
};

const lastEmailHtml = () => {
  const call = mocks.email.mock.calls.at(-1) as unknown as [{ html: string }];
  return call[0].html;
};

beforeEach(async () => {
  vi.clearAllMocks();
  process.env.MANAGE_TOKEN_SECRET = SECRET;
  process.env.NEXT_PUBLIC_APP_URL = ORIGIN;
  userId = randomUUID();
  await db.insert(user).values({
    id: userId,
    name: "UC9 Owner",
    email: `uc9_${userId}@example.com`,
    emailVerified: true,
  });
});

describe("UC-9 manage link", () => {
  it("AC-73 builds a manage link that addresses the manage page for the appointment", async () => {
    const { appointment } = await createBooking();

    const url = await buildManageUrl(appointment.id);

    expect(url).toBe(`${ORIGIN}/manage/${deriveManageToken(appointment.id)}`);
    expect(url).not.toContain("/book/");
  });

  it("AC-74 derives the same token for one appointment on repeated calls", async () => {
    const { appointment } = await createBooking();

    const first = await ensureManageToken(appointment.id);
    const second = await ensureManageToken(appointment.id);

    expect(first).toBe(second);
    expect(first).toBe(deriveManageToken(appointment.id));
    expect(first).toMatch(/^[0-9a-f]{64}$/);
  });

  it("AC-75 stores only the token hash when it issues a manage token", async () => {
    const { appointment } = await createBooking();

    const token = await ensureManageToken(appointment.id);
    const row = await loadTokenRow(appointment.id);

    expect(row.tokenHash).toBe(sha256(token));
    expect(JSON.stringify(row)).not.toContain(token);
  });

  it("AC-76 sets the token expiry to the end of its appointment", async () => {
    const { appointment } = await createBooking();

    await ensureManageToken(appointment.id);
    const row = await loadTokenRow(appointment.id);

    expect(row.expiresAt?.toISOString()).toBe(appointment.endsAt.toISOString());
  });

  it("AC-77 accepts a derived token and returns its own appointment", async () => {
    const { appointment } = await createBooking();

    const token = await ensureManageToken(appointment.id);

    expect(await validateToken(token)).toBe(appointment.id);
  });

  it("AC-78 refuses a derived token once its appointment has ended", async () => {
    const { appointment } = await createBooking();
    const ended = new Date(Date.now() - 60 * 60 * 1000);
    await db
      .update(appointments)
      .set({ endsAt: ended })
      .where(eq(appointments.id, appointment.id));

    const token = await ensureManageToken(appointment.id);

    expect(await validateToken(token)).toBeNull();
  });

  it("AC-79 refuses a token derived for a different appointment", async () => {
    const first = await createBooking("a-");
    const second = await createBooking("b-", 11);

    const firstToken = await ensureManageToken(first.appointment.id);
    const secondToken = await ensureManageToken(second.appointment.id);

    expect(firstToken).not.toBe(secondToken);
    expect(await validateToken(secondToken)).toBe(second.appointment.id);
    expect(await validateToken(secondToken)).not.toBe(first.appointment.id);
  });

  it("AC-80 replaces a legacy random token row as it issues", async () => {
    const { appointment } = await createBooking();
    const legacyToken = await createManageToken(appointment.id);

    const derived = await ensureManageToken(appointment.id);
    const row = await loadTokenRow(appointment.id);

    expect(derived).not.toBe(legacyToken);
    expect(row.tokenHash).toBe(sha256(derived));
    expect(await validateToken(legacyToken)).toBeNull();
    expect(await validateToken(derived)).toBe(appointment.id);
  });

  it("AC-81 sends a confirmation SMS whose manage link addresses the manage page", async () => {
    const { appointment } = await createBooking();

    await sendBookingConfirmationSMS(appointment.id);

    expect(mocks.sms).toHaveBeenCalledTimes(1);
    expect(lastSmsBody()).toContain(
      `${ORIGIN}/manage/${deriveManageToken(appointment.id)}`
    );
    expect(lastSmsBody()).not.toContain("/book/");
  });

  it("AC-82 sends a confirmation email whose manage link addresses the manage page", async () => {
    const { appointment } = await createBooking();

    await sendBookingConfirmationEmail(appointment.id);

    expect(mocks.email).toHaveBeenCalledTimes(1);
    expect(lastEmailHtml()).toContain(
      `${ORIGIN}/manage/${deriveManageToken(appointment.id)}`
    );
    expect(lastEmailHtml()).not.toContain("/book/");
  });

  it("AC-83 sends a reminder SMS whose manage link addresses the manage page", async () => {
    const { shopId, appointment } = await createBooking();

    await sendAppointmentReminderSMS({
      appointmentId: appointment.id,
      shopId,
      customerId: appointment.customerId,
      customerName: "UC9 Customer",
      customerPhone: "+12025550199",
      startsAt: appointment.startsAt,
      bookingUrl: `${ORIGIN}/book/uc9?appointment=${appointment.id}`,
      shopName: "UC9 Shop",
      shopTimezone: "UTC",
      reminderInterval: "24h",
    });

    expect(mocks.sms).toHaveBeenCalledTimes(1);
    expect(lastSmsBody()).toContain(
      `${ORIGIN}/manage/${deriveManageToken(appointment.id)}`
    );
    expect(lastSmsBody()).not.toContain("/book/");
  });

  it("AC-84 sends a reminder email whose manage link addresses the manage page", async () => {
    const { shopId, appointment } = await createBooking();

    await sendAppointmentReminderEmail({
      appointmentId: appointment.id,
      shopId,
      customerId: appointment.customerId,
      customerName: "UC9 Customer",
      customerEmail: "uc9-reminder@example.com",
      startsAt: appointment.startsAt,
      endsAt: appointment.endsAt,
      bookingUrl: `${ORIGIN}/book/uc9?appointment=${appointment.id}`,
      shopName: "UC9 Shop",
      shopTimezone: "UTC",
      reminderInterval: "24h",
    });

    expect(mocks.email).toHaveBeenCalledTimes(1);
    expect(lastEmailHtml()).toContain(
      `${ORIGIN}/manage/${deriveManageToken(appointment.id)}`
    );
    expect(lastEmailHtml()).not.toContain("/book/");
  });

  it("AC-85 sends a confirmation request whose manage link addresses the manage page", async () => {
    const { appointment } = await createBooking();

    await sendConfirmationRequest(appointment.id);

    expect(mocks.sms).toHaveBeenCalledTimes(1);
    expect(lastSmsBody()).toContain(
      `${ORIGIN}/manage/${deriveManageToken(appointment.id)}`
    );
    expect(lastSmsBody()).not.toContain("/book/");
  });

  it("AC-86 returns a manage token from the booking resume route on every call", async () => {
    const { appointment } = await createBooking();
    const { GET } = await import("@/app/api/bookings/[bookingId]/route");

    const call = async () => {
      const response = await GET(
        new Request(`http://localhost/api/bookings/${appointment.id}`),
        { params: Promise.resolve({ bookingId: appointment.id }) }
      );
      return (await response.json()) as { manageToken: string | null };
    };

    const first = await call();
    const second = await call();

    expect(first.manageToken).toBe(deriveManageToken(appointment.id));
    expect(second.manageToken).toBe(first.manageToken);
  });

  // UC-9 Success Postcondition: the database holds no raw manage token. Every
  // sender files its rendered body in `message_log`, and a manage link is a
  // bearer credential, so the stored copy carries no working link. The customer
  // still receives one, which AC-81 pins (owner decision, 2026-11-22).
  it("AC-88 stores no raw manage token in the message log", async () => {
    const { appointment } = await createBooking();
    const token = deriveManageToken(appointment.id);

    await sendBookingConfirmationSMS(appointment.id);

    const logged = await db
      .select({ renderedBody: messageLog.renderedBody })
      .from(messageLog)
      .where(eq(messageLog.appointmentId, appointment.id));

    expect(lastSmsBody()).toContain(`${ORIGIN}/manage/${token}`);
    expect(logged).toHaveLength(1);
    expect(logged[0]?.renderedBody).not.toContain(token);
    expect(logged[0]?.renderedBody).toContain("/manage/[redacted]");
  });

  // TC1 found that a booking taken by a shop charging no deposit carried no
  // policy version, so the manage page — which joins policyVersions for the
  // cancellation terms — called notFound(). The customer received a correct,
  // working link that rendered "Booking not found". This pins the page's
  // precondition rather than the page, which is a human check (owner, 2026-11-28).
  it("AC-89 records a policy version for a booking that requires no payment", async () => {
    const { appointment } = await createBooking();

    const rows = await db
      .select({
        policyVersionId: appointments.policyVersionId,
        cancelCutoffMinutes: policyVersions.cancelCutoffMinutes,
      })
      .from(appointments)
      .leftJoin(
        policyVersions,
        eq(policyVersions.id, appointments.policyVersionId)
      )
      .where(eq(appointments.id, appointment.id));

    expect(appointment.paymentRequired).toBe(false);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.policyVersionId).not.toBeNull();
    expect(rows[0]?.cancelCutoffMinutes).not.toBeNull();
  });

  it("AC-87 sends no confirmation when it cannot issue a manage token", async () => {
    const { appointment } = await createBooking();
    const bookingUrl = await import("@/lib/booking-url");
    const spy = vi
      .spyOn(bookingUrl, "buildManageUrl")
      .mockRejectedValue(new Error("manage token write failed"));

    try {
      await expect(sendBookingConfirmationSMS(appointment.id)).rejects.toThrow(
        "manage token write failed"
      );
      expect(mocks.sms).not.toHaveBeenCalled();
    } finally {
      spy.mockRestore();
    }
  });
});
