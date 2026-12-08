"use server"

import { db } from "@/lib/db"
import { requireAuth } from "@/lib/session"
import { getStripeClient } from "@/lib/stripe"
import { syncShopSubscription } from "@/lib/stripe-subscription-events"

export async function getSubscriptionStatus() {
  const session = await requireAuth()
  const shop = await db.query.shops.findFirst({
    where: (table, { eq }) => eq(table.ownerUserId, session.user.id),
    columns: { subscriptionStatus: true },
  })
  return shop?.subscriptionStatus ?? null
}

export type CheckoutConfirmation = {
  status: "trialing" | "active" | "past_due" | "canceled" | null
  nextChargeAt: string | null
}

/**
 * Confirm a returning Merchant's subscription with Stripe (UC-10 step 4).
 *
 * Runs on return from Checkout, before any webhook arrives, so a paid shop is
 * live at once. The session must belong to the Merchant's own shop.
 */
export async function confirmCheckoutSession(sessionId: string): Promise<CheckoutConfirmation> {
  const session = await requireAuth()
  const shop = await db.query.shops.findFirst({
    where: (table, { eq }) => eq(table.ownerUserId, session.user.id),
    columns: { id: true, subscriptionStatus: true },
  })
  if (!shop) return { status: null, nextChargeAt: null }

  try {
    const checkout = await getStripeClient().checkout.sessions.retrieve(sessionId)
    const subscriptionId =
      typeof checkout.subscription === "string" ? checkout.subscription : checkout.subscription?.id
    if (checkout.client_reference_id !== shop.id || !subscriptionId) {
      return { status: shop.subscriptionStatus, nextChargeAt: null }
    }

    const outcome = await db.transaction((tx) => syncShopSubscription(tx, subscriptionId))
    if (outcome) {
      return {
        status: outcome.newStatus,
        nextChargeAt: outcome.currentPeriodEnd?.toISOString() ?? null,
      }
    }
  } catch (error) {
    console.error("[stripe-billing] confirmCheckoutSession failed", { shopId: shop.id, error })
  }

  const current = await db.query.shops.findFirst({
    where: (table, { eq }) => eq(table.id, shop.id),
    columns: { subscriptionStatus: true },
  })
  return { status: current?.subscriptionStatus ?? null, nextChargeAt: null }
}
