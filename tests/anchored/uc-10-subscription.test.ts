// Anchored test for UC-10 (Merchant subscribes to ShowUp Pro), server and DB criteria. #167.
//
// V1: AC-90 to AC-98 and AC-107 to AC-110. V2: AC-99 to AC-102. V4: AC-105.
// AC-106 is a grep, run from the registry. These walk the real server actions,
// the platform webhook route and the sync against the test database, with only
// the Stripe client and the session mocked. Real Stripe behaviour is proven by
// the staging Human Checks TC1 to TC5.
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { createShop } from "@/lib/queries/shops";
import { shops, user } from "@/lib/schema";
import { mapStripeSubscriptionStatus } from "@/lib/stripe-billing";
import type Stripe from "stripe";

const mocks = vi.hoisted(() => ({
  customersCreate: vi.fn(),
  subscriptionsList: vi.fn(),
  subscriptionsRetrieve: vi.fn(),
  checkoutCreate: vi.fn(),
  checkoutRetrieve: vi.fn(),
  portalCreate: vi.fn(),
  constructEvent: vi.fn(),
  sendEmail: vi.fn(async () => ({ success: true })),
  userId: "",
}));

vi.mock("@/lib/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stripe")>()),
  getStripeClient: () => ({
    customers: { create: mocks.customersCreate },
    subscriptions: { list: mocks.subscriptionsList, retrieve: mocks.subscriptionsRetrieve },
    checkout: { sessions: { create: mocks.checkoutCreate, retrieve: mocks.checkoutRetrieve } },
    billingPortal: { sessions: { create: mocks.portalCreate } },
    webhooks: { constructEvent: mocks.constructEvent },
  }),
}));
vi.mock("@/lib/session", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/session")>()),
  requireAuth: vi.fn(async () => ({
    user: { id: mocks.userId, email: `uc10_${mocks.userId}@example.com` },
  })),
}));
vi.mock("@/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/email")>()),
  sendEmail: mocks.sendEmail,
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const MONTHLY = "price_uc10_monthly";
const ANNUAL = "price_uc10_annual";
const PERIOD_END = 1_800_000_000; // seconds

let shopId: string;
let customerId: string;

const loadShop = async () => {
  const shop = await db.query.shops.findFirst({ where: eq(shops.id, shopId) });
  if (!shop) throw new Error("Shop not found");
  return shop;
};

const subscription = (
  id: string,
  status: Stripe.Subscription.Status,
  customer = customerId
) => ({ id, status, customer, current_period_end: PERIOD_END }) as unknown as Stripe.Subscription;

/** Stripe's current state for each subscription id; the sync reads this. */
const stripeState = new Map<string, Stripe.Subscription>();

const postEvent = async (type: string, object: Stripe.Subscription, eventId = `evt_${randomUUID()}`) => {
  mocks.constructEvent.mockReturnValue({ id: eventId, type, data: { object } } as unknown as Stripe.Event);
  const { POST } = await import("@/app/api/stripe/webhook/route");
  return POST(
    new Request("http://localhost/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": "sig" },
      body: "{}",
    })
  );
};

const linkBillingCustomer = async () => {
  await db.update(shops).set({ stripeCustomerId: customerId }).where(eq(shops.id, shopId));
};

beforeEach(async () => {
  vi.clearAllMocks();
  stripeState.clear();
  vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", MONTHLY);
  vi.stubEnv("STRIPE_PRICE_ID_ANNUAL", ANNUAL);
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://showup.test");
  // #167 VERIFY F1: the webhook route reads this before the mocked constructEvent
  // runs. Stubbed here so no criterion depends on an untracked local .env file.
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_uc10");

  mocks.userId = randomUUID();
  customerId = `cus_uc10_${randomUUID().slice(0, 8)}`;
  await db.insert(user).values({
    id: mocks.userId,
    name: "UC10 Owner",
    email: `uc10_${mocks.userId}@example.com`,
    emailVerified: true,
  });
  const shop = await createShop({
    ownerUserId: mocks.userId,
    name: "UC10 Shop",
    slug: `uc10-${mocks.userId.slice(0, 8)}`,
  });
  shopId = shop.id;

  mocks.customersCreate.mockResolvedValue({ id: customerId });
  mocks.subscriptionsList.mockResolvedValue({ data: [] });
  mocks.subscriptionsRetrieve.mockImplementation(async (id: string) => {
    const state = stripeState.get(id);
    if (!state) throw new Error(`No Stripe state for ${id}`);
    return state;
  });
  mocks.checkoutCreate.mockResolvedValue({ id: "cs_uc10", url: "https://checkout.stripe.test/cs_uc10" });
  mocks.portalCreate.mockResolvedValue({ url: "https://billing.stripe.test/portal" });
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await db.delete(shops).where(eq(shops.ownerUserId, mocks.userId));
  await db.delete(user).where(eq(user.id, mocks.userId));
});

describe("checkout", () => {
  it("AC-90 opens a Stripe Checkout session in subscription mode for the chosen plan's Price", async () => {
    const { startSubscriptionCheckout } = await import("@/app/app/billing/subscribe/actions");

    const result = await startSubscriptionCheckout("annual");

    expect(result).toEqual({ url: "https://checkout.stripe.test/cs_uc10" });
    expect(mocks.checkoutCreate).toHaveBeenCalledTimes(1);
    const params = mocks.checkoutCreate.mock.calls[0]?.[0];
    expect(params.mode).toBe("subscription");
    expect(params.line_items).toEqual([{ price: ANNUAL, quantity: 1 }]);
    expect(params.customer).toBe(customerId);
    expect(params.client_reference_id).toBe(shopId);
    expect(params.success_url).toBe(
      "https://showup.test/app/billing/processing?session_id={CHECKOUT_SESSION_ID}"
    );
    expect(params.allow_promotion_codes).toBe(true);
  });

  it("AC-91 creates one Billing Customer for a shop and reuses it on a second checkout", async () => {
    const { startSubscriptionCheckout } = await import("@/app/app/billing/subscribe/actions");

    await startSubscriptionCheckout("monthly");
    await startSubscriptionCheckout("monthly");

    expect(mocks.customersCreate).toHaveBeenCalledTimes(1);
    expect((await loadShop()).stripeCustomerId).toBe(customerId);
    expect(mocks.checkoutCreate.mock.calls.map((call) => call[0].customer)).toEqual([
      customerId,
      customerId,
    ]);
  });

  it("AC-92 creates the checkout session with no trial period", async () => {
    const { startSubscriptionCheckout } = await import("@/app/app/billing/subscribe/actions");

    await startSubscriptionCheckout("monthly");

    const params = mocks.checkoutCreate.mock.calls[0]?.[0];
    expect(params.subscription_data?.trial_period_days).toBeUndefined();
    expect(params.subscription_data?.trial_end).toBeUndefined();
    expect(params.subscription_data?.trial_settings).toBeUndefined();
  });

  it("AC-108 opens the Billing portal, not Checkout, when the shop already holds a live subscription", async () => {
    await linkBillingCustomer();
    mocks.subscriptionsList.mockResolvedValue({ data: [subscription("sub_live", "past_due")] });
    const { startSubscriptionCheckout } = await import("@/app/app/billing/subscribe/actions");

    const result = await startSubscriptionCheckout("annual");

    expect(result).toEqual({ url: "https://billing.stripe.test/portal" });
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
    expect(mocks.portalCreate).toHaveBeenCalledWith(expect.objectContaining({ customer: customerId }));
  });

  it("AC-107 sends an active or past-due shop from the subscribe page to the dashboard", async () => {
    const { default: SubscribePage } = await import("@/app/app/billing/subscribe/page");

    for (const status of ["active", "past_due"] as const) {
      await db.update(shops).set({ subscriptionStatus: status }).where(eq(shops.id, shopId));
      await expect(SubscribePage()).rejects.toThrow("REDIRECT:/app/dashboard");
    }
  });
});

describe("subscription sync", () => {
  it("AC-93 records the shop as active when a verified event reports an active subscription", async () => {
    await linkBillingCustomer();
    stripeState.set("sub_a", subscription("sub_a", "active"));

    const response = await postEvent("customer.subscription.created", subscription("sub_a", "active"));

    expect(response.status).toBe(200);
    const shop = await loadShop();
    expect(shop.subscriptionStatus).toBe("active");
    expect(shop.stripeSubscriptionId).toBe("sub_a");
  });

  it("AC-94 maps every Stripe subscription status to the app status that BR-3 names", () => {
    const expected: Record<Stripe.Subscription.Status, string | null> = {
      active: "active",
      trialing: "active",
      past_due: "past_due",
      canceled: "canceled",
      unpaid: "canceled",
      incomplete_expired: "canceled",
      paused: "canceled",
      incomplete: null,
    };
    for (const [status, app] of Object.entries(expected)) {
      expect(mapStripeSubscriptionStatus(status as Stripe.Subscription.Status)).toBe(app);
    }
  });

  it("AC-95 ignores a subscription event whose id it already applied", async () => {
    // processed_stripe_events persists across runs, so the id is unique per run.
    const repeatId = `evt_uc10_repeat_${randomUUID()}`;
    await linkBillingCustomer();
    stripeState.set("sub_a", subscription("sub_a", "active"));
    await postEvent("customer.subscription.updated", subscription("sub_a", "active"), repeatId);

    stripeState.set("sub_a", subscription("sub_a", "canceled"));
    mocks.subscriptionsRetrieve.mockClear();
    const repeat = await postEvent(
      "customer.subscription.updated",
      subscription("sub_a", "canceled"),
      repeatId
    );

    expect(repeat.status).toBe(200);
    expect(mocks.subscriptionsRetrieve).not.toHaveBeenCalled();
    expect((await loadShop()).subscriptionStatus).toBe("active");
  });

  it("AC-96 records the current state when an older event arrives after a newer one", async () => {
    await linkBillingCustomer();
    // Stripe's current state is past due; the newer event already said so.
    stripeState.set("sub_a", subscription("sub_a", "past_due"));
    await postEvent("customer.subscription.updated", subscription("sub_a", "past_due"));

    // An older event, whose payload still says active, arrives late.
    await postEvent("customer.subscription.created", subscription("sub_a", "active"));

    expect((await loadShop()).subscriptionStatus).toBe("past_due");
  });

  it("AC-97 refuses a subscription event with an invalid signature", async () => {
    await linkBillingCustomer();
    stripeState.set("sub_a", subscription("sub_a", "active"));
    mocks.constructEvent.mockImplementation(() => {
      throw new Error("No signatures found matching the expected signature");
    });
    const { POST } = await import("@/app/api/stripe/webhook/route");

    const response = await POST(
      new Request("http://localhost/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": "forged" },
        body: "{}",
      })
    );

    expect(response.status).toBe(400);
    expect(mocks.subscriptionsRetrieve).not.toHaveBeenCalled();
    expect((await loadShop()).subscriptionStatus).toBe("trialing");
  });

  it("AC-98 changes no shop for an event whose customer matches no shop", async () => {
    await linkBillingCustomer();
    const stranger = subscription("sub_stranger", "active", "cus_nobody");
    stripeState.set("sub_stranger", stranger);

    const response = await postEvent("customer.subscription.created", stranger);

    expect(response.status).toBe(200);
    const shop = await loadShop();
    expect(shop.subscriptionStatus).toBe("trialing");
    expect(shop.stripeSubscriptionId).toBeNull();
  });

  it("AC-109 changes no shop for an event naming a second subscription while the stored one is live", async () => {
    await linkBillingCustomer();
    await db
      .update(shops)
      .set({ subscriptionStatus: "active", stripeSubscriptionId: "sub_first" })
      .where(eq(shops.id, shopId));
    stripeState.set("sub_first", subscription("sub_first", "active"));
    stripeState.set("sub_second", subscription("sub_second", "canceled"));

    await postEvent("customer.subscription.deleted", subscription("sub_second", "canceled"));

    const shop = await loadShop();
    expect(shop.subscriptionStatus).toBe("active");
    expect(shop.stripeSubscriptionId).toBe("sub_first");
  });

  it("AC-110 records the shop active on return from Checkout before any webhook arrives", async () => {
    await linkBillingCustomer();
    stripeState.set("sub_paid", subscription("sub_paid", "active"));
    mocks.checkoutRetrieve.mockResolvedValue({
      id: "cs_paid",
      client_reference_id: shopId,
      subscription: "sub_paid",
    });
    const { confirmCheckoutSession } = await import("@/app/app/billing/processing/actions");

    const confirmed = await confirmCheckoutSession("cs_paid");

    expect(mocks.constructEvent).not.toHaveBeenCalled();
    expect(confirmed).toEqual({
      status: "active",
      nextChargeAt: new Date(PERIOD_END * 1000).toISOString(),
    });
    expect((await loadShop()).subscriptionStatus).toBe("active");
  });
});

describe("failed payments and self-serve billing", () => {
  const subscribedAs = async (status: "active" | "past_due") => {
    await linkBillingCustomer();
    await db
      .update(shops)
      .set({ subscriptionStatus: status, stripeSubscriptionId: "sub_a" })
      .where(eq(shops.id, shopId));
  };
  const subjects = () =>
    mocks.sendEmail.mock.calls.map((call) => (call as unknown as [{ subject: string }])[0].subject);

  it("AC-99 records past due and sends one payment-failed email naming the pause date", async () => {
    await subscribedAs("active");
    stripeState.set("sub_a", subscription("sub_a", "past_due"));

    await postEvent("customer.subscription.updated", subscription("sub_a", "past_due"));
    await postEvent("customer.subscription.updated", subscription("sub_a", "past_due"));

    expect((await loadShop()).subscriptionStatus).toBe("past_due");
    expect(subjects()).toEqual(["Payment failed"]);
    const sent = (mocks.sendEmail.mock.calls[0] as unknown as [{ text: string }])[0];
    expect(sent.text).toMatch(/Your booking page stays live until \d{1,2} [A-Z][a-z]+ \d{4}\./);
  });

  it("AC-100 records active after past due and sends the payment-recovered email", async () => {
    await subscribedAs("past_due");
    stripeState.set("sub_a", subscription("sub_a", "active"));

    await postEvent("customer.subscription.updated", subscription("sub_a", "active"));

    expect((await loadShop()).subscriptionStatus).toBe("active");
    expect(subjects()).toEqual(["Payment recovered"]);
  });

  it("AC-101 records canceled and sends the subscription-ended email when the subscription ends", async () => {
    await subscribedAs("active");
    stripeState.set("sub_a", subscription("sub_a", "canceled"));

    await postEvent("customer.subscription.deleted", subscription("sub_a", "canceled"));

    expect((await loadShop()).subscriptionStatus).toBe("canceled");
    expect(subjects()).toEqual(["Subscription ended"]);
  });

  it("AC-102 opens a Stripe Billing portal session for the shop's Billing Customer", async () => {
    await linkBillingCustomer();
    const { openBillingPortal } = await import("@/app/app/billing/portal-actions");

    const result = await openBillingPortal();

    expect(result).toEqual({ url: "https://billing.stripe.test/portal" });
    expect(mocks.portalCreate).toHaveBeenCalledWith(
      expect.objectContaining({ customer: customerId, return_url: "https://showup.test/app/dashboard" })
    );
  });
});

describe("Polar removed", () => {
  it("AC-105 passes checkEnv in production with no Polar variable set", async () => {
    // A complete production environment, with every Polar variable unset.
    const production: Record<string, string | undefined> = {
      POSTGRES_URL: "postgresql://uc10/prod",
      BETTER_AUTH_SECRET: "better_auth_secret_at_least_32_chars_long",
      NEXT_PUBLIC_APP_URL: "https://showup.test",
      STRIPE_SECRET_KEY: "sk_test_uc10",
      STRIPE_WEBHOOK_SECRET: "whsec_uc10",
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_uc10",
      STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_connect_uc10",
      STRIPE_PRICE_ID_MONTHLY: MONTHLY,
      STRIPE_PRICE_ID_ANNUAL: ANNUAL,
      TWILIO_ACCOUNT_SID: "AC_uc10",
      TWILIO_AUTH_TOKEN: "tok_uc10",
      TWILIO_PHONE_NUMBER: "+15550001111",
      RESEND_API_KEY: "re_uc10",
      EMAIL_FROM_ADDRESS: "noreply@example.com",
      MANAGE_TOKEN_SECRET: "manage_token_secret_at_least_32_chars",
      NODE_ENV: "production",
      VERCEL_ENV: "production",
      POLAR_ACCESS_TOKEN: undefined,
      POLAR_WEBHOOK_SECRET: undefined,
      POLAR_PRODUCT_ID_MONTHLY: undefined,
      POLAR_PRODUCT_ID_ANNUAL: undefined,
      STRIPE_MOCKED: undefined,
      PLAYWRIGHT: undefined,
      TWILIO_TEST_MODE: undefined,
    };
    for (const [key, value] of Object.entries(production)) vi.stubEnv(key, value);
    const { checkEnv } = await import("@/lib/env");

    expect(() => checkEnv()).not.toThrow();
  });
});

