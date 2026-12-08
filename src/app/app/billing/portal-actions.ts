"use server"

import { getShopByOwnerId } from "@/lib/queries/shops"
import { requireAuth } from "@/lib/session"
import { createBillingPortalUrl } from "@/lib/stripe-billing"

export type PortalResult = { url: string } | { error: string }

/**
 * Open the Stripe Billing portal for the Merchant's Billing Customer
 * (UC-10 flow 1b): card update, invoices, plan switch and cancel.
 */
export async function openBillingPortal(): Promise<PortalResult> {
  const session = await requireAuth()
  const shop = await getShopByOwnerId(session.user.id)
  if (!shop?.stripeCustomerId) {
    return { error: "No ShowUp Pro subscription to manage yet." }
  }

  try {
    return { url: await createBillingPortalUrl(shop.stripeCustomerId) }
  } catch (error) {
    console.error("[stripe-billing] openBillingPortal failed", { shopId: shop.id, error })
    return { error: "Something went wrong. Please try again." }
  }
}
