import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { deleteCalendarEvent } from "@/lib/google-calendar";
import {
  appointments,
  appointmentEvents,
  payments,
  slotOpenings,
} from "@/lib/schema";
import { processRefund } from "@/lib/stripe-refund";

/**
 * Execute a Sooner Swap: cancel the original appointment, refund the deposit,
 * delete the calendar event, and record a sooner_swap_vacated event.
 *
 * Called after the customer accepts a Sooner Alert offer and the new
 * appointment is created. The original appointment is vacated — not
 * customer-cancelled.
 */
export async function executeSoonerSwap(
  originalAppointmentId: string,
  newAppointmentId: string
): Promise<void> {
  const now = new Date();

  // Load original appointment + payment
  const [row] = await db
    .select({
      appointment: appointments,
      payment: payments,
    })
    .from(appointments)
    .leftJoin(payments, eq(payments.appointmentId, appointments.id))
    .where(eq(appointments.id, originalAppointmentId))
    .limit(1);

  if (!row) {
    console.error("[sooner-swap] original appointment not found", {
      originalAppointmentId,
    });
    return;
  }

  // Refund original deposit (if any) — non-blocking
  if (row.payment && row.payment.status === "succeeded") {
    try {
      await processRefund({
        appointment: row.appointment,
        payment: row.payment,
        cutoffTime: now,
      });
    } catch (refundError) {
      // Refund failure does not block the swap — log for manual reconciliation
      console.error("[sooner-swap] refund failed (non-blocking)", {
        originalAppointmentId,
        paymentId: row.payment.id,
        error: refundError,
      });
    }
  }

  // Cancel original appointment with sooner_swap_vacated event
  await db.transaction(async (tx) => {
    await tx
      .update(appointments)
      .set({
        status: "cancelled",
        cancelledAt: now,
        cancellationSource: "system",
        financialOutcome: row.payment?.status === "succeeded" ? "refunded" : "voided",
        resolutionReason: "sooner_swap_vacated",
        resolvedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(appointments.id, originalAppointmentId),
          eq(appointments.status, "booked")
        )
      );

    const [event] = await tx
      .insert(appointmentEvents)
      .values({
        shopId: row.appointment.shopId,
        appointmentId: originalAppointmentId,
        type: "sooner_swap_vacated",
        occurredAt: now,
        meta: {
          newAppointmentId,
          reason: "sooner_swap_vacated",
          swappedAt: now.toISOString(),
        },
      })
      .returning({ id: appointmentEvents.id });

    if (event?.id) {
      await tx
        .update(appointments)
        .set({ lastEventId: event.id, updatedAt: now })
        .where(eq(appointments.id, originalAppointmentId));
    }
  });

  // Delete calendar event for original appointment — best-effort
  if (row.appointment.calendarEventId) {
    try {
      await deleteCalendarEvent({
        shopId: row.appointment.shopId,
        calendarEventId: row.appointment.calendarEventId,
      });
    } catch (calendarError) {
      console.error("[sooner-swap] calendar event deletion failed", {
        originalAppointmentId,
        calendarEventId: row.appointment.calendarEventId,
        error: calendarError,
      });
    }
  }

  // Create vacancy slot opening with exclusion guard (spec 10)
  // The vacated slot enters general recovery but excludes the swap originator
  if (row.appointment.startsAt > now) {
    try {
      await db.insert(slotOpenings).values({
        shopId: row.appointment.shopId,
        startsAt: row.appointment.startsAt,
        endsAt: row.appointment.endsAt,
        sourceAppointmentId: originalAppointmentId,
        eventTypeId: row.appointment.eventTypeId ?? null,
        status: "open",
        excludeCustomerId: row.appointment.customerId,
      });

      // Trigger the offer loop for the vacancy
      const appUrl = process.env.APP_URL;
      const internalSecret = process.env.INTERNAL_SECRET;
      if (appUrl && internalSecret) {
        const [vacancyOpening] = await db
          .select({ id: slotOpenings.id })
          .from(slotOpenings)
          .where(
            and(
              eq(slotOpenings.sourceAppointmentId, originalAppointmentId),
              eq(slotOpenings.status, "open")
            )
          )
          .limit(1);

        if (vacancyOpening) {
          await fetch(`${appUrl}/api/jobs/offer-loop`, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-internal-secret": internalSecret,
            },
            body: JSON.stringify({ slotOpeningId: vacancyOpening.id }),
          });
        }
      }
    } catch (error) {
      console.error("[sooner-swap] vacancy slot opening creation failed", {
        originalAppointmentId,
        error,
      });
    }
  }

  console.warn("[sooner-swap] execution complete", {
    originalAppointmentId,
    newAppointmentId,
    refunded: row.payment?.status === "succeeded",
  });
}
