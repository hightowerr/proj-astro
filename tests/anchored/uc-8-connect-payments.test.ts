// Anchored test for UC-8 (Connect direct charges), DB-backed criteria. #151.
//
// These walk the real routes and queries against the test database with only the
// Stripe client and outbound messages mocked. Real Stripe behaviour is proven by the
// staging Human Checks.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expirePendingConfirmation } from "@/lib/confirmation";
import { db } from "@/lib/db";
import { createManageToken } from "@/lib/manage-tokens";
import { createAppointment } from "@/lib/queries/appointments";
import { createShop } from "@/lib/queries/shops";
import { appointments, payments, shops, user } from "@/lib/schema";
import { processRefund } from "@/lib/stripe-refund";
import type Stripe from "stripe";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  retrieve: vi.fn(),
  cancel: vi.fn(),
  refund: vi.fn(),
  event: null as unknown,
  sms: vi.fn(async () => undefined),
  email: vi.fn(async () => undefined),
  sendEmail: vi.fn(async () => ({ success: true })),
  shopId: "",
}));

vi.mock("@/lib/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stripe")>()),
  stripeIsMocked: () => false,
  getStripeClient: () => ({
    paymentIntents: { create: mocks.create, retrieve: mocks.retrieve, cancel: mocks.cancel },
    refunds: { create: mocks.refund },
    webhooks: { constructEvent: () => mocks.event },
  }),
}));
vi.mock("@/lib/env", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env")>()),
  getStripeConnectEnv: () => ({ STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_uc8" }),
}));
vi.mock("@/lib/messages", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/messages")>()),
  sendBookingConfirmationSMS: mocks.sms,
  sendBookingConfirmationEmail: mocks.email,
}));
vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendEmail: mocks.sendEmail,
}));
vi.mock("@/lib/queries/appointments", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/queries/appointments")>()),
  syncAppointmentCalendarEvent: vi.fn(async () => true),
}));
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkBookingRateLimit: vi.fn(async () => ({ ok: true, retryAfter: 0 })),
}));
vi.mock("@/lib/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/session")>()),
  requireShopAuth: vi.fn(async () => ({ shop: { id: mocks.shopId } })),
}));

const ACCOUNT = "acct_uc8_merchant";
let userId: string;

const nextWeekday = () => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 2);
  while (date.getUTCDay() === 0 || date.getUTCDay() === 6) {
    date.setUTCDate(date.getUTCDate() + 1);
  }
  return new Date(`${date.toISOString().slice(0, 10)}T09:00:00.000Z`);
};

const createDirectBooking = async () => {
  const shop = await createShop({
    ownerUserId: userId,
    name: "UC8 Shop",
    slug: `uc8-${userId.slice(0, 8)}`,
  });
  mocks.shopId = shop.id;
  await db
    .update(shops)
    .set({ stripeAccountId: ACCOUNT, stripeOnboardingStatus: "complete" })
    .where(eq(shops.id, shop.id));

  const result = await createAppointment({
    shopId: shop.id,
    startsAt: nextWeekday(),
    customer: { fullName: "UC8 Customer", phone: "+12025550191", email: "uc8@example.com" },
    paymentsEnabled: true,
  });
  if (!result.payment) throw new Error("Fixture has no payment");

  return { result, shopId: shop.id, paymentId: result.payment.id, appointmentId: result.appointment.id };
};

const loadPayment = async (id: string) => {
  const payment = await db.query.payments.findFirst({ where: eq(payments.id, id) });
  if (!payment) throw new Error("Payment not found");
  return payment;
};
const loadAppointment = async (id: string) => {
  const appointment = await db.query.appointments.findFirst({ where: eq(appointments.id, id) });
  if (!appointment) throw new Error("Appointment not found");
  return appointment;
};

const postConnectEvent = async (type: string, object: unknown) => {
  mocks.event = { id: `evt_${randomUUID()}`, type, account: ACCOUNT, data: { object } } as unknown as Stripe.Event;
  const { POST } = await import("@/app/api/stripe/connect-webhook/route");
  return POST(
    new Request("http://localhost/api/stripe/connect-webhook", {
      method: "POST",
      headers: { "stripe-signature": "sig" },
      body: "{}",
    }),
  );
};

beforeEach(async () => {
  vi.clearAllMocks();
  userId = randomUUID();
  await db.insert(user).values({
    id: userId,
    name: "UC8 Owner",
    email: `uc8_${userId}@example.com`,
    emailVerified: true,
  });
  mocks.create.mockImplementation(async (params: { application_fee_amount?: number }) => ({
    id: `pi_uc8_${randomUUID()}`,
    client_secret: "pi_secret_uc8",
    status: "requires_payment_method",
    transfer_data: null,
    application_fee_amount: params.application_fee_amount ?? null,
  }));
  mocks.refund.mockResolvedValue({ id: "re_uc8" });
  mocks.cancel.mockResolvedValue({ status: "canceled" });
  mocks.retrieve.mockResolvedValue({ status: "requires_payment_method", client_secret: "pi_secret_uc8", transfer_data: null });
});

afterEach(async () => {
  await db.delete(shops).where(eq(shops.ownerUserId, userId));
  await db.delete(user).where(eq(user.id, userId));
});

describe("direct-charge deposit", () => {
  it("AC-59 creates the deposit on the connected account with a 50p fee and no transfer", async () => {
    await createDirectBooking();

    const [params, options] = mocks.create.mock.calls[0] ?? [];
    expect(params.application_fee_amount).toBe(50);
    expect(params).not.toHaveProperty("transfer_data");
    expect(params).not.toHaveProperty("on_behalf_of");
    expect(options).toEqual({ stripeAccount: ACCOUNT });
  });

  it("AC-60 records the connected account on the payment", async () => {
    const { paymentId } = await createDirectBooking();

    const payment = await loadPayment(paymentId);
    expect(payment.stripeAccountId).toBe(ACCOUNT);
    expect(payment.metadata?.connectedAccountId).toBe(ACCOUNT);
  });

  it("AC-61 returns the connected account with the client secret for new and resumed bookings", async () => {
    const { result, appointmentId } = await createDirectBooking();
    expect(result.stripeAccountId).toBe(ACCOUNT);
    expect(result.clientSecret).toBe("pi_secret_uc8");

    for (const route of ["src/app/api/bookings/create/route.ts", "src/app/api/appointments/route.ts"]) {
      expect(readFileSync(path.join(process.cwd(), route), "utf8")).toContain(
        "stripeAccountId: result.stripeAccountId",
      );
    }

    const { GET } = await import("@/app/api/bookings/[bookingId]/route");
    const response = await GET(new Request(`http://localhost/api/bookings/${appointmentId}`), {
      params: Promise.resolve({ bookingId: appointmentId }),
    });
    const body = await response.json();
    expect(body.stripeAccountId).toBe(ACCOUNT);
    expect(body.clientSecret).toBe("pi_secret_uc8");
    expect(mocks.retrieve).toHaveBeenCalledWith(expect.any(String), {}, { stripeAccount: ACCOUNT });
  });

  it("AC-63 books the appointment when the Connect endpoint receives a payment success event", async () => {
    const { paymentId, appointmentId } = await createDirectBooking();
    const { stripePaymentIntentId } = await loadPayment(paymentId);

    const response = await postConnectEvent("payment_intent.succeeded", {
      id: stripePaymentIntentId,
      status: "succeeded",
      transfer_data: null,
    });

    expect(response.status).toBe(200);
    const appointment = await loadAppointment(appointmentId);
    expect(appointment.status).toBe("booked");
    expect(appointment.paymentStatus).toBe("paid");
    expect((await loadPayment(paymentId)).status).toBe("succeeded");
    expect(mocks.sms).toHaveBeenCalledWith(appointmentId);
    expect(mocks.email).toHaveBeenCalledWith(appointmentId);
  });

  it("AC-64 applies failure handling when the Connect endpoint receives a payment failure event", async () => {
    const { paymentId, appointmentId } = await createDirectBooking();
    const { stripePaymentIntentId } = await loadPayment(paymentId);

    await postConnectEvent("payment_intent.payment_failed", {
      id: stripePaymentIntentId,
      status: "requires_payment_method",
      transfer_data: null,
    });

    expect((await loadAppointment(appointmentId)).paymentStatus).toBe("failed");
    expect((await loadPayment(paymentId)).status).toBe("failed");
    expect(mocks.sms).not.toHaveBeenCalled();
  });

  it("AC-65 flags the payout as held when a direct payment succeeds on a suspended shop", async () => {
    const { shopId, paymentId, appointmentId } = await createDirectBooking();
    const { stripePaymentIntentId } = await loadPayment(paymentId);
    await db.update(shops).set({ stripeOnboardingStatus: "suspended" }).where(eq(shops.id, shopId));

    await postConnectEvent("payment_intent.succeeded", {
      id: stripePaymentIntentId,
      status: "succeeded",
      transfer_data: null,
    });

    expect((await loadAppointment(appointmentId)).transferHeld).toBe(true);
  });
});

describe("public booking route", () => {
  const postBooking = async (slug: string, startsAt: Date, phone: string) => {
    const { POST } = await import("@/app/api/bookings/create/route");
    return POST(
      new Request("https://showup.test/api/bookings/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          shop: slug,
          startsAt: startsAt.toISOString(),
          customer: { fullName: "UC8 Customer", phone, email: `${phone.slice(1)}@example.com` },
        }),
      }),
    );
  };

  it("AC-71 charges a deposit on the public route only when the shop's Connect status is complete", async () => {
    const slug = `uc8-${userId.slice(0, 8)}`;
    const shop = await createShop({ ownerUserId: userId, name: "UC8 Shop", slug });
    const startsAt = nextWeekday();

    for (const [offset, status] of (["not_started", "pending", "suspended"] as const).entries()) {
      await db
        .update(shops)
        .set({ stripeAccountId: status === "not_started" ? null : ACCOUNT, stripeOnboardingStatus: status })
        .where(eq(shops.id, shop.id));

      const slot = new Date(startsAt.getTime() + offset * 60 * 60 * 1000);
      const response = await postBooking(slug, slot, `+1202555010${offset}`);
      const body = await response.json();

      expect(response.status).toBe(200);
      expect(body.paymentRequired).toBe(false);
      expect(body.clientSecret).toBeNull();
    }
    expect(mocks.create).not.toHaveBeenCalled();

    await db
      .update(shops)
      .set({ stripeAccountId: ACCOUNT, stripeOnboardingStatus: "complete" })
      .where(eq(shops.id, shop.id));
    const paid = await postBooking(slug, new Date(startsAt.getTime() + 3 * 60 * 60 * 1000), "+12025550103");
    const paidBody = await paid.json();

    expect(paidBody.paymentRequired).toBe(true);
    expect(paidBody.stripeAccountId).toBe(ACCOUNT);
    expect(mocks.create.mock.calls[0]?.[1]).toEqual({ stripeAccount: ACCOUNT });
  });
});

describe("refund, reconcile and dispute", () => {
  const paidBooking = async () => {
    const booking = await createDirectBooking();
    await db.update(payments).set({ status: "succeeded" }).where(eq(payments.id, booking.paymentId));
    await db
      .update(appointments)
      .set({ status: "booked", paymentStatus: "paid" })
      .where(eq(appointments.id, booking.appointmentId));
    return {
      ...booking,
      appointment: await loadAppointment(booking.appointmentId),
      payment: await loadPayment(booking.paymentId),
    };
  };

  it("AC-66 refunds a direct deposit on the connected account and returns the application fee", async () => {
    const { appointment, payment } = await paidBooking();

    await processRefund({ appointment, payment, cutoffTime: new Date() });

    const [params, options] = mocks.refund.mock.calls[0] ?? [];
    expect(params.refund_application_fee).toBe(true);
    expect(params).not.toHaveProperty("reverse_transfer");
    expect(options).toMatchObject({ stripeAccount: ACCOUNT });
    expect(mocks.retrieve).not.toHaveBeenCalled();
    expect((await loadPayment(payment.id)).stripeRefundId).toBe("re_uc8");
  });

  it("AC-67 refunds a payment with no recorded account on the platform, as today", async () => {
    const { appointment, payment } = await paidBooking();
    await db.update(payments).set({ stripeAccountId: null }).where(eq(payments.id, payment.id));
    mocks.retrieve.mockResolvedValue({ transfer_data: { destination: "acct_legacy" } });

    await processRefund({ appointment, payment: { ...payment, stripeAccountId: null }, cutoffTime: new Date() });

    const [params, options] = mocks.refund.mock.calls[0] ?? [];
    expect(params.reverse_transfer).toBe(true);
    expect(params.refund_application_fee).toBe(true);
    expect(options).not.toHaveProperty("stripeAccount");
    expect(mocks.retrieve).toHaveBeenCalledWith(payment.stripePaymentIntentId);
  });

  it("AC-68 addresses the connected account on cancel, reconcile and expiry calls", async () => {
    const pending = await createDirectBooking();
    const header = { stripeAccount: ACCOUNT };

    const token = await createManageToken(pending.appointmentId);
    const cancelRoute = await import("@/app/api/manage/[token]/cancel/route");
    await cancelRoute.POST(new Request("http://localhost", { method: "POST" }), {
      params: Promise.resolve({ token }),
    });
    expect(mocks.retrieve).toHaveBeenCalledWith(expect.any(String), {}, header);
    expect(mocks.cancel).toHaveBeenCalledWith(expect.any(String), {}, header);

    await db.delete(shops).where(eq(shops.ownerUserId, userId));
    vi.clearAllMocks();

    const toReconcile = await createDirectBooking();
    mocks.retrieve.mockResolvedValue({ status: "processing" });
    const reconcileRoute = await import("@/app/app/payments/reconcile/route");
    await reconcileRoute.POST();
    expect(mocks.retrieve).toHaveBeenCalledWith(expect.any(String), {}, header);

    await db.update(payments).set({ status: "succeeded" }).where(eq(payments.id, toReconcile.paymentId));
    await db
      .update(appointments)
      .set({ status: "booked", paymentStatus: "paid", confirmationStatus: "pending" })
      .where(eq(appointments.id, toReconcile.appointmentId));
    await expirePendingConfirmation(toReconcile.appointmentId);

    const [params, options] = mocks.refund.mock.calls[0] ?? [];
    expect(params.refund_application_fee).toBe(true);
    expect(options).toMatchObject(header);
  });

  it("AC-69 records a refund issued in Stripe and leaves the appointment status unchanged", async () => {
    const { appointment, payment } = await paidBooking();
    const charge = {
      id: "ch_uc8",
      payment_intent: payment.stripePaymentIntentId,
      amount_refunded: payment.amountCents,
      refunded: true,
    };

    await postConnectEvent("charge.refunded", charge);

    const recorded = await loadPayment(payment.id);
    expect(recorded.refundedAmountCents).toBe(payment.amountCents);
    const after = await loadAppointment(appointment.id);
    expect(after.financialOutcome).toBe("refunded");
    expect(after.status).toBe("booked");

    await postConnectEvent("charge.refunded", charge);
    expect((await loadPayment(payment.id)).refundedAt).toEqual(recorded.refundedAt);
  });

  it("AC-70 marks a direct payment disputed and emails the owner the Stripe dashboard address", async () => {
    const { appointment, payment } = await paidBooking();

    await postConnectEvent("charge.dispute.created", {
      id: "dp_uc8",
      charge: "ch_uc8",
      payment_intent: payment.stripePaymentIntentId,
      amount: payment.amountCents,
      currency: "gbp",
      reason: "fraudulent",
      status: "needs_response",
    });

    expect((await loadAppointment(appointment.id)).financialOutcome).toBe("disputed");
    const email = (mocks.sendEmail.mock.calls[0] as unknown as [{ html: string }])[0];
    expect(email.html).toContain("https://dashboard.stripe.com");
  });
});
