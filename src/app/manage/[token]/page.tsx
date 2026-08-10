import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { ManageBookingView } from "@/components/manage/manage-booking-view";
import { db } from "@/lib/db";
import { validateToken } from "@/lib/manage-tokens";
import {
  getCustomerTier,
  getSoonerAlertForAppointment,
} from "@/lib/queries/sooner-alerts";
import {
  appointments,
  bookingSettings,
  customerContactPrefs,
  customers,
  eventTypes,
  payments,
  policyVersions,
  shops,
  soonerAlerts,
} from "@/lib/schema";

export default async function ManagePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const appointmentId = await validateToken(token);

  if (!appointmentId) {
    notFound();
  }

  const [row] = await db
    .select({
      appointmentId: appointments.id,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      paymentStatus: appointments.paymentStatus,
      paymentRequired: appointments.paymentRequired,
      financialOutcome: appointments.financialOutcome,
      source: appointments.source,
      sourceSlotOpeningId: appointments.sourceSlotOpeningId,
      customerId: customers.id,
      customerName: customers.fullName,
      customerEmail: customers.email,
      customerPhone: customers.phone,
      customerEmailOptIn: customerContactPrefs.emailOptIn,
      shopId: shops.id,
      shopName: shops.name,
      timezone: bookingSettings.timezone,
      shopSlug: shops.slug,
      policyId: policyVersions.id,
      cancelCutoffMinutes: policyVersions.cancelCutoffMinutes,
      refundBeforeCutoff: policyVersions.refundBeforeCutoff,
      policyCurrency: policyVersions.currency,
      paymentId: payments.id,
      paymentStatusRaw: payments.status,
      paymentAmountCents: payments.amountCents,
      paymentCurrency: payments.currency,
      paymentRefundedAmountCents: payments.refundedAmountCents,
      paymentStripeRefundId: payments.stripeRefundId,
      eventTypeName: eventTypes.name,
      isVirtual: eventTypes.isVirtual,
      meetLink: appointments.meetLink,
    })
    .from(appointments)
    .innerJoin(customers, eq(customers.id, appointments.customerId))
    .innerJoin(shops, eq(shops.id, appointments.shopId))
    .leftJoin(
      customerContactPrefs,
      eq(customerContactPrefs.customerId, customers.id)
    )
    .leftJoin(bookingSettings, eq(bookingSettings.shopId, shops.id))
    .leftJoin(policyVersions, eq(policyVersions.id, appointments.policyVersionId))
    .leftJoin(payments, eq(payments.appointmentId, appointments.id))
    .leftJoin(eventTypes, eq(eventTypes.id, appointments.eventTypeId))
    .where(eq(appointments.id, appointmentId))
    .limit(1);

  if (
    !row ||
    !row.shopId ||
    !row.policyId ||
    row.cancelCutoffMinutes == null
  ) {
    notFound();
  }

  const durationMinutes = Math.max(
    0,
    Math.round((row.endsAt.getTime() - row.startsAt.getTime()) / 60000)
  );

  const timezone = row.timezone ?? "UTC";

  // Sooner Alert: fetch tier + alert state in parallel
  const [tier, soonerAlert, swapOriginRow] = await Promise.all([
    getCustomerTier(row.customerId, row.shopId),
    getSoonerAlertForAppointment(row.appointmentId),
    // For swap-landed state (4B): find original appointment date via slot opening
    row.source === "sooner_swap" && row.sourceSlotOpeningId
      ? db
          .select({ originalStartsAt: appointments.startsAt })
          .from(soonerAlerts)
          .innerJoin(appointments, eq(appointments.id, soonerAlerts.appointmentId))
          .where(eq(soonerAlerts.matchedSlotOpeningId, row.sourceSlotOpeningId))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : Promise.resolve(null),
  ]);

  return (
    <ManageBookingView
      appointment={{
        id: row.appointmentId,
        startsAt: row.startsAt,
        endsAt: row.endsAt,
        durationMinutes,
        status: row.status,
        paymentStatus: row.paymentStatus,
        paymentRequired: row.paymentRequired,
        financialOutcome: row.financialOutcome,
        eventTypeName: row.eventTypeName ?? null,
        isVirtual: row.isVirtual ?? false,
        meetLink: row.meetLink ?? null,
        source: row.source ?? null,
      }}
      customer={{
        fullName: row.customerName,
        email: row.customerEmail,
        phone: row.customerPhone,
        emailOptIn: row.customerEmailOptIn ?? true,
      }}
      shop={{
        id: row.shopId,
        name: row.shopName,
        slug: row.shopSlug,
        timezone,
      }}
      policy={{
        id: row.policyId,
        cancelCutoffMinutes: row.cancelCutoffMinutes,
        refundBeforeCutoff: row.refundBeforeCutoff ?? true,
        currency: row.policyCurrency ?? row.paymentCurrency ?? "USD",
      }}
      payment={
        row.paymentId
          ? {
              id: row.paymentId,
              status: row.paymentStatusRaw ?? "processing",
              amountCents: row.paymentAmountCents ?? 0,
              currency: row.paymentCurrency ?? row.policyCurrency ?? "USD",
              refundedAmountCents: row.paymentRefundedAmountCents ?? 0,
              stripeRefundId: row.paymentStripeRefundId,
            }
          : null
      }
      token={token}
      tier={tier}
      soonerAlert={
        soonerAlert
          ? {
              status: soonerAlert.status,
              matchedAt: soonerAlert.matchedAt?.toISOString() ?? null,
            }
          : null
      }
      swapOriginDate={swapOriginRow?.originalStartsAt.toISOString() ?? null}
    />
  );
}
