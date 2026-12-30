import { and, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { sendBookingConfirmationSMS, sendBookingConfirmationEmail } from "@/lib/messages";
import { syncAppointmentCalendarEvent } from "@/lib/queries/appointments";
import { appointments, payments, slotOffers, slotOpenings } from "@/lib/schema";
import { normalizeStripePaymentStatus } from "@/lib/stripe";
import { processRefund } from "@/lib/stripe-refund";
import type Stripe from "stripe";

// PaymentIntent webhook handling, shared by both Stripe endpoints (UC-8 BR-6).
// A direct charge's events reach /api/stripe/connect-webhook. A payment that
// predates the cutover reports through /api/stripe/webhook.

type DbLike = Pick<typeof db, "query" | "update">;

const handlePaymentIntent = async (
  tx: DbLike,
  intent: Stripe.PaymentIntent,
  appointmentUpdates: {
    paymentStatus: "paid" | "failed";
    status: "booked" | "pending" | "cancelled";
  },
  paymentStatusOverride?: "succeeded" | "failed" | "canceled",
  options?: {
    incrementAttempts?: boolean;
  }
) => {
  const payment = await tx.query.payments.findFirst({
    where: (table, { eq }) => eq(table.stripePaymentIntentId, intent.id),
  });

  if (!payment) {
    return null;
  }

  if (payment.status === "succeeded") {
    return null;
  }

  const paymentUpdate: {
    status: typeof payments.$inferInsert.status;
    updatedAt: Date;
    attempts?: ReturnType<typeof sql<number>>;
  } = {
    status: paymentStatusOverride ?? normalizeStripePaymentStatus(intent.status),
    updatedAt: new Date(),
  };

  if (options?.incrementAttempts) {
    paymentUpdate.attempts = sql`${payments.attempts} + 1`;
  }

  await tx
    .update(payments)
    .set(paymentUpdate)
    .where(eq(payments.id, payment.id));

  const [updatedAppointment] = await tx
    .update(appointments)
    .set({
      paymentStatus: appointmentUpdates.paymentStatus,
      status: appointmentUpdates.status,
      updatedAt: new Date(),
    })
    .where(and(eq(appointments.id, payment.appointmentId), eq(appointments.status, "pending")))
    .returning({ id: appointments.id });

  if (!updatedAppointment) {
    return null;
  }

  return payment.appointmentId;
};

const recoverSlotAfterPaymentFailure = async (
  tx: DbLike,
  intent: Stripe.PaymentIntent
): Promise<string | null> => {
  const payment = await tx.query.payments.findFirst({
    where: (table, { eq: whereEq }) => whereEq(table.stripePaymentIntentId, intent.id),
  });

  if (!payment || payment.status === "succeeded") {
    return null;
  }

  const appointment = await tx.query.appointments.findFirst({
    where: (table, { eq: whereEq }) => whereEq(table.id, payment.appointmentId),
  });

  if (!appointment?.sourceSlotOpeningId) {
    return null;
  }

  const [reopenedSlot] = await tx
    .update(slotOpenings)
    .set({
      status: "open",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(slotOpenings.id, appointment.sourceSlotOpeningId),
        eq(slotOpenings.status, "filled")
      )
    )
    .returning({ id: slotOpenings.id });

  if (!reopenedSlot) {
    return null;
  }

  await tx
    .update(slotOffers)
    .set({
      status: "declined",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(slotOffers.slotOpeningId, appointment.sourceSlotOpeningId),
        eq(slotOffers.customerId, appointment.customerId),
        inArray(slotOffers.status, ["sent", "accepted"])
      )
    );

  return reopenedSlot.id;
};

const triggerOfferLoop = async (slotOpeningId: string): Promise<void> => {
  const appUrl = process.env.APP_URL;
  const internalSecret = process.env.INTERNAL_SECRET;

  if (!appUrl || !internalSecret) {
    console.warn(
      "Skipped offer-loop trigger after payment failure because APP_URL or INTERNAL_SECRET is missing",
      { slotOpeningId }
    );
    return;
  }

  try {
    const response = await fetch(`${appUrl}/api/jobs/offer-loop`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-internal-secret": internalSecret,
      },
      body: JSON.stringify({ slotOpeningId }),
    });

    if (!response.ok) {
      console.error("Offer-loop trigger failed after payment failure", {
        slotOpeningId,
        status: response.status,
      });
    }
  } catch (error) {
    console.error("Offer-loop trigger errored after payment failure", {
      slotOpeningId,
      error,
    });
  }
};

export type PaymentIntentOutcome = {
  appointmentToNotify: string | null;
  appointmentToSyncCalendar: string | null;
  slotOpeningToRetry: string | null;
  /**
   * A payment that succeeded after its booking was cancelled before capture
   * (UC-8 BR-15, #241 D5). Refunded after the transaction commits.
   */
  paymentToRefund?: string | null;
};

const LATE_SUCCESS_CANCEL_REASON = "cancelled_no_payment_captured";

const PAYMENT_INTENT_EVENT_TYPES = new Set<Stripe.Event.Type>([
  "payment_intent.succeeded",
  "payment_intent.payment_failed",
  "payment_intent.canceled",
]);

export const isPaymentIntentEvent = (event: Stripe.Event): boolean =>
  PAYMENT_INTENT_EVENT_TYPES.has(event.type);

/** Applies a PaymentIntent event inside the webhook's transaction. */
export async function applyPaymentIntentEvent(
  tx: DbLike,
  event: Stripe.Event
): Promise<PaymentIntentOutcome> {
  const outcome: PaymentIntentOutcome = {
    appointmentToNotify: null,
    appointmentToSyncCalendar: null,
    slotOpeningToRetry: null,
  };
  const intent = event.data.object as Stripe.PaymentIntent;

  if (event.type === "payment_intent.succeeded") {
    outcome.appointmentToNotify = await handlePaymentIntent(
      tx,
      intent,
      {
        paymentStatus: "paid",
        status: "booked",
      },
      "succeeded",
      { incrementAttempts: true }
    );

    if (outcome.appointmentToNotify) {
      outcome.appointmentToSyncCalendar = outcome.appointmentToNotify;
    } else {
      const existingPayment = await tx.query.payments.findFirst({
        where: (table, { eq: whereEq }) =>
          whereEq(table.stripePaymentIntentId, intent.id),
        columns: { id: true, appointmentId: true, stripeRefundId: true },
      });
      outcome.appointmentToSyncCalendar = existingPayment?.appointmentId ?? null;

      // UC-8 BR-15 (#241 D5): the money arrived for a booking the customer had
      // already cancelled before capture. Mark it paid and refund it after commit.
      if (existingPayment && !existingPayment.stripeRefundId) {
        const [lateSuccess] = await tx
          .update(appointments)
          .set({ paymentStatus: "paid", updatedAt: new Date() })
          .where(
            and(
              eq(appointments.id, existingPayment.appointmentId),
              eq(appointments.status, "cancelled"),
              eq(appointments.resolutionReason, LATE_SUCCESS_CANCEL_REASON)
            )
          )
          .returning({ id: appointments.id });
        if (lateSuccess) {
          outcome.paymentToRefund = existingPayment.id;
        }
      }
    }

    // Detection guard: flag the payout as held if the shop is suspended.
    // A direct charge names the account on the event. A legacy charge names it
    // as the transfer destination.
    const destination = intent.transfer_data?.destination;
    const accountId =
      event.account ??
      (typeof destination === "string" ? destination : destination?.id);

    if (accountId) {
      const shop = await tx.query.shops.findFirst({
        where: (table, { eq: whereEq }) =>
          whereEq(table.stripeAccountId, accountId),
      });

      if (shop?.stripeOnboardingStatus === "suspended") {
        const appointmentId =
          outcome.appointmentToNotify ?? outcome.appointmentToSyncCalendar;
        if (appointmentId) {
          await tx
            .update(appointments)
            .set({ transferHeld: true, updatedAt: new Date() })
            .where(eq(appointments.id, appointmentId));

          console.warn(
            "Payment succeeded but transfer held — shop %s suspended",
            shop.id
          );
        }
      }
    }

    return outcome;
  }

  if (event.type === "payment_intent.payment_failed") {
    await handlePaymentIntent(
      tx,
      intent,
      {
        paymentStatus: "failed",
        status: "pending",
      },
      "failed",
      { incrementAttempts: true }
    );
    outcome.slotOpeningToRetry = await recoverSlotAfterPaymentFailure(tx, intent);
    return outcome;
  }

  if (event.type === "payment_intent.canceled") {
    await handlePaymentIntent(
      tx,
      intent,
      {
        paymentStatus: "failed",
        status: "pending",
      },
      "canceled",
      { incrementAttempts: true }
    );
  }

  return outcome;
}

/** Runs external calls after the webhook's transaction commits. */
export async function runPaymentIntentSideEffects(
  outcome: PaymentIntentOutcome
): Promise<void> {
  const { appointmentToNotify, appointmentToSyncCalendar, slotOpeningToRetry } = outcome;

  if (appointmentToSyncCalendar) {
    try {
      await syncAppointmentCalendarEvent(appointmentToSyncCalendar);
    } catch (error) {
      console.error("Failed to sync calendar event after payment success", {
        appointmentId: appointmentToSyncCalendar,
        error,
      });
    }
  }

  if (appointmentToNotify) {
    try {
      await sendBookingConfirmationSMS(appointmentToNotify);
    } catch (error) {
      console.error("Failed to send booking confirmation SMS", {
        appointmentId: appointmentToNotify,
        error,
      });
    }

    try {
      await sendBookingConfirmationEmail(appointmentToNotify);
    } catch (error) {
      console.error("Failed to send booking confirmation email", {
        appointmentId: appointmentToNotify,
        error,
      });
    }
  }

  if (slotOpeningToRetry) {
    await triggerOfferLoop(slotOpeningToRetry);
  }

  if (outcome.paymentToRefund) {
    await refundLateSuccess(outcome.paymentToRefund);
  }
}

/** UC-8 BR-15: refund a success that arrived for a booking cancelled before capture. */
async function refundLateSuccess(paymentId: string): Promise<void> {
  try {
    const payment = await db.query.payments.findFirst({
      where: (table, { eq: whereEq }) => whereEq(table.id, paymentId),
    });
    if (!payment || payment.status !== "succeeded" || payment.stripeRefundId) {
      return;
    }
    const appointment = await db.query.appointments.findFirst({
      where: (table, { eq: whereEq }) => whereEq(table.id, payment.appointmentId),
    });
    if (
      !appointment ||
      appointment.status !== "cancelled" ||
      appointment.resolutionReason !== LATE_SUCCESS_CANCEL_REASON
    ) {
      return;
    }
    await processRefund({ appointment, payment, cutoffTime: new Date() });
  } catch (error) {
    console.error("Failed to refund a payment that succeeded after cancellation", {
      paymentId,
      error,
    });
  }
}
