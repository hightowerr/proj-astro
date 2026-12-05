import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { shops } from "@/lib/schema";
import { getStripeClient } from "@/lib/stripe";
import {
  isLiveStripeSubscription,
  mapStripeSubscriptionStatus,
  type StoredSubscriptionStatus,
} from "@/lib/stripe-billing";
import type Stripe from "stripe";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbOrTx = typeof db | Tx;

const SUBSCRIPTION_EVENT_TYPES = new Set<string>([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

export type SubscriptionEvent = Stripe.Event & {
  data: { object: Stripe.Subscription };
};

export function isSubscriptionEvent(event: Stripe.Event): event is SubscriptionEvent {
  return SUBSCRIPTION_EVENT_TYPES.has(event.type);
}

export type SubscriptionSyncOutcome = {
  shopId: string;
  subscriptionId: string;
  ownerUserId: string;
  previousStatus: "trialing" | "active" | "past_due" | "canceled";
  newStatus: StoredSubscriptionStatus;
  currentPeriodEnd: Date | null;
};

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : (value?.id ?? null);

/**
 * Record a shop's subscription from Stripe's current state (UC-10 BR-5).
 *
 * The caller names the subscription; this function reads it from Stripe and
 * writes what is true now. Event contents are never written, so delivery order
 * and same-second events cannot leave a paid shop locked. Called by the platform
 * webhook, by the processing page on return from Checkout, and by the subscribe
 * page's heal.
 *
 * Returns null when nothing changed: no shop matches the customer (4c), the
 * shop already holds a different live subscription (BR-11, 4h), or the status
 * is `incomplete` (BR-3).
 */
export async function syncShopSubscription(
  tx: DbOrTx,
  subscriptionId: string
): Promise<SubscriptionSyncOutcome | null> {
  const stripe = getStripeClient();
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const customerId = idOf(subscription.customer);
  if (!customerId) {
    console.warn("[stripe-billing] subscription has no customer", { subscriptionId });
    return null;
  }

  const shop = await tx.query.shops.findFirst({
    where: (table, { eq: equals }) => equals(table.stripeCustomerId, customerId),
  });
  if (!shop) {
    console.warn("[stripe-billing] no shop for Billing Customer", {
      customerId,
      subscriptionId,
    });
    return null;
  }

  if (shop.stripeSubscriptionId && shop.stripeSubscriptionId !== subscription.id) {
    const stored = await stripe.subscriptions.retrieve(shop.stripeSubscriptionId);
    if (isLiveStripeSubscription(stored.status)) {
      console.warn("[stripe-billing] second subscription ignored; shop holds a live one", {
        shopId: shop.id,
        stored: shop.stripeSubscriptionId,
        ignored: subscription.id,
      });
      return null;
    }
  }

  const mapped = mapStripeSubscriptionStatus(subscription.status);
  if (!mapped) return null;

  await tx
    .update(shops)
    .set({
      subscriptionStatus: mapped,
      stripeSubscriptionId: subscription.id,
      // Logging only since UC-10 BR-5; no event is compared against it.
      lastWebhookEventAt: new Date(),
    })
    .where(eq(shops.id, shop.id));

  return {
    shopId: shop.id,
    subscriptionId: subscription.id,
    ownerUserId: shop.ownerUserId,
    previousStatus: shop.subscriptionStatus,
    newStatus: mapped,
    currentPeriodEnd: subscription.current_period_end
      ? new Date(subscription.current_period_end * 1000)
      : null,
  };
}
