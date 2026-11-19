import type Stripe from "stripe";

/**
 * Stripe request options for a payment (UC-8 BR-3, BR-4).
 *
 * A direct charge lives on the connected account, so every call for that payment
 * must name the account. A payment with no recorded account lives on the platform.
 */
export const paymentStripeOptions = (payment: {
  stripeAccountId: string | null;
}): Stripe.RequestOptions =>
  payment.stripeAccountId ? { stripeAccount: payment.stripeAccountId } : {};
