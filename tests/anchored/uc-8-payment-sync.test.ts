// Anchored test for UC-8 payment sync (#241 V1), AC-132 to AC-136 and AC-140.
//
// DB-backed against the test database. Stripe's PaymentIntent lookup is the one injected
// answer (H8: the guarantee under test is ShowUp's own record — the transition, the single
// confirmation, the refund — and those run for real). The database is shared with staging
// (#239), so every sweep is scoped to this test's shop, and the all-shops job answers
// "succeeded" only for this test's own PaymentIntents and throws for any other, which the
// sweep counts as an error and leaves untouched.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { STALE_PAYMENT_AGE_MS, sweepShopOnPageLoad, sweepStalePayments, syncPaymentIntent } from "@/lib/payment-sync";
import { createAppointment } from "@/lib/queries/appointments";
import { createShop } from "@/lib/queries/shops";
import { appointments, payments, shops, user } from "@/lib/schema";
import type Stripe from "stripe";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  retrieve: vi.fn(),
  refund: vi.fn(),
  event: null as unknown,
  sms: vi.fn(async () => undefined),
  email: vi.fn(async () => undefined),
}));

vi.mock("@/lib/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stripe")>()),
  stripeIsMocked: () => false,
  getStripeClient: () => ({
    paymentIntents: { create: mocks.create, retrieve: mocks.retrieve, cancel: vi.fn() },
    refunds: { create: mocks.refund },
    webhooks: { constructEvent: () => mocks.event },
  }),
}));
vi.mock("@/lib/env", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env")>()),
  getStripeConnectEnv: () => ({ STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_uc8_sync" }),
}));
vi.mock("@/lib/messages", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/messages")>()),
  sendBookingConfirmationSMS: mocks.sms,
  sendBookingConfirmationEmail: mocks.email,
}));
vi.mock("@/lib/queries/appointments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/queries/appointments")>()),
  syncAppointmentCalendarEvent: vi.fn(async () => true),
}));

const ACCOUNT = "acct_uc8_sync";
const SECRET = "uc8-sync-cron-secret";
let userId: string;
let slot = 0;

const futureWeekday = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 2 + slot);
  slot += 1;
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  // Vary the hour too: two offsets can land on the same Monday after the weekend skip.
  const hour = String(9 + (slot % 6)).padStart(2, "0");
  return new Date(`${date.toISOString().slice(0, 10)}T${hour}:00:00.000Z`);
};

let shopId: string;
const createShopFixture = async () => {
  const shop = await createShop({ ownerUserId: userId, name: "UC8 Sync Shop", slug: `uc8s-${userId.slice(0, 8)}` });
  shopId = shop.id;
  await db
    .update(shops)
    .set({ stripeAccountId: ACCOUNT, stripeOnboardingStatus: "complete" })
    .where(eq(shops.id, shop.id));
};

/** A paid booking, pending, whose PaymentIntent has not been reported to ShowUp. */
const createPendingPaidBooking = async (ageMs: number) => {
  const result = await createAppointment({
    shopId,
    startsAt: futureWeekday(),
    customer: { fullName: "UC8 Sync Customer", phone: `+1202555${String(1000 + slot).slice(-4)}`, email: "uc8sync@example.com" },
    paymentsEnabled: true,
  });
  if (!result.payment) throw new Error("Fixture has no payment");
  await db
    .update(payments)
    .set({ createdAt: new Date(Date.now() - ageMs) })
    .where(eq(payments.id, result.payment.id));
  const payment = await db.query.payments.findFirst({ where: eq(payments.id, result.payment.id) });
  return {
    appointmentId: result.appointment.id,
    paymentId: result.payment.id,
    intentId: payment!.stripePaymentIntentId!,
  };
};

const succeeded = (id: string) =>
  ({ id, object: "payment_intent", status: "succeeded", transfer_data: null }) as unknown as Stripe.PaymentIntent;

const loadAppointment = async (id: string) =>
  (await db.query.appointments.findFirst({ where: eq(appointments.id, id) }))!;
const loadPayment = async (id: string) =>
  (await db.query.payments.findFirst({ where: eq(payments.id, id) }))!;

const postConnectEvent = async (type: string, object: unknown) => {
  mocks.event = { id: `evt_${randomUUID()}`, type, account: ACCOUNT, data: { object } } as unknown as Stripe.Event;
  const { POST } = await import("@/app/api/stripe/connect-webhook/route");
  return POST(
    new Request("http://localhost/api/stripe/connect-webhook", {
      method: "POST",
      headers: { "stripe-signature": "sig" },
      body: "{}",
    })
  );
};

beforeEach(async () => {
  vi.clearAllMocks();
  vi.stubEnv("CRON_SECRET", SECRET);
  userId = randomUUID();
  await db.insert(user).values({ id: userId, name: "UC8 Sync Owner", email: `uc8s_${userId}@example.com`, emailVerified: true });
  mocks.create.mockImplementation(async (params: { application_fee_amount?: number }) => ({
    id: `pi_uc8s_${randomUUID()}`,
    client_secret: "pi_secret_uc8s",
    status: "requires_payment_method",
    transfer_data: null,
    application_fee_amount: params.application_fee_amount ?? null,
  }));
  mocks.refund.mockResolvedValue({ id: `re_uc8s_${randomUUID()}`, amount: 2000, status: "succeeded" });
  await createShopFixture();
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await db.delete(shops).where(eq(shops.ownerUserId, userId));
  await db.delete(user).where(eq(user.id, userId));
});

describe("UC-8 payment sync (#241)", () => {
  it("AC-132 System books the appointment and sends one confirmation when a check finds a success whose webhook never arrived", async () => {
    const booking = await createPendingPaidBooking(STALE_PAYMENT_AGE_MS + 60_000);
    mocks.retrieve.mockImplementation(async (id: string) => succeeded(id));

    const result = await sweepStalePayments({ shopId, olderThanMs: STALE_PAYMENT_AGE_MS, limit: 10 });

    expect(result.repaired).toBe(1);
    const appointment = await loadAppointment(booking.appointmentId);
    expect(appointment.status).toBe("booked");
    expect(appointment.paymentStatus).toBe("paid");
    expect((await loadPayment(booking.paymentId)).status).toBe("succeeded");
    expect(mocks.sms).toHaveBeenCalledTimes(1);
    expect(mocks.sms).toHaveBeenCalledWith(booking.appointmentId);
    expect(mocks.email).toHaveBeenCalledTimes(1);
  });

  it("AC-133 System sends no second confirmation when the webhook arrives after a check booked the appointment", async () => {
    const booking = await createPendingPaidBooking(STALE_PAYMENT_AGE_MS + 60_000);
    await syncPaymentIntent(succeeded(booking.intentId), { accountId: ACCOUNT });
    expect(mocks.sms).toHaveBeenCalledTimes(1);

    const response = await postConnectEvent("payment_intent.succeeded", succeeded(booking.intentId));

    expect(response.status).toBe(200);
    expect(mocks.sms).toHaveBeenCalledTimes(1);
    expect(mocks.email).toHaveBeenCalledTimes(1);
    expect((await loadAppointment(booking.appointmentId)).status).toBe("booked");
  });

  it("AC-134 System refunds a payment that succeeds after its booking was cancelled before capture", async () => {
    const booking = await createPendingPaidBooking(0);
    await db
      .update(appointments)
      .set({ status: "cancelled", resolutionReason: "cancelled_no_payment_captured", financialOutcome: "voided" })
      .where(eq(appointments.id, booking.appointmentId));

    // The late success reaches ShowUp by the webhook (D5 gives the webhook the refund too).
    await postConnectEvent("payment_intent.succeeded", succeeded(booking.intentId));

    expect(mocks.refund).toHaveBeenCalledTimes(1);
    const appointment = await loadAppointment(booking.appointmentId);
    expect(appointment.status).toBe("cancelled");
    expect(mocks.sms).not.toHaveBeenCalled();

    // A repeat changes nothing: no second refund.
    await syncPaymentIntent(succeeded(booking.intentId), { accountId: ACCOUNT });
    expect(mocks.refund).toHaveBeenCalledTimes(1);
  });

  it("AC-135 System's daily job repairs payments pending longer than 10 minutes in every shop and reports the count", async () => {
    const stale = await createPendingPaidBooking(STALE_PAYMENT_AGE_MS + 60_000);
    const fresh = await createPendingPaidBooking(60_000);
    const ours = new Set([stale.intentId, fresh.intentId]);
    mocks.retrieve.mockImplementation(async (id: string) => {
      if (!ours.has(id)) throw new Error("not this test's payment");
      return succeeded(id);
    });

    const { GET } = await import("@/app/api/jobs/sync-stale-payments/route");
    const response = await GET(
      new Request("http://localhost/api/jobs/sync-stale-payments", { headers: { authorization: `Bearer ${SECRET}` } })
    );
    const body = (await response.json()) as { checked: number; repaired: number };

    expect(response.status).toBe(200);
    expect(body.repaired).toBeGreaterThanOrEqual(1);
    expect((await loadAppointment(stale.appointmentId)).status).toBe("booked");
    // Younger than 10 minutes: left for the webhook.
    expect((await loadAppointment(fresh.appointmentId)).status).toBe("pending");
    expect(mocks.retrieve).not.toHaveBeenCalledWith(fresh.intentId, expect.anything(), expect.anything());
  });

  it("AC-136 Merchant sees a repaired booking on the dashboard, and a Stripe error leaves the page usable", async () => {
    const booking = await createPendingPaidBooking(STALE_PAYMENT_AGE_MS + 60_000);

    // Stripe is down: the sweep resolves, never throws, and leaves the booking pending.
    const failing = await sweepShopOnPageLoad(shopId, async () => {
      throw new Error("Stripe unavailable");
    });
    expect(failing?.errors).toHaveLength(1);
    expect((await loadAppointment(booking.appointmentId)).status).toBe("pending");

    // The batch query itself fails (VERIFY F2): the outer guard keeps the page alive.
    const findMany = vi.spyOn(db.query.payments, "findMany").mockRejectedValueOnce(new Error("database unavailable"));
    await expect(sweepShopOnPageLoad(shopId)).resolves.toBeNull();
    findMany.mockRestore();

    // Stripe answers: the page load books it before the dashboard reads booked appointments.
    await sweepShopOnPageLoad(shopId, async (payment) => succeeded(payment.stripePaymentIntentId!));
    expect((await loadAppointment(booking.appointmentId)).status).toBe("booked");
  });

  it("AC-140 System applies a payment's state through one module on the webhook, return check, sweep and Reconcile paths", () => {
    const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf-8");

    // The pull paths go through the module, and the module goes through the webhook's handler.
    for (const file of [
      "src/app/app/payments/reconcile/route.ts",
      "src/app/api/jobs/sync-stale-payments/route.ts",
      "src/app/app/dashboard/page.tsx",
      "src/app/app/appointments/page.tsx",
      "src/app/api/bookings/[bookingId]/payment-status/route.ts",
    ]) {
      expect(read(file), `${file} bypasses the payment-sync module`).toContain("@/lib/payment-sync");
    }
    const sync = read("src/lib/payment-sync.ts");
    expect(sync).toContain("applyPaymentIntentEvent");
    expect(sync).toContain("runPaymentIntentSideEffects");

    // Both pages sweep before they read what to show (VERIFY note under F3).
    for (const [file, firstRead] of [
      ["src/app/app/dashboard/page.tsx", "getDashboardData("],
      ["src/app/app/appointments/page.tsx", "Promise.all("],
    ] as const) {
      const source = read(file);
      expect(source.indexOf("await sweepShopOnPageLoad(shop.id)"), `${file} sweeps after it reads`).toBeGreaterThan(-1);
      expect(source.indexOf("await sweepShopOnPageLoad(shop.id)")).toBeLessThan(source.indexOf(firstRead));
    }

    // No pull path keeps its own copy of the transition.
    expect(read("src/app/app/payments/reconcile/route.ts")).not.toMatch(/paymentIntents\.retrieve|update\(appointments\)/);
  });
});
