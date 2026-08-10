"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatInTimeZone } from "date-fns-tz";
import {
  AlertCircle,
  Calendar,
  CheckCircle,
  Clock,
  CreditCard,
  MapPin,
  Tag,
  User,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { calculateCancellationEligibility } from "@/lib/cancellation";
import type { CancellationResponse } from "@/types/cancellation";

interface ManageBookingViewProps {
  appointment: {
    id: string;
    startsAt: Date;
    endsAt: Date;
    durationMinutes: number;
    status: string;
    paymentStatus: string;
    paymentRequired: boolean;
    financialOutcome: string;
    eventTypeName?: string | null;
    isVirtual: boolean;
    meetLink: string | null;
    source: string | null;
  };
  customer: {
    fullName: string;
    email: string;
    phone: string;
    emailOptIn: boolean;
  };
  shop: {
    id: string;
    name: string;
    timezone: string;
    slug: string;
  };
  policy: {
    id: string;
    cancelCutoffMinutes: number;
    refundBeforeCutoff: boolean;
    currency: string;
  };
  payment: {
    id: string;
    status: string;
    amountCents: number;
    currency: string;
    refundedAmountCents: number;
    stripeRefundId: string | null;
  } | null;
  token: string;
  tier: "top" | "neutral" | "risk" | null;
  soonerAlert: {
    status: string;
    matchedAt: string | null;
  } | null;
  swapOriginDate: string | null;
}

const formatCurrency = (amountCents: number, currency: string) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);

const formatStatus = (value: string) => value.replace(/_/g, " ");

const formatCutoffWindow = (minutes: number) => {
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }
  return `${minutes} minutes`;
};

export function ManageBookingView({
  appointment,
  customer,
  shop,
  policy,
  payment,
  token,
  tier,
  soonerAlert,
  swapOriginDate,
}: ManageBookingViewProps) {
  const [isCancelling, setIsCancelling] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [emailOptIn, setEmailOptIn] = useState(customer.emailOptIn);
  const [isUpdatingPreferences, setIsUpdatingPreferences] = useState(false);
  const [preferencesMessage, setPreferencesMessage] = useState<string | null>(
    null
  );

  // Sooner Alert state
  const [alertActive, setAlertActive] = useState(
    soonerAlert?.status === "active" || soonerAlert?.status === "matched"
  );
  const [alertSaving, setAlertSaving] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);
  const [swapBannerDismissed, setSwapBannerDismissed] = useState(false);

  const eligibility = calculateCancellationEligibility(
    appointment.startsAt,
    policy.cancelCutoffMinutes,
    shop.timezone,
    payment?.status ?? null,
    appointment.status,
    policy.refundBeforeCutoff
  );
  const canCancel = appointment.status === "booked" || appointment.status === "pending";
  const isPendingPayment = appointment.status === "pending";

  const appointmentTimeFormatted = formatInTimeZone(
    appointment.startsAt,
    shop.timezone,
    "EEEE, MMMM d, yyyy 'at' h:mm a zzz"
  );

  const endTimeFormatted = formatInTimeZone(
    appointment.endsAt,
    shop.timezone,
    "h:mm a zzz"
  );

  // --- Virtual / Join-call state ---
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!appointment.isVirtual) return;
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, [appointment.isVirtual]);

  const isPast =
    now >= appointment.endsAt ||
    appointment.status === "cancelled" ||
    appointment.status === "ended";
  const isLinkPending = appointment.isVirtual && appointment.meetLink === null && !isPast;
  const joinWindowOpensAt = new Date(appointment.startsAt.getTime() - 10 * 60_000);
  const isJoinOpen = !isPast && !isLinkPending && now >= joinWindowOpensAt && now < appointment.endsAt;
  const isEarly = !isPast && !isLinkPending && now < joinWindowOpensAt;

  const joinOpenTimeFormatted = formatInTimeZone(
    joinWindowOpensAt,
    shop.timezone,
    "h:mm a"
  );

  const minutesUntilStart = Math.max(
    0,
    Math.ceil((appointment.startsAt.getTime() - now.getTime()) / 60_000)
  );

  // Sooner Alert: determine section visibility and state
  const isActiveBooking = appointment.status === "booked";
  const showSoonerAlertSection =
    tier === "top" && isActiveBooking && !isPast;
  const isMatched = soonerAlert?.status === "matched";
  const isSwapLanded =
    appointment.source === "sooner_swap" && swapOriginDate && !swapBannerDismissed;

  const handleSoonerAlertToggle = async () => {
    const nextActive = !alertActive;
    setAlertActive(nextActive);
    setAlertSaving(true);
    setAlertError(null);

    try {
      const response = await fetch(`/api/manage/${token}/sooner-alert`, {
        method: nextActive ? "POST" : "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to save");
      }
    } catch {
      setAlertActive(!nextActive);
      setAlertError("Couldn\u2019t save that just now. Try again.");
    } finally {
      setAlertSaving(false);
    }
  };

  const handleEmailPreferenceChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const nextValue = event.target.checked;

    setEmailOptIn(nextValue);
    setIsUpdatingPreferences(true);
    setPreferencesMessage(null);

    try {
      const response = await fetch(`/api/manage/${token}/update-preferences`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ emailOptIn: nextValue }),
      });

      const data = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to update preferences");
      }

      setPreferencesMessage(
        data.message ??
          (nextValue
            ? "You'll receive email reminders for future appointments."
            : "Email reminders have been turned off.")
      );
    } catch (error) {
      setEmailOptIn(!nextValue);
      setPreferencesMessage(
        error instanceof Error
          ? error.message
          : "Failed to update preferences. Please try again."
      );
    } finally {
      setIsUpdatingPreferences(false);
    }
  };

  const handleCancelConfirm = async () => {
    setIsCancelling(true);
    setCancelError(null);

    try {
      const response = await fetch(`/api/manage/${token}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = (await response.json()) as CancellationResponse;

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to cancel appointment");
      }

      window.location.reload();
    } catch (error) {
      setCancelError(
        error instanceof Error
          ? error.message
          : "Failed to cancel appointment. Please try again."
      );
      setIsCancelling(false);
    } finally {
      setShowConfirmDialog(false);
    }
  };

  const StatusBadge = () => {
    const baseStyle = {
      display: "inline-flex" as const,
      alignItems: "center" as const,
      gap: "0.375rem",
      padding: "0.25rem 0.625rem",
      borderRadius: "var(--radius-full)",
      fontSize: "0.6875rem",
      fontWeight: 600,
      letterSpacing: "0.04em",
      textTransform: "uppercase" as const,
    };

    if (appointment.status === "cancelled") {
      return (
        <span style={{
          ...baseStyle,
          background: "var(--al-status-negative-bg)",
          border: "1px solid var(--al-status-negative-border)",
          color: "var(--al-status-negative)",
        }}>
          <XCircle className="h-3 w-3" aria-hidden="true" />
          Cancelled
        </span>
      );
    }
    if (appointment.status === "ended") {
      return (
        <span style={{
          ...baseStyle,
          background: "rgba(0, 30, 64, 0.08)",
          border: "1px solid var(--al-hairline-rest)",
          color: "var(--al-primary)",
        }}>
          <CheckCircle className="h-3 w-3" aria-hidden="true" />
          Completed
        </span>
      );
    }
    if (appointment.status === "pending") {
      return (
        <span style={{
          ...baseStyle,
          background: "var(--al-status-caution-bg)",
          border: "1px solid var(--al-status-caution-border)",
          color: "var(--al-status-caution)",
        }}>
          <Clock className="h-3 w-3" aria-hidden="true" />
          Pending payment
        </span>
      );
    }
    return (
      <span style={{
        ...baseStyle,
        background: "var(--al-status-positive-bg)",
        border: "1px solid var(--al-status-positive-border)",
        color: "var(--al-status-positive)",
      }}>
        <CheckCircle className="h-3 w-3" aria-hidden="true" />
        Confirmed
      </span>
    );
  };

  const refundMessage = () => {
    if (!policy.refundBeforeCutoff) {
      return "This shop does not offer refunds for cancellations.";
    }

    if (!payment) {
      return "No payment has been collected for this appointment.";
    }

    if (payment.status !== "succeeded") {
      return "Your payment has not completed, so refunds are not available yet.";
    }

    if (!eligibility.isBeforeCutoff) {
      return "The cancellation deadline has passed. Your deposit will be retained per the cancellation policy.";
    }

    return `If you cancel now, you'll receive a full refund of ${formatCurrency(
      payment.amountCents,
      payment.currency
    )} to your original payment method.`;
  };

  return (
    <div className="container mx-auto max-w-2xl px-4 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold">Manage your booking</h1>
        <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
          View appointment details and cancellation eligibility.
        </p>
        <Link
          href={`/book/${shop.slug}`}
          className="inline-flex items-center"
          style={{
            background: "transparent",
            border: "1px solid var(--al-hairline-rest)",
            color: "var(--al-primary)",
            borderRadius: "var(--radius-lg)",
            padding: "0.5rem 1rem",
            fontSize: "0.875rem",
            fontWeight: 500,
            textDecoration: "none",
          }}
        >
          Book again
        </Link>
      </div>

      <div className="rounded-2xl p-6" style={{
        background: "var(--al-surface-container-lowest)",
        border: "1px solid var(--al-outline-variant)",
      }}>
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-xl font-semibold">Appointment details</h2>
            <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
              Ends at {endTimeFormatted}
            </p>
          </div>
          <StatusBadge />
        </div>

        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Calendar className="h-5 w-5 mt-0.5" style={{ color: "var(--al-on-surface-variant)" }} aria-hidden="true" />
            <div>
              <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>Date &amp; time</p>
              <p className="font-medium" style={{ color: "var(--al-on-surface)" }}>{appointmentTimeFormatted}</p>
              <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                Duration: {appointment.durationMinutes} minutes
              </p>
            </div>
          </div>

          {appointment.eventTypeName ? (
            <div className="flex items-start gap-3">
              <Tag className="mt-0.5 h-5 w-5" style={{ color: "var(--al-on-surface-variant)" }} aria-hidden="true" />
              <div>
                <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>Service</p>
                <p className="font-medium" style={{ color: "var(--al-on-surface)" }}>{appointment.eventTypeName}</p>
              </div>
            </div>
          ) : null}

          {appointment.isVirtual ? (
            <div className="flex items-start gap-3">
              <span
                className="material-symbols-outlined mt-0.5"
                style={{ fontSize: 20, color: "var(--al-on-surface-variant)" }}
                aria-hidden="true"
              >
                videocam
              </span>
              <div>
                <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>Location</p>
                <p className="font-medium" style={{ color: "var(--al-on-surface)" }}>
                  Video call &middot; Google Meet
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 mt-0.5" style={{ color: "var(--al-on-surface-variant)" }} aria-hidden="true" />
              <div>
                <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>Location</p>
                <p className="font-medium" style={{ color: "var(--al-on-surface)" }}>{shop.name}</p>
              </div>
            </div>
          )}

          <div className="flex items-start gap-3">
            <User className="h-5 w-5 mt-0.5" style={{ color: "var(--al-on-surface-variant)" }} aria-hidden="true" />
            <div>
              <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>Customer</p>
              <p className="font-medium" style={{ color: "var(--al-on-surface)" }}>{customer.fullName}</p>
              <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>{customer.email}</p>
              <p className="text-sm" style={{ fontFamily: "var(--al-font-mono)", color: "var(--al-on-surface-variant)" }}>{customer.phone}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CreditCard className="h-5 w-5 mt-0.5" style={{ color: "var(--al-on-surface-variant)" }} aria-hidden="true" />
            <div>
              <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>Payment</p>
              {payment ? (
                <>
                  <p className="font-medium" style={{ fontFamily: "var(--al-font-mono)", color: "var(--al-primary)" }}>
                    {formatCurrency(payment.amountCents, payment.currency)}
                  </p>
                  <p className="text-sm capitalize" style={{ color: "var(--al-on-surface-variant)" }}>
                    {appointment.source === "sooner_swap"
                      ? "Carried over"
                      : `Status: ${formatStatus(payment.status)}`}
                  </p>
                </>
              ) : (
                <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                  {appointment.paymentRequired
                    ? "Payment pending"
                    : "No payment required"}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Sooner Alert section — hairline-separated, inside the card */}
        {showSoonerAlertSection && (
          <>
            <div style={{ borderTop: "1px solid var(--al-ghost-border)", margin: "1rem 0 0" }} />
            <div className="pt-4">
              {isMatched ? (
                // State 1C: Matched — SMS sent, waiting for reply
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-semibold" style={{ color: "var(--al-on-surface)" }}>
                        Get seen sooner
                      </h3>
                      <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                        Check your texts
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 20, color: "var(--al-status-positive)" }}
                        aria-hidden="true"
                      >
                        sms
                      </span>
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold"
                        style={{
                          background: "var(--al-status-positive-bg)",
                          color: "var(--al-status-positive)",
                        }}
                      >
                        Sent
                      </span>
                    </div>
                  </div>
                  <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                    We&rsquo;ve found an earlier slot for you. Reply to the text to take it &mdash; this booking stays as it is until you do.
                  </p>
                </div>
              ) : (
                // States 1A/1B: Toggle ON/OFF
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 id="sooner-alert-label" className="text-base font-semibold" style={{ color: "var(--al-on-surface)" }}>
                        Get seen sooner
                      </h3>
                      <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                        Text me if something opens up
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alertActive}
                      aria-labelledby="sooner-alert-label"
                      disabled={alertSaving}
                      onClick={handleSoonerAlertToggle}
                      className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                      style={{
                        background: alertActive ? "var(--al-primary)" : "var(--al-surface-container-high)",
                        opacity: alertSaving ? 0.6 : 1,
                        "--tw-ring-color": "var(--al-focus-ring)",
                      } as React.CSSProperties}
                    >
                      <span
                        className="pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-150"
                        style={{
                          transform: alertActive ? "translateX(1.25rem)" : "translateX(0)",
                        }}
                      />
                    </button>
                  </div>

                  {/* State 2A: Saving */}
                  {alertSaving && (
                    <p className="text-sm flex items-center gap-2" style={{ color: "var(--al-on-surface-variant)" }}>
                      <span
                        className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                        aria-hidden="true"
                      />
                      {"Saving\u2026"}
                    </p>
                  )}

                  {/* State 2B: Error */}
                  {alertError && (
                    <div className="flex items-center gap-2 text-sm" style={{ color: "var(--al-error)" }}>
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 16 }}
                        aria-hidden="true"
                      >
                        error
                      </span>
                      {alertError}
                    </div>
                  )}

                  {/* State 1A: OFF — copy */}
                  {!alertActive && !alertSaving && !alertError && (
                    <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                      If an earlier {appointment.eventTypeName ?? "appointment"} slot opens, we&rsquo;ll text you first.
                    </p>
                  )}

                  {/* State 1B: ON — copy + status indicator */}
                  {alertActive && !alertSaving && (
                    <>
                      <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                        We&rsquo;ll text you if a {appointment.eventTypeName ?? "appointment"} slot opens before{" "}
                        {formatInTimeZone(appointment.startsAt, shop.timezone, "MMMM d")}.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ background: "var(--al-status-positive)" }}
                          aria-hidden="true"
                        />
                        <span
                          className="text-xs font-bold tracking-widest"
                          style={{ color: "var(--al-status-positive)", textTransform: "uppercase" }}
                        >
                          Watching for earlier slots
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* State 4B: Swap landed — dismissible green note */}
        {isSwapLanded && (
          <>
            <div style={{ borderTop: "1px solid var(--al-ghost-border)", margin: "1rem 0 0" }} />
            <div
              className="mt-4 flex items-center justify-between rounded-lg px-4 py-3"
              style={{
                background: "var(--al-status-positive-bg)",
                border: "1px solid var(--al-status-positive-border)",
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 18, color: "var(--al-status-positive)" }}
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <p className="text-sm font-medium" style={{ color: "var(--al-status-positive)" }}>
                  Moved from{" "}
                  {formatInTimeZone(new Date(swapOriginDate!), shop.timezone, "EEEE, MMMM d")}
                  {" "}&mdash; you&rsquo;re all set for the earlier slot.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSwapBannerDismissed(true)}
                className="shrink-0 rounded p-1"
                style={{ color: "var(--al-on-surface-variant)" }}
                aria-label="Dismiss"
              >
                <span className="material-symbols-outlined" style={{ fontSize: 18 }} aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </>
        )}
      </div>

      <div className="rounded-2xl p-6 space-y-4" style={{
        background: "var(--al-surface-container-lowest)",
        border: "1px solid var(--al-outline-variant)",
      }}>
        <div>
          <h2 className="text-xl font-semibold">Email preferences</h2>
          <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
            Control whether this booking can receive reminder emails.
          </p>
        </div>

        <label
          htmlFor="emailOptIn"
          className="flex items-start gap-3 cursor-pointer rounded-xl p-4"
          style={{
            background: "var(--al-surface-container-low)",
            border: "1px solid var(--al-outline-variant)",
          }}
        >
          <input
            id="emailOptIn"
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-input"
            checked={emailOptIn}
            onChange={handleEmailPreferenceChange}
            disabled={isUpdatingPreferences}
          />
          <div className="space-y-1">
            <p className="font-medium">Send me email reminders</p>
            <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
              Get an email reminder about 24 hours before your appointment.
            </p>
          </div>
        </label>

        {preferencesMessage ? (
          <p
            className="text-sm"
            style={{
              color: preferencesMessage.toLowerCase().includes("failed")
                ? "var(--al-status-negative)"
                : "var(--al-status-positive)",
            }}
            role="status"
          >
            {preferencesMessage}
          </p>
        ) : null}
      </div>

      {canCancel && (
        <div className="rounded-2xl p-6 space-y-4" style={{
          background: "var(--al-surface-container-lowest)",
          border: "1px solid var(--al-outline-variant)",
        }}>
          <h2 className="text-xl font-semibold">
            {isPendingPayment ? "Cancellation" : "Cancellation policy"}
          </h2>

          {isPendingPayment ? (
            <div
              className="flex items-start gap-3 rounded-lg p-4"
              style={{
                background: "var(--al-status-positive-bg)",
                border: "1px solid var(--al-status-positive-border)",
              }}
            >
              <CheckCircle className="h-5 w-5 mt-0.5" style={{ color: "var(--al-status-positive)" }} aria-hidden="true" />
              <div className="flex-1">
                <p className="font-semibold mb-1">No payment has been taken</p>
                <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                  You can cancel this booking now. No refund is needed because the payment is still pending.
                </p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 mt-0.5" style={{ color: "var(--al-on-surface-variant)" }} aria-hidden="true" />
                <div>
                  <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                    Cancellation deadline
                  </p>
                  <p className="font-medium" style={{ color: "var(--al-on-surface)" }}>{eligibility.cutoffTimeFormatted}</p>
                  <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                    ({formatCutoffWindow(policy.cancelCutoffMinutes)} before
                    appointment)
                  </p>
                </div>
              </div>

              <div style={{ borderTop: "1px solid var(--al-ghost-border)", margin: "0.25rem 0" }} />

              <div
                className="flex items-start gap-3 rounded-lg p-4"
                style={
                  eligibility.isEligibleForRefund
                    ? {
                        background: "var(--al-status-positive-bg)",
                        border: "1px solid var(--al-status-positive-border)",
                      }
                    : {
                        background: "var(--al-status-caution-bg)",
                        border: "1px solid var(--al-status-caution-border)",
                      }
                }
              >
                {eligibility.isEligibleForRefund ? (
                  <CheckCircle className="h-5 w-5 mt-0.5" style={{ color: "var(--al-status-positive)" }} aria-hidden="true" />
                ) : (
                  <AlertCircle className="h-5 w-5 mt-0.5" style={{ color: "var(--al-status-caution)" }} aria-hidden="true" />
                )}
                <div className="flex-1">
                  <p className="font-semibold mb-1">
                    {eligibility.isEligibleForRefund
                      ? "Full refund available"
                      : "No refund available"}
                  </p>
                  <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>{refundMessage()}</p>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {appointment.status === "cancelled" && (
        <div className="rounded-2xl p-6" style={{
          background: "var(--al-surface-container-lowest)",
          border: "1px solid var(--al-outline-variant)",
        }}>
          <div className="flex items-start gap-3">
            {appointment.financialOutcome === "refunded" ? (
              <>
                <CheckCircle className="h-6 w-6 mt-0.5" style={{ color: "var(--al-status-positive)" }} aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-lg mb-1">Refund Processed</h3>
                  <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                    Your appointment has been cancelled and a full refund of{" "}
                    {payment
                      ? formatCurrency(
                          payment.refundedAmountCents || payment.amountCents,
                          payment.currency
                        )
                      : "$0.00"}{" "}
                    has been issued to your original payment method.
                  </p>
                  <p className="text-sm mt-2" style={{ color: "var(--al-on-surface-variant)" }}>
                    Refunds typically appear within 5-10 business days.
                  </p>
                </div>
              </>
            ) : (
              <>
                <AlertCircle className="h-6 w-6 mt-0.5" style={{ color: "var(--al-status-caution)" }} aria-hidden="true" />
                <div>
                  <h3 className="font-semibold text-lg mb-1">
                    Appointment Cancelled
                  </h3>
                  <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
                    Your appointment has been cancelled. The deposit has been
                    retained per the cancellation policy (cancelled after
                    deadline).
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {appointment.isVirtual && appointment.status !== "cancelled" && (
        <div className="flex flex-col gap-3" aria-live="polite">
          {isPast ? (
            <>
              <Button
                size="lg"
                className="w-full"
                disabled
                style={{
                  opacity: 0.5,
                }}
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 18 }}
                  aria-hidden="true"
                >
                  videocam
                </span>
                Join call
              </Button>
              <p className="text-xs text-center" style={{ color: "var(--al-on-surface-variant)" }}>
                This appointment has ended.
              </p>
            </>
          ) : isLinkPending ? (
            <>
              <Button
                size="lg"
                className="w-full"
                disabled
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 18 }}
                  aria-hidden="true"
                >
                  schedule
                </span>
                Link on its way
              </Button>
              <p className="text-xs text-center" style={{ color: "var(--al-on-surface-variant)" }}>
                We&rsquo;ll email it as soon as it&rsquo;s ready.
              </p>
            </>
          ) : isEarly ? (
            <>
              <Button
                size="lg"
                className="w-full"
                disabled
              >
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 18 }}
                  aria-hidden="true"
                >
                  videocam
                </span>
                Join call
              </Button>
              <p className="text-xs text-center" style={{ color: "var(--al-on-surface-variant)" }}>
                Opens at {joinOpenTimeFormatted}.
              </p>
            </>
          ) : isJoinOpen ? (
            <>
              <Button
                size="lg"
                className="w-full"
                asChild
              >
                <a
                  href={appointment.meetLink!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span
                    className="material-symbols-outlined"
                    style={{ fontSize: 18 }}
                    aria-hidden="true"
                  >
                    videocam
                  </span>
                  Join call
                </a>
              </Button>
              <p className="text-xs text-center" style={{ color: "var(--al-on-surface-variant)" }}>
                {minutesUntilStart > 0
                  ? `Starts in ${minutesUntilStart} ${minutesUntilStart === 1 ? "minute" : "minutes"}.`
                  : "Your call is in progress."}
              </p>
            </>
          ) : null}
        </div>
      )}

      {canCancel && (
        <div className="flex flex-col gap-4">
          {cancelError ? (
            <p className="text-sm" style={{ color: "var(--al-status-negative)" }} role="alert">{cancelError}</p>
          ) : null}

          <Button
            variant="destructive"
            size="lg"
            className="w-full"
            onClick={() => setShowConfirmDialog(true)}
            disabled={isCancelling}
          >
            Cancel appointment
          </Button>

          <p className="text-xs text-center" style={{ color: "var(--al-on-surface-variant)" }}>
            By clicking &ldquo;Cancel appointment&rdquo;, you understand that{" "}
            {isPendingPayment
              ? "no payment has been taken"
              : eligibility.isEligibleForRefund
                ? "you will receive a full refund"
                : "your deposit will be retained per the cancellation policy"}
            .
          </p>
        </div>
      )}

      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel appointment?</DialogTitle>
            <DialogDescription>
              {isPendingPayment
                ? "No payment has been taken yet. This will cancel your booking and cannot be undone."
                : eligibility.isEligibleForRefund
                  ? `You will receive a full refund of ${payment ? formatCurrency(payment.amountCents, payment.currency) : ""} to your original payment method.`
                  : "Your deposit will be retained per the cancellation policy. This action cannot be undone."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              disabled={isCancelling}
            >
              Keep appointment
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelConfirm}
              disabled={isCancelling}
            >
              {isCancelling ? "Processing\u2026" : "Cancel appointment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
