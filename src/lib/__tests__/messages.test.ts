import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { requirePostgresUrl } from "@/test/db-test-guard";

const hasPostgresUrl = Boolean(
  requirePostgresUrl("src/lib/__tests__/messages.test.ts"),
);

// Mock Twilio
vi.mock("@/lib/twilio", () => ({
  smsIsMocked: () => true,
  sendTwilioSms: vi.fn(async ({ to }: { to: string; body: string }) => {
    if (to.includes("fail")) {
      const error = new Error("Twilio API error");
      (error as { code?: string }).code = "21211";
      throw error;
    }
    return { sid: `mock_${randomUUID()}` };
  }),
}));

const mockSendEmail = vi.fn().mockResolvedValue({ success: true, messageId: "mock_email_123" });

vi.mock("@/lib/email", () => ({
  sendEmail: (...args: unknown[]) => mockSendEmail(...args),
}));

const [{ db }, { sendBookingConfirmationSMS, sendBookingConfirmationEmail }, { createAppointment }, { createShop }, schema] =
  await Promise.all([
    import("@/lib/db"),
    import("@/lib/messages"),
    import("@/lib/queries/appointments"),
    import("@/lib/queries/shops"),
    import("@/lib/schema"),
  ]);

const { appointments, customers, eventTypes, shops, user } = schema;

let userId: string;

const insertUser = async (id: string) => {
  const email = `user_${id}@example.com`;
  await db.insert(user).values({
    id,
    name: "Test User",
    email,
    emailVerified: true,
  });
};

beforeAll(() => {
  vi.stubEnv("NODE_ENV", "test");
});

afterAll(() => {
  vi.unstubAllEnvs();
});

beforeEach(async () => {
  if (!hasPostgresUrl) {
    return;
  }
  userId = randomUUID();
  await insertUser(userId);
});

afterEach(async () => {
  if (!hasPostgresUrl) {
    return;
  }
  await db.delete(shops).where(eq(shops.ownerUserId, userId));
  await db.delete(user).where(eq(user.id, userId));
});

const createTestAppointment = async (smsOptIn = true) => {
  const shop = await createShop({
    ownerUserId: userId,
    name: "Test Shop",
    slug: `test-shop-${userId.slice(0, 6)}-msg`,
  });

  const dateStr = (() => {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + 1);
    for (let i = 0; i < 7; i += 1) {
      const day = date.getUTCDay();
      if (day >= 1 && day <= 5) {
        return date.toISOString().slice(0, 10);
      }
      date.setUTCDate(date.getUTCDate() + 1);
    }
    return date.toISOString().slice(0, 10);
  })();

  const startsAt = new Date(`${dateStr}T09:00:00.000Z`);
  const result = await createAppointment({
    shopId: shop.id,
    startsAt,
    customer: {
      fullName: "Message Customer",
      phone: "+12025550192",
      email: "message@example.com",
      smsOptIn,
    },
    paymentsEnabled: true,
  });

  return result;
};

const describeIf = hasPostgresUrl ? describe : describe.skip;

describeIf("Message sending", () => {
  describe("sendBookingConfirmationSMS", () => {
    it("sends SMS when customer has opted in", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("sent");
      expect(messages[0]?.providerMessageId).toMatch(/^mock_/);
      expect(messages[0]?.renderedBody).toContain("Test Shop");
      expect(messages[0]?.bodyHash).toBeTruthy();
      expect(messages[0]?.sentAt).toBeTruthy();
    });

    it("does not send SMS when customer has not opted in", async () => {
      const result = await createTestAppointment(false);

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("failed");
      expect(messages[0]?.errorCode).toBe("consent_missing");
      expect(messages[0]?.providerMessageId).toBeNull();
      expect(messages[0]?.sentAt).toBeNull();
    });

    it("logs failure when SMS send fails", async () => {
      const result = await createTestAppointment(true);

      // Update phone to trigger failure
      await db
        .update(customers)
        .set({ phone: "+12025550fail" })
        .where(eq(customers.id, result.customer.id));

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("failed");
      expect(messages[0]?.errorCode).toBe("21211");
      expect(messages[0]?.errorMessage).toContain("Twilio API error");
      expect(messages[0]?.retryCount).toBe(1);
    });

    it("releases the dedup key on provider failure so a retry sends, then blocks the third attempt (#92)", async () => {
      const result = await createTestAppointment(true);
      const dedupKey = `booking_confirmation:${result.appointment.id}`;
      const findDedup = () =>
        db.query.messageDedup.findMany({ where: (t, { eq: e }) => e(t.dedupKey, dedupKey) });

      await db.update(customers).set({ phone: "+12025550fail" }).where(eq(customers.id, result.customer.id));
      await sendBookingConfirmationSMS(result.appointment.id);
      expect(await findDedup()).toHaveLength(0);

      await db.update(customers).set({ phone: "+12025550123" }).where(eq(customers.id, result.customer.id));
      await sendBookingConfirmationSMS(result.appointment.id);
      expect(await findDedup()).toHaveLength(1);

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq: e }) => e(table.appointmentId, result.appointment.id),
        orderBy: (table, { asc }) => asc(table.createdAt),
      });
      expect(messages.map((m) => m.status)).toEqual(["failed", "sent"]);
    });

    it("is idempotent - does not send duplicate messages", async () => {
      const result = await createTestAppointment(true);

      // Send first time
      await sendBookingConfirmationSMS(result.appointment.id);

      // Send second time (simulating webhook retry)
      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("sent");

      // Verify dedup key exists
      const dedupKeys = await db.query.messageDedup.findMany({
        where: (table, { eq }) =>
          eq(table.dedupKey, `booking_confirmation:${result.appointment.id}`),
      });

      expect(dedupKeys).toHaveLength(1);
    });

    it("stores rendered body and body hash", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.renderedBody).toBeTruthy();
      expect(messages[0]?.renderedBody).toContain("Test Shop");
      expect(messages[0]?.bodyHash).toBeTruthy();
      expect(messages[0]?.bodyHash).toHaveLength(64); // SHA-256 hex length
      expect(messages[0]?.templateKey).toBe("booking_confirmation");
      expect(messages[0]?.templateVersion).toBe(2);
    });

    it("handles missing appointment gracefully", async () => {
      const fakeId = randomUUID();

      await sendBookingConfirmationSMS(fakeId);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) => eq(table.appointmentId, fakeId),
      });

      expect(messages).toHaveLength(0);
    });

    it("logs failure when payment is missing", async () => {
      const shop = await createShop({
        ownerUserId: userId,
        name: "Test Shop",
        slug: `test-shop-${userId.slice(0, 6)}-nopay`,
      });

      const dateStr = (() => {
        const date = new Date();
        date.setUTCDate(date.getUTCDate() + 1);
        for (let i = 0; i < 7; i += 1) {
          const day = date.getUTCDay();
          if (day >= 1 && day <= 5) {
            return date.toISOString().slice(0, 10);
          }
          date.setUTCDate(date.getUTCDate() + 1);
        }
        return date.toISOString().slice(0, 10);
      })();

      const startsAt = new Date(`${dateStr}T09:00:00.000Z`);

      // Create appointment without payment
      const result = await createAppointment({
        shopId: shop.id,
        startsAt,
        customer: {
          fullName: "No Payment Customer",
          phone: "+12025550193",
          email: "nopayment@example.com",
          smsOptIn: true,
        },
        paymentsEnabled: false,
      });

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("sent");
    });
  });

  describe("Template rendering", () => {
    it("renders template with all variables", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq }) =>
          eq(table.appointmentId, result.appointment.id),
      });

      const body = messages[0]?.renderedBody ?? "";

      expect(body).toContain("Test Shop");
      expect(body).toContain("£20.00"); // Default deposit (GBP)
      expect(body).toContain("UTC"); // Timezone
      expect(body).toContain("Reply STOP to opt out");
    });
  });

  describe("virtual SMS", () => {
    const createVirtualAppointment = async (meetLink: string | null) => {
      const shop = await createShop({
        ownerUserId: userId,
        name: "Virtual Shop",
        slug: `test-shop-${userId.slice(0, 6)}-virt`,
      });

      const [et] = await db
        .insert(eventTypes)
        .values({
          shopId: shop.id,
          name: "Video Consult",
          durationMinutes: 30,
          isVirtual: true,
          isActive: true,
          isDefault: false,
          sortOrder: 0,
        })
        .returning();

      const dateStr = (() => {
        const date = new Date();
        date.setUTCDate(date.getUTCDate() + 1);
        for (let i = 0; i < 7; i += 1) {
          const day = date.getUTCDay();
          if (day >= 1 && day <= 5) return date.toISOString().slice(0, 10);
          date.setUTCDate(date.getUTCDate() + 1);
        }
        return date.toISOString().slice(0, 10);
      })();

      // Create appointment without virtual event type to skip calendar call,
      // then update to set eventTypeId + meetLink for SMS rendering tests.
      const startsAt = new Date(`${dateStr}T09:00:00.000Z`);
      const result = await createAppointment({
        shopId: shop.id,
        startsAt,
        customer: {
          fullName: "Virtual Customer",
          phone: "+12025550194",
          email: "virtual@example.com",
          smsOptIn: true,
        },
        paymentsEnabled: false,
      });

      await db
        .update(appointments)
        .set({ eventTypeId: et!.id, meetLink })
        .where(eq(appointments.id, result.appointment.id));

      return result;
    };

    it("includes Meet link in virtual confirmation SMS", async () => {
      const result = await createVirtualAppointment("https://meet.google.com/abc-defg-hij");

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq: whereEq }) =>
          whereEq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("sent");
      const body = messages[0]?.renderedBody ?? "";
      expect(body).toContain("Video call:");
      expect(body).toContain("https://meet.google.com/abc-defg-hij");
      expect(body).toContain("Reply STOP to opt out");
      expect(body).not.toContain("Virtual Shop"); // manage link dropped when meetLink present
    });

    it("omits Meet link text when meetLink is null", async () => {
      const result = await createVirtualAppointment(null);

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq: whereEq }) =>
          whereEq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      const body = messages[0]?.renderedBody ?? "";
      expect(body).toContain("Video call.");
      expect(body).not.toContain("Join:");
      expect(body).toContain("Reply STOP to opt out");
    });

    it("virtual SMS fits within 160 chars when meetLink present", async () => {
      const result = await createVirtualAppointment("https://meet.google.com/abc-defg-hij");

      await sendBookingConfirmationSMS(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { eq: whereEq }) =>
          whereEq(table.appointmentId, result.appointment.id),
      });

      expect(messages).toHaveLength(1);
      const body = messages[0]?.renderedBody ?? "";
      expect(body.length).toBeLessThanOrEqual(160);
    });
  });

  describe("sendBookingConfirmationEmail", () => {
    beforeEach(() => {
      mockSendEmail.mockClear();
      mockSendEmail.mockResolvedValue({ success: true, messageId: "mock_email_123" });
    });

    it("sends email with correct subject and body", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);

      expect(mockSendEmail).toHaveBeenCalledOnce();
      const call = mockSendEmail.mock.calls[0]![0];
      expect(call.to).toBe("message@example.com");
      expect(call.subject).toContain("Confirmed:");
      expect(call.html).toContain("Hi Message Customer,");
      expect(call.html).toContain("is confirmed");
      expect(call.html).toContain("Duration:");
      expect(call.html).toContain("Need to change or cancel?");
    });

    it("sends a text/plain alternative alongside the HTML (#89)", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);

      const call = mockSendEmail.mock.calls[0]![0];
      expect(call.text).toBeTypeOf("string");
      expect(call.text).toContain("Hi Message Customer,");
      expect(call.text).toContain("is confirmed");
      expect(call.text).toContain("Duration:");
      expect(call.text).toContain("Need to change or cancel?");
      expect(call.text).not.toContain("<p>");
    });

    it("does not HTML-escape the subject header (#89)", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);

      const call = mockSendEmail.mock.calls[0]![0];
      expect(call.subject).not.toContain("&amp;");
      expect(call.subject).not.toContain("&#39;");
    });

    it("logs sent email to messageLog", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { and: whereAnd, eq: whereEq }) =>
          whereAnd(
            whereEq(table.appointmentId, result.appointment.id),
            whereEq(table.channel, "email"),
          ),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("sent");
      expect(messages[0]?.purpose).toBe("booking_confirmation");
      expect(messages[0]?.channel).toBe("email");
      expect(messages[0]?.provider).toBe("resend");
      expect(messages[0]?.templateKey).toBe("booking_confirmation");
    });

    it("is idempotent - does not send duplicate emails", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);
      await sendBookingConfirmationEmail(result.appointment.id);

      expect(mockSendEmail).toHaveBeenCalledOnce();

      const dedupKeys = await db.query.messageDedup.findMany({
        where: (table, { eq: whereEq }) =>
          whereEq(table.dedupKey, `booking_confirmation:email:${result.appointment.id}`),
      });

      expect(dedupKeys).toHaveLength(1);
    });

    it("uses separate dedup key from SMS", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationSMS(result.appointment.id);
      await sendBookingConfirmationEmail(result.appointment.id);

      const smsDedup = await db.query.messageDedup.findMany({
        where: (table, { eq: whereEq }) =>
          whereEq(table.dedupKey, `booking_confirmation:${result.appointment.id}`),
      });
      const emailDedup = await db.query.messageDedup.findMany({
        where: (table, { eq: whereEq }) =>
          whereEq(table.dedupKey, `booking_confirmation:email:${result.appointment.id}`),
      });

      expect(smsDedup).toHaveLength(1);
      expect(emailDedup).toHaveLength(1);
    });

    it("logs failure when sendEmail returns error", async () => {
      mockSendEmail.mockResolvedValue({ success: false, error: "Invalid API key" });

      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { and: whereAnd, eq: whereEq }) =>
          whereAnd(
            whereEq(table.appointmentId, result.appointment.id),
            whereEq(table.channel, "email"),
          ),
      });

      expect(messages).toHaveLength(1);
      expect(messages[0]?.status).toBe("failed");
      expect(messages[0]?.errorMessage).toBe("Invalid API key");
    });

    it("releases the dedup key when sendEmail returns an error so a retry sends, then blocks the third attempt (#92)", async () => {
      const result = await createTestAppointment(true);
      const dedupKey = `booking_confirmation:email:${result.appointment.id}`;
      const findDedup = () =>
        db.query.messageDedup.findMany({ where: (t, { eq: e }) => e(t.dedupKey, dedupKey) });

      mockSendEmail.mockResolvedValueOnce({ success: false, error: "Resend down" });
      await sendBookingConfirmationEmail(result.appointment.id);
      expect(await findDedup()).toHaveLength(0);

      mockSendEmail.mockResolvedValue({ success: true, messageId: "retry_ok" });
      await sendBookingConfirmationEmail(result.appointment.id);
      expect(await findDedup()).toHaveLength(1);

      await sendBookingConfirmationEmail(result.appointment.id);

      const messages = await db.query.messageLog.findMany({
        where: (table, { and: whereAnd, eq: whereEq }) =>
          whereAnd(whereEq(table.appointmentId, result.appointment.id), whereEq(table.channel, "email")),
        orderBy: (table, { asc }) => asc(table.createdAt),
      });
      expect(messages.map((m) => m.status)).toEqual(["failed", "sent"]);
      expect(mockSendEmail).toHaveBeenCalledTimes(2);
    });

    it("releases the dedup key when sendEmail throws (#92)", async () => {
      const result = await createTestAppointment(true);
      mockSendEmail.mockRejectedValueOnce(new Error("Network error"));

      await sendBookingConfirmationEmail(result.appointment.id);

      const dedup = await db.query.messageDedup.findMany({
        where: (t, { eq: e }) => e(t.dedupKey, `booking_confirmation:email:${result.appointment.id}`),
      });
      expect(dedup).toHaveLength(0);
    });

    it("does not throw on failure (fire-and-forget)", async () => {
      mockSendEmail.mockRejectedValue(new Error("Network error"));

      const result = await createTestAppointment(true);

      // Should not throw
      await expect(
        sendBookingConfirmationEmail(result.appointment.id)
      ).resolves.toBeUndefined();
    });

    it("returns early for missing appointment", async () => {
      await sendBookingConfirmationEmail(randomUUID());

      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it("returns early for missing customer", async () => {
      const result = await createTestAppointment(true);

      // Delete the customer
      await db.delete(customers).where(eq(customers.id, result.customer.id));

      await sendBookingConfirmationEmail(result.appointment.id);

      expect(mockSendEmail).not.toHaveBeenCalled();
    });

    it("includes Meet link for virtual bookings", async () => {
      const createVirtualAppt = async (meetLink: string | null) => {
        const shop = await createShop({
          ownerUserId: userId,
          name: "Virtual Email Shop",
          slug: `test-shop-${userId.slice(0, 6)}-veml`,
        });

        const [et] = await db
          .insert(eventTypes)
          .values({
            shopId: shop.id,
            name: "Video Consult",
            durationMinutes: 30,
            isVirtual: true,
            isActive: true,
            isDefault: false,
            sortOrder: 0,
          })
          .returning();

        const dateStr = (() => {
          const date = new Date();
          date.setUTCDate(date.getUTCDate() + 1);
          for (let i = 0; i < 7; i += 1) {
            const day = date.getUTCDay();
            if (day >= 1 && day <= 5) return date.toISOString().slice(0, 10);
            date.setUTCDate(date.getUTCDate() + 1);
          }
          return date.toISOString().slice(0, 10);
        })();

        const startsAt = new Date(`${dateStr}T09:00:00.000Z`);
        const result = await createAppointment({
          shopId: shop.id,
          startsAt,
          customer: {
            fullName: "Virtual Email Customer",
            phone: "+12025550195",
            email: "virtual-email@example.com",
            smsOptIn: true,
          },
          paymentsEnabled: false,
        });

        await db
          .update(appointments)
          .set({ eventTypeId: et!.id, meetLink })
          .where(eq(appointments.id, result.appointment.id));

        return result;
      };

      const result = await createVirtualAppt("https://meet.google.com/abc-defg-hij");

      await sendBookingConfirmationEmail(result.appointment.id);

      expect(mockSendEmail).toHaveBeenCalledOnce();
      const call = mockSendEmail.mock.calls[0]![0];
      expect(call.html).toContain("Join your video call");
      expect(call.html).toContain("https://meet.google.com/abc-defg-hij");
    });

    it("uses 'your appointment' fallback when no event type", async () => {
      const result = await createTestAppointment(true);

      await sendBookingConfirmationEmail(result.appointment.id);

      expect(mockSendEmail).toHaveBeenCalledOnce();
      const call = mockSendEmail.mock.calls[0]![0];
      expect(call.subject).toContain("your appointment");
      expect(call.html).toContain("Your booking for your appointment is confirmed");
    });
  });
});
