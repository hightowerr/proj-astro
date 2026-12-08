import { unstable_cache } from "next/cache";
import { getStripeClient } from "@/lib/stripe";

/**
 * ShowUp Pro prices, read from the two Stripe Prices that Checkout charges
 * (UC-10 BR-13). No price is hard-coded anywhere a Merchant reads one.
 */
export type ProPrices = {
  currencySymbol: string;
  monthly: number;
  annual: number;
  annualPerMonth: number;
  annualSaving: number;
  savePercent: number;
};

const SYMBOLS: Record<string, string> = { gbp: "£", usd: "$", eur: "€" };

export const currencySymbol = (currency: string) =>
  SYMBOLS[currency.toLowerCase()] ?? `${currency.toUpperCase()} `;

/** Throws on any failure, so an error is never cached. */
async function fetchProPrices(): Promise<ProPrices> {
  const monthlyId = process.env.STRIPE_PRICE_ID_MONTHLY;
  const annualId = process.env.STRIPE_PRICE_ID_ANNUAL;
  if (!monthlyId || !annualId) {
    throw new Error("STRIPE_PRICE_ID_MONTHLY or STRIPE_PRICE_ID_ANNUAL is not set");
  }

  const stripe = getStripeClient();
  const [monthlyPrice, annualPrice] = await Promise.all([
    stripe.prices.retrieve(monthlyId),
    stripe.prices.retrieve(annualId),
  ]);
  if (monthlyPrice.unit_amount == null || annualPrice.unit_amount == null) {
    throw new Error("a ShowUp Pro Price has no unit amount");
  }

  const monthly = monthlyPrice.unit_amount / 100;
  const annual = annualPrice.unit_amount / 100;
  const yearAtMonthly = monthly * 12;
  return {
    currencySymbol: currencySymbol(monthlyPrice.currency),
    monthly,
    annual,
    annualPerMonth: Math.round((annual / 12) * 100) / 100,
    annualSaving: Math.round((yearAtMonthly - annual) * 100) / 100,
    savePercent: Math.round((1 - annual / yearAtMonthly) * 100),
  };
}

/** Uncached read; null when Stripe cannot answer. */
export async function loadProPrices(): Promise<ProPrices | null> {
  try {
    return await fetchProPrices();
  } catch (error) {
    console.error("[stripe-prices] could not read ShowUp Pro prices", { error });
    return null;
  }
}

const cachedProPrices = unstable_cache(fetchProPrices, ["showup-pro-prices"], {
  revalidate: 3600,
});

/**
 * Cached for one hour; a price change in Stripe shows within the hour.
 * A failure returns null and is not cached, so the next request retries.
 */
export async function getProPrices(): Promise<ProPrices | null> {
  try {
    return await cachedProPrices();
  } catch (error) {
    console.error("[stripe-prices] could not read ShowUp Pro prices", { error });
    return null;
  }
}
