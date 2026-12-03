import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { shops } from "@/lib/schema";
import { getStripeClient } from "@/lib/stripe";
import type Stripe from "stripe";

/**
 * Stripe Billing for ShowUp Pro (UC-10, #167).
 *
 * The Billing Customer is the merchant's customer record on ShowUp's own Stripe
 * account. It is unrelated to the merchant's Connected Account (`stripeAccountId`),
 * which receives deposits through Stripe Connect.
 */

export type Plan = "monthly" | "annual";
export type StoredSubscriptionStatus = "active" | "past_due" | "canceled";

/**
 * BR-3: map a Stripe subscription status to the shop's status.
 * `incomplete` returns null: the first payment is still being confirmed, so the
 * shop's status does not change. Stripe `trialing` maps to `active` because
 * ShowUp creates no Stripe trial (BR-9); a trialing Stripe subscription is paid.
 */
export function mapStripeSubscriptionStatus(
  status: Stripe.Subscription.Status
): StoredSubscriptionStatus | null {
  switch (status) {
    case "active":
    case "trialing":
      return "active";
    case "past_due":
      return "past_due";
    case "canceled":
    case "unpaid":
    case "incomplete_expired":
    case "paused":
      return "canceled";
    case "incomplete":
      return null;
    default:
      return null;
  }
}

/** BR-11: a live subscription is active, past due or not yet complete. */
export function isLiveStripeSubscription(status: Stripe.Subscription.Status): boolean {
  return (
    status === "active" ||
    status === "trialing" ||
    status === "past_due" ||
    status === "incomplete"
  );
}

export function getPriceId(plan: Plan): string {
  const id =
    plan === "annual"
      ? process.env.STRIPE_PRICE_ID_ANNUAL
      : process.env.STRIPE_PRICE_ID_MONTHLY;
  if (!id) {
    throw new Error(
      `STRIPE_PRICE_ID_${plan === "annual" ? "ANNUAL" : "MONTHLY"} is not set`
    );
  }
  return id;
}

export function appOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

/**
 * BR-2: one Billing Customer per shop, reused by every checkout.
 * The idempotency key makes two concurrent first checkouts receive the same
 * customer from Stripe, and the conditional update keeps the first stored id.
 */
export async function getOrCreateBillingCustomer(
  shop: { id: string; name: string; stripeCustomerId: string | null },
  email: string | null
): Promise<string> {
  if (shop.stripeCustomerId) return shop.stripeCustomerId;

  const customer = await getStripeClient().customers.create(
    {
      name: shop.name,
      ...(email ? { email } : {}),
      metadata: { shopId: shop.id },
    },
    { idempotencyKey: `showup-billing-customer-${shop.id}` }
  );

  const stored = await db
    .update(shops)
    .set({ stripeCustomerId: customer.id })
    .where(and(eq(shops.id, shop.id), isNull(shops.stripeCustomerId)))
    .returning({ stripeCustomerId: shops.stripeCustomerId });

  if (stored.length > 0) return customer.id;

  const current = await db.query.shops.findFirst({
    where: (table, { eq: equals }) => equals(table.id, shop.id),
    columns: { stripeCustomerId: true },
  });
  if (!current?.stripeCustomerId) {
    throw new Error(`Billing Customer was not stored for shop ${shop.id}`);
  }
  return current.stripeCustomerId;
}

/** BR-11: the customer's live subscription, if it holds one. */
export async function findLiveSubscription(
  customerId: string
): Promise<Stripe.Subscription | null> {
  const page = await getStripeClient().subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 10,
  });
  return page.data.find((sub) => isLiveStripeSubscription(sub.status)) ?? null;
}

export async function createBillingPortalUrl(customerId: string): Promise<string> {
  const session = await getStripeClient().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${appOrigin()}/app/dashboard`,
  });
  return session.url;
}
