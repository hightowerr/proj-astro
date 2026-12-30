import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  applyPaymentIntentEvent,
  runPaymentIntentSideEffects,
} from "@/lib/payment-intent-events";
import { paymentStripeOptions } from "@/lib/payment-stripe-options";
import { payments } from "@/lib/schema";
import { getStripeClient, normalizeStripePaymentStatus, stripeIsMocked } from "@/lib/stripe";
import type Stripe from "stripe";

/**
 * One way for a payment's state to reach ShowUp (UC-8 BR-12, #241).
 *
 * The webhook used to be the only path that booked a paid appointment, so a lost
 * or rejected webhook stranded the booking as `pending`: no confirmation, no
 * reminders, nothing on the dashboard. Three pull paths now ask Stripe directly
 * — the booking page on return, a daily job, and the Merchant's dashboard — and
 * all three apply the answer through the webhook's own code, so whichever path
 * learns of a success first books it and the others change nothing.
 */

/** UC-8 BR-14 / decision D4: a sweep picks up payments pending longer than this. */
export const STALE_PAYMENT_AGE_MS = 10 * 60_000;

/** Decision D8: the dashboard sweep checks at most this many, for at most this long. */
export const DASHBOARD_SWEEP_LIMIT = 10;
export const DASHBOARD_SWEEP_TIMEOUT_MS = 3_000;

/** Payment statuses a sweep re-checks: not yet final in ShowUp's record. */
const UNSETTLED_STATUSES = ["requires_payment_method", "requires_action", "processing"] as const;

/** The webhook event a final PaymentIntent status corresponds to. */
const EVENT_FOR_FINAL_STATUS: Partial<Record<Stripe.PaymentIntent.Status, Stripe.Event.Type>> = {
  succeeded: "payment_intent.succeeded",
  canceled: "payment_intent.canceled",
};

export type SyncResult = {
  /** True when this call moved the booking from pending to booked (and confirmed it). */
  transitioned: boolean;
  /** True when this call found a late success on a cancelled booking and refunded it. */
  refunded: boolean;
  status: Stripe.PaymentIntent.Status;
};

/** Applies a PaymentIntent, as Stripe reports it now, to ShowUp. Safe to repeat. */
export async function syncPaymentIntent(
  intent: Stripe.PaymentIntent,
  options: { accountId?: string | null } = {}
): Promise<SyncResult> {
  const eventType = EVENT_FOR_FINAL_STATUS[intent.status];

  if (!eventType) {
    // Not final (processing, requires_action, requires_payment_method): record what
    // Stripe says and leave the booking pending. A later check or the webhook finishes it.
    const normalized = normalizeStripePaymentStatus(intent.status);
    await db
      .update(payments)
      .set({ status: normalized, updatedAt: new Date() })
      .where(
        and(
          eq(payments.stripePaymentIntentId, intent.id),
          ne(payments.status, "succeeded"),
          ne(payments.status, normalized)
        )
      );
    return { transitioned: false, refunded: false, status: intent.status };
  }

  // The webhook's own handler, given the event Stripe would have sent.
  const event = {
    id: `sync_${intent.id}`,
    object: "event",
    type: eventType,
    account: options.accountId ?? undefined,
    data: { object: intent },
  } as unknown as Stripe.Event;

  const outcome = await db.transaction((tx) => applyPaymentIntentEvent(tx, event));
  await runPaymentIntentSideEffects(outcome);

  return {
    transitioned: Boolean(outcome.appointmentToNotify),
    refunded: Boolean(outcome.paymentToRefund),
    status: intent.status,
  };
}

type UnsettledPayment = {
  id: string;
  stripePaymentIntentId: string | null;
  stripeAccountId: string | null;
};

export type RetrieveIntent = (payment: UnsettledPayment) => Promise<Stripe.PaymentIntent>;

const retrieveFromStripe: RetrieveIntent = (payment) =>
  getStripeClient().paymentIntents.retrieve(
    payment.stripePaymentIntentId!,
    {},
    paymentStripeOptions(payment)
  );

export type SweepResult = {
  checked: number;
  repaired: number;
  errors: string[];
  skipped?: string;
};

/**
 * Checks unsettled payments with Stripe and applies each through `syncPaymentIntent`
 * (UC-8 flow 6a). Newest first, so old abandoned payments never crowd out new ones.
 * `repaired` counts bookings this sweep confirmed or refunded: a non-zero count means
 * the webhook did not deliver them (R6).
 */
export async function sweepStalePayments(options: {
  shopId?: string;
  olderThanMs: number;
  limit: number;
  retrieve?: RetrieveIntent;
}): Promise<SweepResult> {
  if (!options.retrieve && stripeIsMocked()) {
    return { checked: 0, repaired: 0, errors: [], skipped: "Stripe is disabled in test mode" };
  }
  const retrieve = options.retrieve ?? retrieveFromStripe;
  const cutoff = new Date(Date.now() - options.olderThanMs);

  const unsettled = await db.query.payments.findMany({
    where: (table, { and: all, eq: is, inArray, isNotNull, lt }) =>
      all(
        inArray(table.status, [...UNSETTLED_STATUSES]),
        isNotNull(table.stripePaymentIntentId),
        // olderThanMs 0 (Reconcile) means no age filter: comparing a just-written row with
        // the app clock would miss it whenever the database clock runs slightly ahead.
        options.olderThanMs > 0 ? lt(table.createdAt, cutoff) : undefined,
        options.shopId ? is(table.shopId, options.shopId) : undefined
      ),
    orderBy: (table, { desc }) => [desc(table.createdAt)],
    limit: options.limit,
    columns: { id: true, stripePaymentIntentId: true, stripeAccountId: true },
  });

  const result: SweepResult = { checked: 0, repaired: 0, errors: [] };
  for (const payment of unsettled) {
    result.checked += 1;
    try {
      const intent = await retrieve(payment);
      const synced = await syncPaymentIntent(intent, { accountId: payment.stripeAccountId });
      if (synced.transitioned || synced.refunded) {
        result.repaired += 1;
      }
    } catch (error) {
      result.errors.push(
        `payment ${payment.id}: ${error instanceof Error ? error.message : "unknown error"}`
      );
    }
  }
  return result;
}

/**
 * The Merchant's dashboard sweep (UC-8 BR-14, decision D8): bounded in count and time,
 * and it never throws, so a Stripe problem can never stop the page rendering.
 */
export async function sweepShopOnPageLoad(
  shopId: string,
  retrieve?: RetrieveIntent
): Promise<SweepResult | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      sweepStalePayments({
        shopId,
        olderThanMs: STALE_PAYMENT_AGE_MS,
        limit: DASHBOARD_SWEEP_LIMIT,
        ...(retrieve ? { retrieve } : {}),
      }),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), DASHBOARD_SWEEP_TIMEOUT_MS);
      }),
    ]);
  } catch (error) {
    console.error("[payment-sync] dashboard sweep failed", { shopId, error });
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
