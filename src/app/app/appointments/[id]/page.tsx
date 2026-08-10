import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { CustomerHistoryCard } from "@/components/appointments/customer-history-card";
import { PaymentCard } from "@/components/appointments/payment-card";
import { TimelineBlock } from "@/components/timeline-block";
import type { TimelineEntry } from "@/components/timeline-block";
import { db } from "@/lib/db";
import {
  getBookingSettingsForShop,
  getCustomerAppointmentHistory,
} from "@/lib/queries/appointments";
import { appointments, customers, eventTypes, messageLog, payments, soonerAlerts, slotOpenings } from "@/lib/schema";
import { requireShopAuth } from "@/lib/session";

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { shop } = await requireShopAuth();

  const { id } = await params;

  const appointmentRows = await db
    .select({
      id: appointments.id,
      customerId: appointments.customerId,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      paymentStatus: appointments.paymentStatus,
      paymentRequired: appointments.paymentRequired,
      financialOutcome: appointments.financialOutcome,
      resolvedAt: appointments.resolvedAt,
      resolutionReason: appointments.resolutionReason,
      bookingUrl: appointments.bookingUrl,
      source: appointments.source,
      sourceSlotOpeningId: appointments.sourceSlotOpeningId,
      createdAt: appointments.createdAt,
      customerName: customers.fullName,
      customerEmail: customers.email,
      customerPhone: customers.phone,
      amountCents: payments.amountCents,
      currency: payments.currency,
      paymentMetadata: payments.metadata,
      depositSkipped: appointments.depositSkipped,
      eventTypeName: eventTypes.name,
    })
    .from(appointments)
    .innerJoin(customers, eq(appointments.customerId, customers.id))
    .leftJoin(payments, eq(payments.appointmentId, appointments.id))
    .leftJoin(eventTypes, eq(eventTypes.id, appointments.eventTypeId))
    .where(and(eq(appointments.id, id), eq(appointments.shopId, shop.id)))
    .limit(1);

  if (appointmentRows.length === 0 || !appointmentRows[0]) {
    notFound();
  }

  const appointment = appointmentRows[0];

  // Determine if this is a sooner swap appointment and fetch related data
  const isSoonerSwapIn = appointment.source === "sooner_swap";
  const isVacated = appointment.resolutionReason === "sooner_swap_vacated";

  const [settings, messages, customerHistoryRows, swapData] = await Promise.all([
    getBookingSettingsForShop(shop.id),
    db
      .select({
        id: messageLog.id,
        purpose: messageLog.purpose,
        status: messageLog.status,
        providerMessageId: messageLog.providerMessageId,
        bodyHash: messageLog.bodyHash,
        templateKey: messageLog.templateKey,
        templateVersion: messageLog.templateVersion,
        renderedBody: messageLog.renderedBody,
        errorCode: messageLog.errorCode,
        errorMessage: messageLog.errorMessage,
        createdAt: messageLog.createdAt,
        sentAt: messageLog.sentAt,
      })
      .from(messageLog)
      .where(
        and(eq(messageLog.shopId, shop.id), eq(messageLog.appointmentId, id))
      )
      .orderBy(desc(messageLog.createdAt)),
    getCustomerAppointmentHistory(appointment.customerId, shop.id, 6),
    // Fetch sooner swap cross-reference data
    isSoonerSwapIn && appointment.sourceSlotOpeningId
      ? db
          .select({
            originalAppointmentId: soonerAlerts.appointmentId,
            originalStartsAt: appointments.startsAt,
            matchedAt: soonerAlerts.matchedAt,
            acceptedAt: soonerAlerts.acceptedAt,
          })
          .from(soonerAlerts)
          .innerJoin(appointments, eq(appointments.id, soonerAlerts.appointmentId))
          .where(eq(soonerAlerts.matchedSlotOpeningId, appointment.sourceSlotOpeningId))
          .limit(1)
          .then((rows) => rows[0] ?? null)
      : isVacated
        ? db
            .select({
              newAppointmentId: appointments.id,
              newStartsAt: appointments.startsAt,
              matchedAt: soonerAlerts.matchedAt,
            })
            .from(soonerAlerts)
            .innerJoin(
              slotOpenings,
              eq(slotOpenings.id, soonerAlerts.matchedSlotOpeningId)
            )
            .innerJoin(
              appointments,
              eq(appointments.sourceSlotOpeningId, slotOpenings.id)
            )
            .where(eq(soonerAlerts.appointmentId, id))
            .limit(1)
            .then((rows) => rows[0] ?? null)
        : Promise.resolve(null),
  ]);
  const customerHistory = customerHistoryRows
    .filter((row) => row.id !== appointment.id)
    .slice(0, 5);
  const timezone = settings?.timezone ?? "UTC";

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="container mx-auto px-12 py-8 space-y-8">
      <div className="flex flex-col gap-2">
        <Link
          href="/app/appointments"
          className="text-sm text-al-on-surface-variant underline-offset-4 hover:underline"
        >
          Back to appointments
        </Link>
        <h1 className="al-page-title">Appointment</h1>
        <div className="flex items-center gap-3">
          <p className="al-lede">
            {appointment.customerName}
          </p>
          {isSoonerSwapIn && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
              style={{
                background: "var(--al-status-positive-bg)",
                color: "var(--al-status-positive)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: 14 }} aria-hidden="true">bolt</span>
              Sooner Swap
            </span>
          )}
          {isVacated && (
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
              style={{
                background: "var(--al-surface-container)",
                color: "var(--al-on-surface-variant)",
                border: "1px solid var(--al-outline-variant)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Vacated &middot; Swapped
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border p-4 space-y-2">
          <h2 className="text-sm font-medium text-al-on-surface-variant">Details</h2>
          <p className="text-lg font-semibold">
            {formatter.format(new Date(appointment.startsAt))}
          </p>
          <p className="text-sm text-al-on-surface-variant">
            Ends {formatter.format(new Date(appointment.endsAt))} ({timezone})
          </p>
          <p className="text-sm">
            Status:{" "}
            <span className="capitalize">
              {isVacated ? "Cancelled \u00B7 swapped" : appointment.status}
            </span>
          </p>
          {appointment.eventTypeName ? (
            <p className="text-sm">
              Service: <span>{appointment.eventTypeName}</span>
            </p>
          ) : null}
        </div>

        <PaymentCard
          amountCents={appointment.amountCents}
          currency={appointment.currency}
          paymentStatus={appointment.paymentStatus}
          paymentRequired={appointment.paymentRequired}
          financialOutcome={appointment.financialOutcome}
          resolvedAt={appointment.resolvedAt}
          formatter={formatter}
          stripeOnboardingStatus={shop.stripeOnboardingStatus}
          isConnectPayment={Boolean(appointment.paymentMetadata?.connectedAccountId)}
          depositSkipped={appointment.depositSkipped ?? null}
          soonerSwapVacated={isVacated}
        />
      </div>

      <div className="rounded-lg border p-4 space-y-2">
        <h2 className="text-sm font-medium text-al-on-surface-variant">Customer</h2>
        <p className="text-base font-medium">{appointment.customerName}</p>
        <p className="text-sm text-al-on-surface-variant">
          {appointment.customerEmail ?? appointment.customerPhone}
        </p>
      </div>

      <CustomerHistoryCard
        customerName={appointment.customerName}
        history={customerHistory}
        timezone={timezone}
      />

      {/* Timeline block — Sooner Swap events */}
      {(isSoonerSwapIn || isVacated) && swapData && (() => {
        const entries: TimelineEntry[] = [];
        const fmtTs = (d: Date | null) =>
          d ? formatter.format(d) : "";

        if (isSoonerSwapIn && "originalAppointmentId" in swapData) {
          const originalDate = formatter.format(new Date(swapData.originalStartsAt));
          entries.push({
            text: `Customer swapped from ${originalDate} booking`,
            timestamp: fmtTs(swapData.acceptedAt ? new Date(swapData.acceptedAt) : null),
            link: {
              href: `/app/appointments/${swapData.originalAppointmentId}`,
              label: "View vacated appointment",
            },
            dotStyle: "filled",
          });
          entries.push({
            text: "Earlier slot offered by SMS",
            timestamp: fmtTs(swapData.matchedAt ? new Date(swapData.matchedAt) : null),
            dotStyle: "filled",
          });
          entries.push({
            text: "Deposit carried over \u2014 no new charge",
            timestamp: fmtTs(swapData.acceptedAt ? new Date(swapData.acceptedAt) : null),
            dotStyle: "unfilled",
          });
        }

        if (isVacated && "newAppointmentId" in swapData) {
          const newDate = formatter.format(new Date(swapData.newStartsAt));
          entries.push({
            text: `Customer swapped to earlier ${newDate} slot (Sooner Swap)`,
            timestamp: fmtTs(swapData.matchedAt ? new Date(swapData.matchedAt) : null),
            link: {
              href: `/app/appointments/${swapData.newAppointmentId}`,
              label: "View new appointment",
            },
            dotStyle: "filled",
          });
          entries.push({
            text: "Slot reopened to the waitlist",
            timestamp: fmtTs(swapData.matchedAt ? new Date(swapData.matchedAt) : null),
            dotStyle: "unfilled",
          });
        }

        if (entries.length === 0) return null;

        return (
          <div className="rounded-lg border p-4 space-y-3">
            <h2 className="text-sm font-medium text-al-on-surface-variant" style={{ textTransform: "uppercase", letterSpacing: "0.2em", fontSize: 10, fontWeight: 800 }}>
              Timeline
            </h2>
            <TimelineBlock entries={entries} />
          </div>
        );
      })()}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Messages</h2>
        {messages.length === 0 ? (
          <p className="text-sm text-al-on-surface-variant">
            No messages logged for this appointment.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-2 font-medium">Purpose</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">Sent</th>
                  <th className="px-4 py-2 font-medium">Provider ID</th>
                  <th className="px-4 py-2 font-medium">Template</th>
                  <th className="px-4 py-2 font-medium">Body hash</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr key={message.id} className="border-t align-top">
                    <td className="px-4 py-3">
                      <div className="font-medium capitalize">
                        {message.purpose.split("_").join(" ")}
                      </div>
                      <div className="text-xs text-al-on-surface-variant">
                        {formatter.format(new Date(message.createdAt))}
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize">{message.status}</td>
                    <td className="px-4 py-3 text-al-on-surface-variant">
                      {message.sentAt
                        ? formatter.format(new Date(message.sentAt))
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-al-on-surface-variant">
                      {message.providerMessageId ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-al-on-surface-variant">
                      {message.templateKey} v{message.templateVersion}
                    </td>
                    <td className="px-4 py-3 text-al-on-surface-variant">
                      {message.bodyHash}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {messages.length > 0 ? (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold">Rendered Bodies</h2>
          <div className="space-y-3">
            {messages.map((message) => (
              <div key={`${message.id}-body`} className="rounded-lg border p-4">
                <div className="text-xs text-al-on-surface-variant">
                  {message.templateKey} v{message.templateVersion} •{" "}
                  {message.status}
                </div>
                <p className="text-sm">{message.renderedBody}</p>
                {message.errorMessage ? (
                  <p className="mt-2 text-xs text-destructive">
                    {message.errorCode ? `${message.errorCode}: ` : ""}
                    {message.errorMessage}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
