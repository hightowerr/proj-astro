import { and, asc, desc, eq, gt, inArray, isNull, lt, sql } from "drizzle-orm";
import { formatDateInTimeZone } from "@/lib/booking";
import { overlapsWithCalendarConflictBuffer } from "@/lib/calendar-conflict-rules";
import {
  CalendarConflictError,
  validateBookingConflict,
} from "@/lib/calendar-conflicts";
import { db } from "@/lib/db";
import {
  fetchCalendarEventsWithCache,
  isAllDayEvent,
} from "@/lib/google-calendar-cache";
import {
  buildSoonerAlertOfferSms,
  buildSoonerSwapConfirmationSms,
  sendBookingConfirmationSMS,
} from "@/lib/messages";
import { createAppointment, getBookingSettingsForShop } from "@/lib/queries/appointments";
import {
  findMatchingSoonerAlert,
  matchSoonerAlert,
} from "@/lib/queries/sooner-alerts";
import { acquireLock, isInCooldown, releaseLock, setCooldown } from "@/lib/redis";
import {
  appointments,
  calendarConnections,
  customerContactPrefs,
  customerNoShowStats,
  customerScores,
  customers,
  eventTypes,
  payments,
  shopPolicies,
  shops,
  slotOffers,
  slotOpenings,
  soonerAlerts,
} from "@/lib/schema";
import { sendTwilioSms } from "@/lib/twilio";

const SOONER_ALERT_PRIORITY_WINDOW_MS = 30 * 60 * 1000;

const isDuplicateSlotOpeningError = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const candidate = error as { code?: string; constraint?: string };
  return candidate.code === "23505" && candidate.constraint === "slot_openings_unique_slot";
};

const normalizeOrigin = (value: string) => value.replace(/\/$/, "");
const appOrigin = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");

/**
 * Create a slot opening for a cancelled appointment.
 * This is non-blocking and should not break cancellation if insertion fails.
 */
export async function createSlotOpeningFromCancellation(
  appointment: typeof appointments.$inferSelect,
  payment: typeof payments.$inferSelect | null | undefined
): Promise<void> {
  if (!payment || payment.status !== "succeeded") {
    return;
  }

  if (appointment.startsAt <= new Date()) {
    return;
  }

  try {
    const [slotOpening] = await db
      .insert(slotOpenings)
      .values({
        shopId: appointment.shopId,
        startsAt: appointment.startsAt,
        endsAt: appointment.endsAt,
        sourceAppointmentId: appointment.id,
        status: "open",
        eventTypeId: appointment.eventTypeId ?? null,
      })
      .returning({ id: slotOpenings.id });

    if (!slotOpening) {
      console.error(`Slot opening insert returned no row for appointment ${appointment.id}`);
      return;
    }

    // Sooner Alert matching: check for active alerts before triggering general offer loop
    if (appointment.eventTypeId) {
      try {
        const match = await findMatchingSoonerAlert({
          shopId: appointment.shopId,
          eventTypeId: appointment.eventTypeId,
          slotOpeningStartsAt: appointment.startsAt,
        });

        if (match) {
          const matched = await matchSoonerAlert(match.alert.id, slotOpening.id);
          if (matched) {
            // Set priority window on the slot opening
            await db
              .update(slotOpenings)
              .set({
                priorityExpiresAt: new Date(
                  Date.now() + SOONER_ALERT_PRIORITY_WINDOW_MS
                ),
              })
              .where(eq(slotOpenings.id, slotOpening.id));

            console.warn("[slot-recovery] sooner alert matched", {
              slotOpeningId: slotOpening.id,
              alertId: matched.id,
              customerId: matched.customerId,
            });

            // Send priority SMS to the alert holder
            try {
              const [customer] = await db
                .select({
                  phone: customers.phone,
                  fullName: customers.fullName,
                })
                .from(customers)
                .where(eq(customers.id, matched.customerId))
                .limit(1);

              if (customer?.phone) {
                const firstName = customer.fullName.split(" ")[0] ?? customer.fullName;
                const openingDate = appointment.startsAt.toLocaleDateString(
                  "en-GB",
                  { weekday: "short", day: "numeric", month: "short" }
                );
                const openingTime = appointment.startsAt.toLocaleTimeString(
                  "en-GB",
                  { hour: "2-digit", minute: "2-digit" }
                );
                const originalDate =
                  match.appointmentStartsAt.toLocaleDateString("en-GB", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  });
                const daysBefore = Math.round(
                  (match.appointmentStartsAt.getTime() -
                    appointment.startsAt.getTime()) /
                    (1000 * 60 * 60 * 24)
                );

                let serviceName = "";
                let isVirtual = false;
                if (appointment.eventTypeId) {
                  const [et] = await db
                    .select({
                      name: eventTypes.name,
                      isVirtual: eventTypes.isVirtual,
                    })
                    .from(eventTypes)
                    .where(eq(eventTypes.id, appointment.eventTypeId))
                    .limit(1);
                  serviceName = et?.name ?? "";
                  isVirtual = et?.isVirtual ?? false;
                }

                const smsBody = buildSoonerAlertOfferSms({
                  firstName,
                  openingTime,
                  openingDate,
                  serviceName,
                  daysBefore,
                  originalDate,
                  isVirtual,
                });

                await sendTwilioSms({ to: customer.phone, body: smsBody });

                // Create slot offer with source 'sooner_alert'
                const expiresAt = new Date(
                  Date.now() + SOONER_ALERT_PRIORITY_WINDOW_MS
                );
                await db
                  .insert(slotOffers)
                  .values({
                    slotOpeningId: slotOpening.id,
                    customerId: matched.customerId,
                    channel: "sms",
                    source: "sooner_alert",
                    status: "sent",
                    expiresAt,
                  })
                  .onConflictDoNothing();
              }
            } catch (smsError) {
              console.error(
                `[slot-recovery] sooner alert SMS failed for alert ${matched.id}:`,
                smsError
              );
            }

            return;
          }
        }
      } catch (error) {
        // Sooner Alert matching is non-blocking — fall through to general offer loop
        console.error(
          `[slot-recovery] sooner alert matching failed for opening ${slotOpening.id}:`,
          error
        );
      }
    }

    const appUrl = process.env.APP_URL;
    const internalSecret = process.env.INTERNAL_SECRET;
    if (!appUrl || !internalSecret) {
      console.warn("APP_URL or INTERNAL_SECRET not set - offer loop not triggered");
      return;
    }

    try {
      const response = await fetch(`${appUrl}/api/jobs/offer-loop`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-internal-secret": internalSecret,
        },
        body: JSON.stringify({ slotOpeningId: slotOpening.id }),
      });

      if (!response.ok) {
        console.error(
          `Offer loop trigger failed for slot opening ${slotOpening.id}: ${response.status}`
        );
      }
    } catch (error) {
      console.error(`Failed to trigger offer loop for slot opening ${slotOpening.id}:`, error);
    }
  } catch (error) {
    if (isDuplicateSlotOpeningError(error)) {
      console.warn(
        `Slot opening already exists for shop ${appointment.shopId} at ${appointment.startsAt.toISOString()}`
      );
      return;
    }

    console.error(`Failed to create slot opening for appointment ${appointment.id}:`, error);
  }
}

export interface EligibleCustomer {
  id: string;
  phone: string;
  fullName: string;
}

export function getTierSortPriority(
  tier: "top" | "neutral" | "risk" | null
): number {
  if (tier === "top") {
    return 1;
  }

  if (tier === "risk") {
    return 3;
  }

  return 2;
}

export function getEffectiveScore(score: number | null): number {
  return score ?? 50;
}

/**
 * Get eligible customers for a slot opening.
 *
 * Filters:
 * - sms_opt_in = true
 * - phone present
 * - no overlapping booked/pending appointment
 * - no prior offer for this slot
 * - not in Redis cooldown
 * - optionally excludes risk-tier customers per shop policy
 * - optionally excludes customers with high no-show counts per shop policy
 *
 * Ordering is deterministic:
 * - top tier first, then neutral/null tier, then risk tier
 * - within each tier: higher score first (null score defaults to 50)
 * - then higher completed attendance count first
 * - final tie-breaker by customer id ascending
 */
export async function getEligibleCustomers(
  slotOpening: typeof slotOpenings.$inferSelect
): Promise<EligibleCustomer[]> {
  // Calendar OAuth guard: virtual services require an active calendar connection
  if (slotOpening.eventTypeId) {
    const [et] = await db
      .select({ isVirtual: eventTypes.isVirtual, name: eventTypes.name })
      .from(eventTypes)
      .where(eq(eventTypes.id, slotOpening.eventTypeId))
      .limit(1);

    if (et?.isVirtual) {
      const [calConn] = await db
        .select({ id: calendarConnections.id })
        .from(calendarConnections)
        .where(
          and(
            eq(calendarConnections.shopId, slotOpening.shopId),
            isNull(calendarConnections.deletedAt)
          )
        )
        .limit(1);

      if (!calConn) {
        console.warn(
          `[slot-recovery] skip opening ${slotOpening.id} · ${et.name} · virtual · no calendar connection`
        );
        return [];
      }
    }
  }

  const [shopPolicy] = await db
    .select({
      excludeRiskFromOffers: shopPolicies.excludeRiskFromOffers,
      excludeHighNoShowFromOffers: shopPolicies.excludeHighNoShowFromOffers,
    })
    .from(shopPolicies)
    .where(eq(shopPolicies.shopId, slotOpening.shopId))
    .limit(1);

  const excludeRiskFromOffers = shopPolicy?.excludeRiskFromOffers ?? false;
  const excludeHighNoShowFromOffers =
    shopPolicy?.excludeHighNoShowFromOffers ?? false;

  let slotEffectiveBufferMinutes: number | null = null;
  if (slotOpening.eventTypeId) {
    const [et] = await db
      .select({ bufferMinutes: eventTypes.bufferMinutes })
      .from(eventTypes)
      .where(eq(eventTypes.id, slotOpening.eventTypeId))
      .limit(1);
    slotEffectiveBufferMinutes = et?.bufferMinutes ?? null;
  }
  if (slotEffectiveBufferMinutes === null) {
    const settings = await getBookingSettingsForShop(slotOpening.shopId);
    slotEffectiveBufferMinutes = settings?.defaultBufferMinutes ?? 0;
  }
  const slotBufferedEndsAt = new Date(
    slotOpening.endsAt.getTime() + slotEffectiveBufferMinutes * 60_000
  );

  // Check once whether the slot itself is blocked by a calendar event.
  // If it is, there is no point iterating candidates — return early.
  const slotSettings = await getBookingSettingsForShop(slotOpening.shopId);
  if (slotSettings) {
    try {
      const slotDateStr = formatDateInTimeZone(
        slotOpening.startsAt,
        slotSettings.timezone
      );
      const calendarEvents = await fetchCalendarEventsWithCache(
        slotOpening.shopId,
        slotDateStr,
        slotSettings.timezone
      );
      const slotIsBlocked = calendarEvents.some((event) => {
        if (isAllDayEvent(event)) return true;
        const eventStartMs = event.start.dateTime
          ? Date.parse(event.start.dateTime)
          : Number.NaN;
        const eventEndMs = event.end.dateTime
          ? Date.parse(event.end.dateTime)
          : Number.NaN;
        if (!Number.isFinite(eventStartMs) || !Number.isFinite(eventEndMs)) {
          return false;
        }
        return overlapsWithCalendarConflictBuffer({
          slotStartMs: slotOpening.startsAt.getTime(),
          slotEndMs: slotBufferedEndsAt.getTime(),
          eventStartMs,
          eventEndMs,
        });
      });
      if (slotIsBlocked) {
        console.warn(
          "[slot-recovery] slot blocked by calendar event; aborting offer loop",
          { slotOpeningId: slotOpening.id }
        );
        return [];
      }
    } catch (error) {
      // Calendar check is best-effort — do not block the offer loop on calendar errors
      console.warn("[slot-recovery] calendar pre-check failed (non-blocking)", {
        slotOpeningId: slotOpening.id,
        error,
      });
    }
  }

  const candidates = await db
    .select({
      id: customers.id,
      phone: customers.phone,
      fullName: customers.fullName,
      tier: customerScores.tier,
      score: customerScores.score,
      computedAt: customerScores.computedAt,
      noShowCount: customerNoShowStats.noShowCount,
      completedCount: customerNoShowStats.completedCount,
      noShowComputedAt: customerNoShowStats.computedAt,
    })
    .from(customers)
    .innerJoin(customerContactPrefs, eq(customerContactPrefs.customerId, customers.id))
    .leftJoin(
      customerScores,
      and(
        eq(customerScores.customerId, customers.id),
        eq(customerScores.shopId, slotOpening.shopId)
      )
    )
    .leftJoin(
      customerNoShowStats,
      and(
        eq(customerNoShowStats.customerId, customers.id),
        eq(customerNoShowStats.shopId, slotOpening.shopId)
      )
    )
    .leftJoin(
      slotOffers,
      and(eq(slotOffers.customerId, customers.id), eq(slotOffers.slotOpeningId, slotOpening.id))
    )
    .where(
      and(
        eq(customers.shopId, slotOpening.shopId),
        eq(customerContactPrefs.smsOptIn, true),
        isNull(slotOffers.id),
        sql`${customers.phone} <> ''`,
        excludeRiskFromOffers
          ? sql`(${customerScores.tier} is null or ${customerScores.tier} <> 'risk')`
          : sql`true`,
        excludeHighNoShowFromOffers
          ? sql`(${customerNoShowStats.noShowCount} is null or ${customerNoShowStats.noShowCount} < 2)`
          : sql`true`,
        // Vacancy guard: exclude the customer who just swapped out of this slot
        slotOpening.excludeCustomerId
          ? sql`${customers.id} <> ${slotOpening.excludeCustomerId}`
          : sql`true`
      )
    )
    .orderBy(
      sql`case
        when ${customerScores.tier} = 'top' then 1
        when ${customerScores.tier} = 'neutral' or ${customerScores.tier} is null then 2
        when ${customerScores.tier} = 'risk' then 3
        else 2
      end`,
      sql`coalesce(${customerScores.score}, 50) desc`,
      sql`coalesce(${customerNoShowStats.completedCount}, 0) desc`,
      sql`${customerScores.computedAt} desc nulls last`,
      asc(customers.id)
    )
    .limit(50);

  const eligible: EligibleCustomer[] = [];
  const slotStartsAtIso = slotOpening.startsAt.toISOString();

  for (const candidate of candidates) {
    const overlapping = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          eq(appointments.shopId, slotOpening.shopId),
          eq(appointments.customerId, candidate.id),
          inArray(appointments.status, ["booked", "pending"]),
          lt(appointments.startsAt, slotBufferedEndsAt),
          sql`${appointments.endsAt} + (${appointments.effectiveBufferAfterMinutes} * interval '1 minute') > ${slotStartsAtIso}`
        )
      )
      .limit(1);

    if (overlapping.length === 0) {
      const inCooldown = await isInCooldown(candidate.id);
      if (inCooldown) {
        continue;
      }

      eligible.push({
        id: candidate.id,
        phone: candidate.phone,
        fullName: candidate.fullName,
      });
    }
  }

  return eligible;
}

/**
 * Send an offer SMS to a customer for a slot opening.
 *
 * Creates a slot_offer record with status='sent' and a 30-minute expiry.
 */
export async function sendOffer(
  slotOpening: typeof slotOpenings.$inferSelect,
  customer: EligibleCustomer
): Promise<void> {
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  const timeStr = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(slotOpening.startsAt);

  const customerFirstName = customer.fullName.split(" ")[0];

  let serviceName = "";
  let isVirtual = false;
  if (slotOpening.eventTypeId) {
    const [et] = await db
      .select({ name: eventTypes.name, isVirtual: eventTypes.isVirtual })
      .from(eventTypes)
      .where(eq(eventTypes.id, slotOpening.eventTypeId))
      .limit(1);
    serviceName = et?.name ?? "";
    isVirtual = et?.isVirtual ?? false;
  }

  let shopName = "";
  {
    const [shop] = await db
      .select({ name: shops.name })
      .from(shops)
      .where(eq(shops.id, slotOpening.shopId))
      .limit(1);
    shopName = shop?.name ?? "";
  }

  const message = isVirtual
    ? `${customerFirstName}, a ${timeStr} ${serviceName} video call just opened. Reply YES in the next 30 min to claim it. Join link follows.`
    : `${customerFirstName}, a ${timeStr} ${serviceName} at ${shopName} just opened. Reply YES in the next 30 min to claim it.`;

  await sendTwilioSms({
    to: customer.phone,
    body: message,
  });

  await db
    .insert(slotOffers)
    .values({
      slotOpeningId: slotOpening.id,
      customerId: customer.id,
      channel: "sms",
      status: "sent",
      expiresAt,
    })
    .onConflictDoNothing();
}

export interface OpenOffer {
  offer: typeof slotOffers.$inferSelect;
  slotOpening: typeof slotOpenings.$inferSelect;
  customer: {
    id: string;
    phone: string;
    fullName: string;
    email: string;
  };
  shop: {
    id: string;
    name: string;
    slug: string;
    stripeOnboardingStatus: string | null;
  };
}

/**
 * Find the latest still-open offer for an inbound phone number.
 */
export async function findLatestOpenOffer(phone: string): Promise<OpenOffer | null> {
  const [result] = await db
    .select({
      offer: slotOffers,
      slotOpening: slotOpenings,
      customer: {
        id: customers.id,
        phone: customers.phone,
        fullName: customers.fullName,
        email: customers.email,
      },
      shop: {
        id: shops.id,
        name: shops.name,
        slug: shops.slug,
        stripeOnboardingStatus: shops.stripeOnboardingStatus,
      },
    })
    .from(slotOffers)
    .innerJoin(slotOpenings, eq(slotOpenings.id, slotOffers.slotOpeningId))
    .innerJoin(customers, eq(customers.id, slotOffers.customerId))
    .innerJoin(shops, eq(shops.id, slotOpenings.shopId))
    .where(
      and(
        eq(customers.phone, phone),
        eq(slotOffers.status, "sent"),
        eq(slotOpenings.status, "open"),
        gt(slotOffers.expiresAt, new Date())
      )
    )
    .orderBy(desc(slotOffers.sentAt))
    .limit(1);

  return result ?? null;
}

/**
 * Accept an open slot offer and create the replacement booking.
 *
 * V4 adds Redis lock and customer cooldown handling for concurrency safety.
 */
export async function acceptOffer(
  openOffer: OpenOffer
): Promise<{ bookingId: string; paymentUrl: string }> {
  const startedAt = Date.now();
  const { offer, slotOpening, customer, shop } = openOffer;
  const lockKey = `slot_lock:${slotOpening.shopId}:${slotOpening.startsAt.toISOString()}`;
  console.warn("[slot-recovery] accept start", {
    slotOpeningId: slotOpening.id,
    offerId: offer.id,
    customerId: customer.id,
    lockKey,
  });
  const lock = await acquireLock(lockKey, 30);

  if (!lock.acquired) {
    console.warn("[slot-recovery] lock not acquired", {
      slotOpeningId: slotOpening.id,
      offerId: offer.id,
      customerId: customer.id,
      durationMs: Date.now() - startedAt,
    });
    throw new Error("SLOT_TAKEN");
  }

  try {
    let eventTypeDepositCents: number | null = null;
    let eventTypeBufferMinutes: number | null = null;
    let eventTypeIsVirtual = false;
    if (slotOpening.eventTypeId) {
      const [eventType] = await db
        .select({
          depositAmountCents: eventTypes.depositAmountCents,
          bufferMinutes: eventTypes.bufferMinutes,
          isVirtual: eventTypes.isVirtual,
        })
        .from(eventTypes)
        .where(eq(eventTypes.id, slotOpening.eventTypeId))
        .limit(1);
      eventTypeDepositCents = eventType?.depositAmountCents ?? null;
      eventTypeBufferMinutes = eventType?.bufferMinutes ?? null;
      eventTypeIsVirtual = eventType?.isVirtual ?? false;
    }

    const [fresh] = await db
      .select({
        slotStatus: slotOpenings.status,
        offerStatus: slotOffers.status,
      })
      .from(slotOpenings)
      .innerJoin(slotOffers, eq(slotOffers.id, offer.id))
      .where(and(eq(slotOpenings.id, slotOpening.id), eq(slotOffers.slotOpeningId, slotOpening.id)))
      .limit(1);

    if (!fresh || fresh.slotStatus !== "open" || fresh.offerStatus !== "sent") {
      console.warn("[slot-recovery] slot no longer available", {
        slotOpeningId: slotOpening.id,
        offerId: offer.id,
        fresh,
        durationMs: Date.now() - startedAt,
      });
      throw new Error("SLOT_NO_LONGER_AVAILABLE");
    }

    const bookingSettings = await getBookingSettingsForShop(slotOpening.shopId);
    if (bookingSettings) {
      const bufferForValidation =
        eventTypeBufferMinutes ?? bookingSettings.defaultBufferMinutes ?? 0;
      try {
        await validateBookingConflict({
          shopId: slotOpening.shopId,
          startsAt: slotOpening.startsAt,
          endsAt: slotOpening.endsAt,
          timezone: bookingSettings.timezone,
          bufferAfterMinutes: bufferForValidation,
        });
      } catch (error) {
        if (error instanceof CalendarConflictError) {
          throw new Error("SLOT_NO_LONGER_AVAILABLE");
        }
        // Non-conflict errors (no calendar connected, API timeout) must not block booking
        console.warn("[slot-recovery] calendar validation error (non-blocking)", {
          slotOpeningId: slotOpening.id,
          error,
        });
      }
    }

    const durationMinutes = Math.round(
      (slotOpening.endsAt.getTime() - slotOpening.startsAt.getTime()) / 60000
    );

    const bookingBaseUrl = `${appOrigin}/book/${shop.slug}`;
    const booking = await createAppointment({
      shopId: slotOpening.shopId,
      startsAt: slotOpening.startsAt,
      durationMinutes,
      eventTypeId: slotOpening.eventTypeId ?? null,
      eventTypeIsVirtual,
      eventTypeDepositCents,
      eventTypeBufferMinutes,
      customer: {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        smsOptIn: true,
      },
      source: "slot_recovery",
      sourceSlotOpeningId: slotOpening.id,
      bookingBaseUrl,
      paymentsEnabled: shop.stripeOnboardingStatus === "complete",
    });
    console.warn("[slot-recovery] booking created", {
      slotOpeningId: slotOpening.id,
      offerId: offer.id,
      bookingId: booking.appointment.id,
      paymentRequired: booking.paymentRequired,
      paymentStatus: booking.payment?.status ?? null,
      hasClientSecret: Boolean(booking.clientSecret),
      durationMs: Date.now() - startedAt,
    });

    const [updatedSlot] = await db
      .update(slotOpenings)
      .set({
        status: "filled",
        updatedAt: new Date(),
      })
      .where(and(eq(slotOpenings.id, slotOpening.id), eq(slotOpenings.status, "open")))
      .returning({ id: slotOpenings.id });

    if (!updatedSlot) {
      console.warn("[slot-recovery] slot update lost race", {
        slotOpeningId: slotOpening.id,
        offerId: offer.id,
        durationMs: Date.now() - startedAt,
      });
      throw new Error("SLOT_NO_LONGER_AVAILABLE");
    }

    const [updatedOffer] = await db
      .update(slotOffers)
      .set({
        status: "accepted",
        acceptedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(and(eq(slotOffers.id, offer.id), eq(slotOffers.status, "sent")))
      .returning({ id: slotOffers.id });

    if (!updatedOffer) {
      console.warn("[slot-recovery] offer update lost race", {
        slotOpeningId: slotOpening.id,
        offerId: offer.id,
        durationMs: Date.now() - startedAt,
      });
      throw new Error("SLOT_NO_LONGER_AVAILABLE");
    }

    const paymentUrl = `${bookingBaseUrl}?appointment=${booking.appointment.id}`;
    const date = slotOpening.startsAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    const time = slotOpening.startsAt.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    const shopName = shop.name ?? shop.slug;

    let slotIsVirtual = false;
    if (slotOpening.eventTypeId) {
      const [et] = await db
        .select({ isVirtual: eventTypes.isVirtual })
        .from(eventTypes)
        .where(eq(eventTypes.id, slotOpening.eventTypeId))
        .limit(1);
      slotIsVirtual = et?.isVirtual ?? false;
    }

    let smsBody: string;
    if (slotIsVirtual) {
      const meetLink = booking.appointment.meetLink;
      if (booking.paymentRequired) {
        smsBody = `Video call booked: ${date} at ${time}. Deposit: ${paymentUrl} Join link follows after payment. Reply STOP to opt out.`;
      } else if (meetLink) {
        smsBody = `Video call booked: ${date} at ${time}. Join: ${meetLink} Reply STOP to opt out.`;
      } else {
        smsBody = `Video call booked: ${date} at ${time}. Reply STOP to opt out.`;
      }
    } else {
      smsBody = booking.paymentRequired
        ? `Booked with ${shopName}: ${date} at ${time}. Deposit: ${paymentUrl} Reply STOP to opt out.`
        : `Booked with ${shopName}: ${date} at ${time}. Reply STOP to opt out.`;
    }

    try {
      await sendTwilioSms({
        to: customer.phone,
        body: smsBody,
      });
    } catch (error) {
      console.error(
        `Failed to send slot recovery confirmation SMS for appointment ${booking.appointment.id}:`,
        error
      );
    }

    if (!booking.paymentRequired) {
      try {
        await sendBookingConfirmationSMS(booking.appointment.id);
      } catch (error) {
        console.error(
          `Failed to send standard confirmation SMS for slot-recovery appointment ${booking.appointment.id}:`,
          error
        );
      }
    }

    await setCooldown(customer.id, 24 * 60 * 60);
    console.warn("[slot-recovery] accept success", {
      slotOpeningId: slotOpening.id,
      offerId: offer.id,
      bookingId: booking.appointment.id,
      durationMs: Date.now() - startedAt,
    });

    return {
      bookingId: booking.appointment.id,
      paymentUrl,
    };
  } finally {
    if (lock.lockId) {
      try {
        await releaseLock(lockKey, lock.lockId);
      } catch (error) {
        console.error("Failed to release slot recovery lock", { lockKey, error });
      }
    }
  }
}

/**
 * Accept a Sooner Alert offer: create a new appointment for the earlier slot,
 * mark the alert as accepted, then trigger Sooner Swap execution.
 */
export async function acceptSoonerAlert(
  openOffer: OpenOffer
): Promise<{ bookingId: string; paymentUrl: string }> {
  const startedAt = Date.now();
  const { offer, slotOpening, customer, shop } = openOffer;
  const lockKey = `slot_lock:${slotOpening.shopId}:${slotOpening.startsAt.toISOString()}`;

  console.warn("[slot-recovery] sooner alert accept start", {
    slotOpeningId: slotOpening.id,
    offerId: offer.id,
    customerId: customer.id,
  });

  const lock = await acquireLock(lockKey, 30);
  if (!lock.acquired) {
    throw new Error("SLOT_TAKEN");
  }

  try {
    // Re-verify slot and offer status
    const [fresh] = await db
      .select({
        slotStatus: slotOpenings.status,
        offerStatus: slotOffers.status,
      })
      .from(slotOpenings)
      .innerJoin(slotOffers, eq(slotOffers.id, offer.id))
      .where(
        and(
          eq(slotOpenings.id, slotOpening.id),
          eq(slotOffers.slotOpeningId, slotOpening.id)
        )
      )
      .limit(1);

    if (!fresh || fresh.slotStatus !== "open" || fresh.offerStatus !== "sent") {
      throw new Error("SLOT_NO_LONGER_AVAILABLE");
    }

    // Look up event type details
    let eventTypeDepositCents: number | null = null;
    let eventTypeBufferMinutes: number | null = null;
    let eventTypeIsVirtual = false;
    if (slotOpening.eventTypeId) {
      const [eventType] = await db
        .select({
          depositAmountCents: eventTypes.depositAmountCents,
          bufferMinutes: eventTypes.bufferMinutes,
          isVirtual: eventTypes.isVirtual,
        })
        .from(eventTypes)
        .where(eq(eventTypes.id, slotOpening.eventTypeId))
        .limit(1);
      eventTypeDepositCents = eventType?.depositAmountCents ?? null;
      eventTypeBufferMinutes = eventType?.bufferMinutes ?? null;
      eventTypeIsVirtual = eventType?.isVirtual ?? false;
    }

    // Calendar conflict check — same pattern as acceptOffer
    const bookingSettings = await getBookingSettingsForShop(slotOpening.shopId);
    if (bookingSettings) {
      const bufferForValidation =
        eventTypeBufferMinutes ?? bookingSettings.defaultBufferMinutes ?? 0;
      try {
        await validateBookingConflict({
          shopId: slotOpening.shopId,
          startsAt: slotOpening.startsAt,
          endsAt: slotOpening.endsAt,
          timezone: bookingSettings.timezone,
          bufferAfterMinutes: bufferForValidation,
        });
      } catch (error) {
        if (error instanceof CalendarConflictError) {
          throw new Error("SLOT_NO_LONGER_AVAILABLE");
        }
        console.warn("[slot-recovery] sooner alert calendar validation error (non-blocking)", {
          slotOpeningId: slotOpening.id,
          error,
        });
      }
    }

    const durationMinutes = Math.round(
      (slotOpening.endsAt.getTime() - slotOpening.startsAt.getTime()) / 60000
    );

    const bookingBaseUrl = `${appOrigin}/book/${shop.slug}`;
    const booking = await createAppointment({
      shopId: slotOpening.shopId,
      startsAt: slotOpening.startsAt,
      durationMinutes,
      eventTypeId: slotOpening.eventTypeId ?? null,
      eventTypeIsVirtual,
      eventTypeDepositCents,
      eventTypeBufferMinutes,
      customer: {
        fullName: customer.fullName,
        phone: customer.phone,
        email: customer.email,
        smsOptIn: true,
      },
      source: "sooner_swap",
      sourceSlotOpeningId: slotOpening.id,
      bookingBaseUrl,
      paymentsEnabled: shop.stripeOnboardingStatus === "complete",
    });

    // Atomically update slot, offer, and alert status.
    // .returning() guards ensure we detect stale-state races — if either
    // update is a no-op, the whole transaction rolls back.
    const alertRow = await db.transaction(async (tx) => {
      const now = new Date();

      // Mark slot as filled
      const [updatedSlot] = await tx
        .update(slotOpenings)
        .set({ status: "filled", updatedAt: now })
        .where(
          and(eq(slotOpenings.id, slotOpening.id), eq(slotOpenings.status, "open"))
        )
        .returning({ id: slotOpenings.id });

      if (!updatedSlot) {
        throw new Error("SLOT_NO_LONGER_AVAILABLE");
      }

      // Mark offer as accepted
      const [updatedOffer] = await tx
        .update(slotOffers)
        .set({ status: "accepted", acceptedAt: now, updatedAt: now })
        .where(
          and(eq(slotOffers.id, offer.id), eq(slotOffers.status, "sent"))
        )
        .returning({ id: slotOffers.id });

      if (!updatedOffer) {
        throw new Error("SLOT_NO_LONGER_AVAILABLE");
      }

      // Find and mark the sooner alert as accepted
      const [foundAlert] = await tx
        .select({ id: soonerAlerts.id })
        .from(soonerAlerts)
        .where(
          and(
            eq(soonerAlerts.matchedSlotOpeningId, slotOpening.id),
            eq(soonerAlerts.status, "matched")
          )
        )
        .limit(1);

      if (foundAlert) {
        await tx
          .update(soonerAlerts)
          .set({ status: "accepted", acceptedAt: now })
          .where(eq(soonerAlerts.id, foundAlert.id));
      }

      return foundAlert ?? null;
    });

    const paymentUrl = `${bookingBaseUrl}?appointment=${booking.appointment.id}`;

    // Find the original appointment date for the confirmation message
    let originalDate: string | null = null;
    if (alertRow) {
      const [origAppt] = await db
        .select({ startsAt: appointments.startsAt })
        .from(appointments)
        .innerJoin(soonerAlerts, eq(soonerAlerts.appointmentId, appointments.id))
        .where(eq(soonerAlerts.id, alertRow.id))
        .limit(1);
      if (origAppt) {
        originalDate = origAppt.startsAt.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
        });
      }
    }

    const confirmSms = buildSoonerSwapConfirmationSms({
      newDate: slotOpening.startsAt.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
      newTime: slotOpening.startsAt.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      originalDate,
    });

    try {
      await sendTwilioSms({ to: customer.phone, body: confirmSms });
    } catch (smsError) {
      console.error(
        `[slot-recovery] sooner swap confirmation SMS failed:`,
        smsError
      );
    }

    // Trigger Sooner Swap execution (cancel original, refund, etc.)
    if (alertRow) {
      try {
        const { executeSoonerSwap } = await import("@/lib/sooner-swap");
        const [alertForSwap] = await db
          .select({ appointmentId: soonerAlerts.appointmentId })
          .from(soonerAlerts)
          .where(eq(soonerAlerts.id, alertRow.id))
          .limit(1);
        if (alertForSwap) {
          await executeSoonerSwap(
            alertForSwap.appointmentId,
            booking.appointment.id
          );
        }
      } catch (swapError) {
        console.error(
          "[slot-recovery] sooner swap execution failed (non-blocking):",
          swapError
        );
      }
    }

    await setCooldown(customer.id, 24 * 60 * 60);

    console.warn("[slot-recovery] sooner alert accepted", {
      slotOpeningId: slotOpening.id,
      offerId: offer.id,
      bookingId: booking.appointment.id,
      durationMs: Date.now() - startedAt,
    });

    return { bookingId: booking.appointment.id, paymentUrl };
  } finally {
    if (lock.lockId) {
      try {
        await releaseLock(lockKey, lock.lockId);
      } catch (error) {
        console.error("Failed to release sooner alert lock", {
          lockKey,
          error,
        });
      }
    }
  }
}
