import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { getClientEnv } from "@/lib/env";
import { getMccForBusinessType } from "@/lib/mcc-mapping";
import { DEFAULT_SHOP_CURRENCY } from "@/lib/money";
import { getShopByOwnerId } from "@/lib/queries/shops";
import { shops } from "@/lib/schema";
import { requireAuth } from "@/lib/session";
import { getStripeClient, STRIPE_DASHBOARD_URL } from "@/lib/stripe";

export async function POST() {
  try {
    const session = await requireAuth();
    const shop = await getShopByOwnerId(session.user.id);

    if (!shop) {
      return NextResponse.json(
        { error: "No shop found for user" },
        { status: 404 }
      );
    }

    const stripe = getStripeClient();
    const appUrl = getClientEnv().NEXT_PUBLIC_APP_URL;

    // Already onboarded — send the merchant to their Stripe dashboard
    if (
      shop.stripeAccountId &&
      shop.stripeOnboardingStatus === "complete"
    ) {
      return NextResponse.json({ url: STRIPE_DASHBOARD_URL });
    }

    let accountId = shop.stripeAccountId;

    // No account yet — create one with Stripe responsible for losses (UC-8 BR-1).
    if (!accountId) {
      const account = await stripe.accounts.create({
        controller: {
          losses: { payments: "stripe" },
          fees: { payer: "account" },
          stripe_dashboard: { type: "full" },
          requirement_collection: "stripe",
        },
        country: "GB",
        default_currency: DEFAULT_SHOP_CURRENCY.toLowerCase(),
        metadata: { shopId: shop.id, shopSlug: shop.slug },
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        business_type: "individual",
        individual: {
          first_name: (session.user.name?.split(" ")[0] ?? "").slice(0, 100),
          last_name: (session.user.name?.split(" ").slice(1).join(" ") ?? "").slice(0, 100),
          email: session.user.email,
          address: { country: "GB" },
        },
        business_profile: {
          // Stripe derives the card statement descriptor from the name (UC-8 BR-11, #163).
          name: shop.name,
          mcc: getMccForBusinessType(shop.businessType),
          url: `${appUrl}/book/${shop.slug}`,
          product_description: `${shop.name} — appointment booking via ShowUp`,
        },
      });

      accountId = account.id;

      await db
        .update(shops)
        .set({
          stripeAccountId: accountId,
          stripeOnboardingStatus: "pending",
          stripeAccountCreatedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(shops.id, shop.id));
    }

    // Create an Account Link for onboarding (new account or resumed pending)
    const accountLink = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${appUrl}/api/settings/stripe-connect/refresh`,
      return_url: `${appUrl}/app/settings/stripe-connect?status=complete`,
      type: "account_onboarding",
    });

    return NextResponse.json({ url: accountLink.url });
  } catch (error) {
    console.error("[stripe-connect/create-account] Failed", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "Failed to create Stripe Connect account" },
      { status: 500 }
    );
  }
}
