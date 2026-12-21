"use server"

import { getShopByOwnerId } from "@/lib/queries/shops"
import { requireAuth } from "@/lib/session"
import { getStripeClient } from "@/lib/stripe"
import {
  appOrigin,
  createBillingPortalUrl,
  findLiveSubscription,
  getOrCreateBillingCustomer,
  getPriceId,
  type Plan,
} from "@/lib/stripe-billing"

export type CheckoutStartResult = { url: string } | { error: string }

/**
 * Open Stripe Checkout for ShowUp Pro (UC-10 steps 1 to 2).
 *
 * BR-9: the first period is charged at checkout; no trial is passed, so Stripe
 * creates none. BR-11: when the shop's Billing Customer already holds a live
 * subscription, the Merchant goes to the Billing portal instead (flow 2b).
 */
export async function startSubscriptionCheckout(plan: Plan): Promise<CheckoutStartResult> {
  if (plan !== "monthly" && plan !== "annual") return { error: "Unknown plan" }

  const session = await requireAuth()
  const shop = await getShopByOwnerId(session.user.id)
  if (!shop) return { error: "No shop found" }

  try {
    const customerId = await getOrCreateBillingCustomer(shop, session.user.email ?? null)

    const live = await findLiveSubscription(customerId)
    if (live) {
      return { url: await createBillingPortalUrl(customerId) }
    }

    const checkout = await getStripeClient().checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: shop.id,
      line_items: [{ price: getPriceId(plan), quantity: 1 }],
      success_url: `${appOrigin()}/app/billing/processing?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appOrigin()}/app/billing/subscribe`,
      metadata: { shopId: shop.id },
      subscription_data: { metadata: { shopId: shop.id } },
      // Lets a Merchant enter a Stripe Promotion Code at Checkout (#174). A
      // Customer-level coupon would skip the code box and the journey with it.
      allow_promotion_codes: true,
    })

    if (!checkout.url) return { error: "Checkout is unavailable. Please try again." }
    return { url: checkout.url }
  } catch (error) {
    console.error("[stripe-billing] startSubscriptionCheckout failed", { shopId: shop.id, error })
    return { error: "Something went wrong. Please try again." }
  }
}
