import { sendSubscriptionTransitionEmail } from "@/lib/billing-emails";
import { db } from "@/lib/db";
import {
  applyPaymentIntentEvent,
  isPaymentIntentEvent,
  runPaymentIntentSideEffects,
} from "@/lib/payment-intent-events";
import { processedStripeEvents } from "@/lib/schema";
import { getStripeClient, getStripeWebhookSecret } from "@/lib/stripe";
import {
  isSubscriptionEvent,
  type SubscriptionSyncOutcome,
  syncShopSubscription,
} from "@/lib/stripe-subscription-events";
import type Stripe from "stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Missing signature" }, { status: 400 });
  }

  const payload = await req.text();
  let event: Stripe.Event;

  try {
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      getStripeWebhookSecret()
    );
  } catch (error) {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }

  let outcome;
  let subscriptionOutcome: SubscriptionSyncOutcome | null = null;
  try {
    outcome = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(processedStripeEvents)
        .values({ id: event.id })
        .onConflictDoNothing()
        .returning();

      if (inserted.length === 0) {
        return null;
      }

      if (isPaymentIntentEvent(event)) {
        return applyPaymentIntentEvent(tx, event);
      }

      // UC-10: the event names the subscription; the shop records Stripe's
      // current state for it, never the event's copy (BR-5).
      if (isSubscriptionEvent(event)) {
        subscriptionOutcome = await syncShopSubscription(tx, event.data.object.id);
        return null;
      }

      console.warn("Unexpected event type at platform webhook — check Stripe webhook configuration", {
        eventType: event.type,
        eventId: event.id,
        endpoint: "/api/stripe/webhook",
      });
      return null;
    });
  } catch (error) {
    console.error("Stripe webhook DB transaction failed", {
      eventId: event.id,
      type: event.type,
      error,
    });
    return Response.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  if (outcome) {
    await runPaymentIntentSideEffects(outcome);
  }

  // UC-10 BR-8: billing emails send after the status change commits.
  if (subscriptionOutcome) {
    await sendSubscriptionTransitionEmail(subscriptionOutcome);
  }

  return Response.json({ received: true });
}
