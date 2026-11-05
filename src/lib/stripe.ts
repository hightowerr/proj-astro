import Stripe from "stripe";
import { isProductionRuntime } from "@/lib/env";

let stripeClient: Stripe | null = null;

export const stripeIsMocked = () => {
  // Never mock real money. `checkEnv()` also refuses to boot production with
  // these flags set, but the guard lives here too so no caller can be fooled
  // by a mis-set variable (JSM audit B3).
  if (isProductionRuntime()) return false;

  const mocked =
    process.env.STRIPE_MOCKED === "true" ||
    process.env.PLAYWRIGHT === "true" ||
    process.env.NODE_ENV === "test";

  if (process.env.PLAYWRIGHT === "true") {
    console.warn("[stripe] stripeIsMocked check", {
      mocked,
      STRIPE_MOCKED: process.env.STRIPE_MOCKED,
      PLAYWRIGHT: process.env.PLAYWRIGHT,
      NODE_ENV: process.env.NODE_ENV,
    });
  }

  return mocked;
};

export const getStripeClient = () => {
  if (stripeClient) return stripeClient;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is missing");
  }

  stripeClient = new Stripe(secretKey, {
    apiVersion: "2024-06-20",
  });

  return stripeClient;
};

export const getStripeWebhookSecret = () => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is missing");
  }
  return secret;
};

export const normalizeStripePaymentStatus = (
  status: Stripe.PaymentIntent.Status
) => {
  switch (status) {
    case "requires_payment_method":
    case "requires_action":
    case "processing":
    case "succeeded":
    case "canceled":
      return status;
    case "requires_capture":
    case "requires_confirmation":
      return "processing";
    default:
      return "processing";
  }
};

// A full-dashboard connected account signs in here directly. It cannot use a login link.
export const STRIPE_DASHBOARD_URL = "https://dashboard.stripe.com";

export function stripeDashboardLink(stripePaymentIntentId: string): string {
  const isTest =
    stripePaymentIntentId.startsWith("pi_test_") ||
    process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_");
  const base = isTest
    ? "https://dashboard.stripe.com/test/payments"
    : "https://dashboard.stripe.com/payments";
  return `${base}/${stripePaymentIntentId}`;
}
