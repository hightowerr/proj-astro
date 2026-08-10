import { and, desc, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  appointments,
  customerScores,
  slotOffers,
  soonerAlerts,
  slotOpenings,
} from "@/lib/schema";

/**
 * Create a Sooner Alert for a top-tier customer's existing appointment.
 */
export async function createSoonerAlert(params: {
  shopId: string;
  appointmentId: string;
  eventTypeId: string;
  customerId: string;
}) {
  const [alert] = await db
    .insert(soonerAlerts)
    .values({
      shopId: params.shopId,
      appointmentId: params.appointmentId,
      eventTypeId: params.eventTypeId,
      customerId: params.customerId,
      status: "active",
    })
    .returning();

  return alert;
}

/**
 * Cancel an active or matched Sooner Alert by setting status to 'cancelled'.
 * If the alert was matched, clear the priority window on the slot opening.
 */
export async function cancelSoonerAlert(appointmentId: string) {
  const [alert] = await db
    .update(soonerAlerts)
    .set({ status: "cancelled" })
    .where(
      and(
        eq(soonerAlerts.appointmentId, appointmentId),
        sql`${soonerAlerts.status} IN ('active', 'matched')`
      )
    )
    .returning();

  if (!alert) return null;

  // If the alert was matched, clear the priority window on the slot opening
  // and decline any live sooner_alert offers so the customer can't accept stale SMS
  if (alert.matchedSlotOpeningId) {
    await db
      .update(slotOpenings)
      .set({ priorityExpiresAt: null })
      .where(eq(slotOpenings.id, alert.matchedSlotOpeningId));

    await db
      .update(slotOffers)
      .set({ status: "declined", updatedAt: new Date() })
      .where(
        and(
          eq(slotOffers.slotOpeningId, alert.matchedSlotOpeningId),
          eq(slotOffers.source, "sooner_alert"),
          eq(slotOffers.status, "sent")
        )
      );
  }

  return alert;
}

/**
 * Get the active Sooner Alert for an appointment (if any).
 */
export async function getActiveSoonerAlert(appointmentId: string) {
  const [alert] = await db
    .select()
    .from(soonerAlerts)
    .where(
      and(
        eq(soonerAlerts.appointmentId, appointmentId),
        eq(soonerAlerts.status, "active")
      )
    )
    .limit(1);

  return alert ?? null;
}

/**
 * Get the Sooner Alert for an appointment in any status (for manage page display).
 */
export async function getSoonerAlertForAppointment(appointmentId: string) {
  const [alert] = await db
    .select()
    .from(soonerAlerts)
    .where(eq(soonerAlerts.appointmentId, appointmentId))
    .limit(1);

  return alert ?? null;
}

/**
 * Find a matching active Sooner Alert for a slot opening.
 *
 * Matching rules:
 * 1. Same shop
 * 2. Same event type
 * 3. Alert status is 'active'
 * 4. Opening is earlier than the alert holder's current booking
 * 5. Opening is in the future
 *
 * When multiple alerts match, pick the one with the latest original
 * appointment (the customer waiting longest benefits most).
 */
export async function findMatchingSoonerAlert(params: {
  shopId: string;
  eventTypeId: string;
  slotOpeningStartsAt: Date;
}) {
  const now = new Date();

  if (params.slotOpeningStartsAt <= now) {
    return null;
  }

  const [match] = await db
    .select({
      alert: soonerAlerts,
      appointmentStartsAt: appointments.startsAt,
    })
    .from(soonerAlerts)
    .innerJoin(
      appointments,
      eq(appointments.id, soonerAlerts.appointmentId)
    )
    .where(
      and(
        eq(soonerAlerts.shopId, params.shopId),
        eq(soonerAlerts.eventTypeId, params.eventTypeId),
        eq(soonerAlerts.status, "active"),
        gt(appointments.startsAt, params.slotOpeningStartsAt)
      )
    )
    .orderBy(desc(appointments.startsAt))
    .limit(1);

  return match ?? null;
}

/**
 * Set a Sooner Alert to 'matched' status with the matched slot opening.
 */
export async function matchSoonerAlert(
  alertId: string,
  slotOpeningId: string
) {
  const now = new Date();

  const [alert] = await db
    .update(soonerAlerts)
    .set({
      status: "matched",
      matchedSlotOpeningId: slotOpeningId,
      matchedAt: now,
    })
    .where(
      and(eq(soonerAlerts.id, alertId), eq(soonerAlerts.status, "active"))
    )
    .returning();

  return alert ?? null;
}

/**
 * Expire matched alerts that have exceeded the priority window (30 minutes).
 */
export async function expireMatchedAlerts() {
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);

  const expired = await db
    .update(soonerAlerts)
    .set({ status: "expired", expiredAt: new Date() })
    .where(
      and(
        eq(soonerAlerts.status, "matched"),
        lt(soonerAlerts.matchedAt, thirtyMinutesAgo)
      )
    )
    .returning({ id: soonerAlerts.id, matchedSlotOpeningId: soonerAlerts.matchedSlotOpeningId });

  // Clear priorityExpiresAt on the associated slot openings
  for (const alert of expired) {
    if (alert.matchedSlotOpeningId) {
      await db
        .update(slotOpenings)
        .set({ priorityExpiresAt: null })
        .where(eq(slotOpenings.id, alert.matchedSlotOpeningId));
    }
  }

  return expired;
}

/**
 * Expire active alerts whose original appointment date has passed.
 */
export async function expireStaleAlerts() {
  const now = new Date();

  const expired = await db
    .update(soonerAlerts)
    .set({ status: "expired", expiredAt: now })
    .where(
      and(
        eq(soonerAlerts.status, "active"),
        sql`EXISTS (
          SELECT 1 FROM appointments a
          WHERE a.id = ${soonerAlerts.appointmentId}
          AND a.starts_at < ${now.toISOString()}
        )`
      )
    )
    .returning({ id: soonerAlerts.id });

  return expired;
}

/**
 * Get the customer's tier for a specific shop.
 */
export async function getCustomerTier(
  customerId: string,
  shopId: string
): Promise<"top" | "neutral" | "risk" | null> {
  const [score] = await db
    .select({ tier: customerScores.tier })
    .from(customerScores)
    .where(
      and(
        eq(customerScores.customerId, customerId),
        eq(customerScores.shopId, shopId)
      )
    )
    .limit(1);

  return score?.tier ?? null;
}
