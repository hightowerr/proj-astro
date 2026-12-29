"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "next/navigation";
import {
  Elements,
  PaymentElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import {
  type PaymentOutcome,
  PaymentOutcomeMessage,
  checkPaymentStateOnce,
  waitForBooking,
} from "@/components/booking/payment-confirmation";
import { BookingPrivacyNotice } from "@/components/legal/booking-privacy-notice";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CancellationResponse } from "@/types/cancellation";

type Slot = { startsAt: string; endsAt: string };

type AvailabilityResponse = {
  date: string;
  timezone: string;
  slotMinutes: number;
  durationMinutes: number;
  slots: Slot[];
};
type AvailabilityErrorResponse = {
  error?: string;
};
type BookingErrorResponse = {
  error?: string;
};

type BookingFormProps = {
  shopSlug: string;
  shopName: string;
  timezone: string;
  slotMinutes: number;
  defaultDate: string;
  paymentsEnabled?: boolean;
  forcePaymentSimulator?: boolean;
  selectedEventTypeId?: string | null;
  selectedEventTypeName?: string | null;
  selectedDurationMinutes?: number | null;
};

type BookingResponse = {
  appointment: {
    id: string;
    startsAt: string;
    endsAt: string;
    status: string;
    paymentStatus: string;
    paymentRequired: boolean;
    bookingUrl?: string | null;
  };
  amountCents: number;
  currency: string;
  paymentRequired: boolean;
  clientSecret: string | null;
  stripeAccountId?: string | null;
  usePaymentSimulator?: boolean;
  bookingUrl?: string | null;
  manageToken?: string | null;
};

type BookingErrorState = {
  message: string;
  // Guidance rendered beneath the message. Set only where the guidance fits the
  // message, so no error inherits advice written for another one (GH #84).
  hint?: string;
};

const SLOT_REQUIRED: BookingErrorState = {
  message: "Please select a time slot before confirming.",
};

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "";
// One Stripe instance per account: a direct charge is confirmed on its connected account.
const stripePromises = new Map<string, ReturnType<typeof loadStripe>>();
const getStripePromise = (stripeAccountId: string | null) => {
  if (!stripeKey) {
    return null;
  }

  const cacheKey = stripeAccountId ?? "";
  const existing = stripePromises.get(cacheKey);
  if (existing) {
    return existing;
  }

  const promise = stripeAccountId
    ? loadStripe(stripeKey, { stripeAccount: stripeAccountId })
    : loadStripe(stripeKey);
  stripePromises.set(cacheKey, promise);
  return promise;
};
const shouldLogDiagnostics =
  process.env.NEXT_PUBLIC_PLAYWRIGHT_STRIPE_BYPASS === "true" ||
  process.env.NEXT_PUBLIC_PLAYWRIGHT === "true";

const logBookingDiagnostic = (
  event: string,
  payload: Record<string, unknown> = {}
) => {
  if (!shouldLogDiagnostics) {
    return;
  }

  console.warn(`[booking-form] ${event}`, payload);

  if (typeof window !== "undefined") {
    void fetch("/api/diagnostic", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, payload }),
    }).catch(() => {});
  }
};

const formatCurrency = (amountCents: number, currency: string) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amountCents / 100);
};

// Stripe Elements appearance — Atelier Light theme.
// CSS variables cannot be used here (Stripe runs in a sandboxed iframe).
// Values are the AL token hex equivalents: al-primary=#001e40, al-surface=#f9f9f7,
// al-surface-container-lowest=#ffffff, al-on-surface=#1a1c1b, al-on-surface-variant=#43474f,
// al-error=#ba1a1a, al-outline-variant=rgba(195,198,209,…).
const stripeElementsAppearance = {
  theme: "stripe" as const,
  variables: {
    colorPrimary: "#001e40",
    colorBackground: "#ffffff",
    colorText: "#1a1c1b",
    colorTextSecondary: "#43474f",
    colorDanger: "#ba1a1a",
    borderRadius: "0.75rem",
  },
  rules: {
    ".Input": {
      backgroundColor: "#ffffff",
      border: "1px solid rgba(195,198,209,0.50)",
      color: "#1a1c1b",
      boxShadow: "none",
    },
    ".Input:focus": {
      border: "1px solid #001e40",
      boxShadow: "0 0 0 3px rgba(0,30,64,0.12)",
    },
    ".Label": {
      color: "#43474f",
      fontSize: "0.75rem",
      fontWeight: "600",
    },
    ".Tab": {
      backgroundColor: "#f4f4f2",
      border: "1px solid rgba(195,198,209,0.30)",
      color: "#43474f",
    },
    ".Tab--selected": {
      backgroundColor: "#ffffff",
      border: "1px solid #001e40",
      color: "#001e40",
    },
    ".Block": {
      backgroundColor: "#f9f9f7",
      border: "1px solid rgba(195,198,209,0.20)",
    },
  },
};

function PaymentStep({
  amountCents,
  currency,
  timezone,
  slotLabel,
  usePaymentSimulator,
  bookingUrl,
  returnUrl,
  bookingId,
  onSuccess,
  onBack,
  onCancel,
  isCancelling,
  cancelError,
  serviceName,
  serviceDurationMinutes,
}: {
  amountCents: number;
  currency: string;
  timezone: string;
  slotLabel: string;
  usePaymentSimulator: boolean;
  bookingUrl?: string | null;
  returnUrl?: string | null;
  bookingId?: string | null;
  onSuccess: (outcome: PaymentOutcome) => void;
  onBack: () => void;
  onCancel?: (() => Promise<void>) | undefined;
  isCancelling?: boolean;
  cancelError?: string | null;
  serviceName?: string | null;
  serviceDurationMinutes?: number | null;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [isPaying, setIsPaying] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [mockCardNumber, setMockCardNumber] = useState("");
  const [mockExpiry, setMockExpiry] = useState("");
  const [mockCvc, setMockCvc] = useState("");

  useEffect(() => {
    logBookingDiagnostic("payment-step-mounted", {
      amountCents,
      currency,
      hasBookingUrl: Boolean(bookingUrl),
      hasReturnUrl: Boolean(returnUrl),
      usePaymentSimulator,
    });
  }, [amountCents, bookingUrl, currency, returnUrl, usePaymentSimulator]);

  const handlePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPaymentError(null);
    logBookingDiagnostic("payment-submit", {
      usePaymentSimulator,
      hasStripe: Boolean(stripe),
      hasElements: Boolean(elements),
      hasMockCardNumber: mockCardNumber.replace(/\s+/g, "").length >= 12,
    });

    if (usePaymentSimulator) {
      const normalizedCard = mockCardNumber.replace(/\s+/g, "");
      if (normalizedCard.length < 12) {
        logBookingDiagnostic("payment-submit-blocked", {
          reason: "mock-card-incomplete",
        });
        setPaymentError("Payment form is still loading.");
        return;
      }

      setIsPaying(true);
      await new Promise((resolve) => setTimeout(resolve, 150));

      if (normalizedCard === "4000000000000002") {
        logBookingDiagnostic("payment-submit-result", {
          mode: "mock",
          outcome: "failed",
        });
        setPaymentError("Payment failed.");
        setIsPaying(false);
        return;
      }

      logBookingDiagnostic("payment-submit-result", {
        mode: "mock",
        outcome: "succeeded",
      });
      // The simulator never touches Stripe; there is nothing for ShowUp to check.
      onSuccess("confirmed");
      setIsPaying(false);
      return;
    }

    if (!stripe || !elements) {
      logBookingDiagnostic("payment-submit-blocked", {
        reason: "stripe-not-ready",
      });
      setPaymentError("Payment form is still loading.");
      return;
    }

    try {
      setIsPaying(true);
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: returnUrl ?? window.location.href,
        },
        redirect: "if_required",
      });

      if (error) {
        logBookingDiagnostic("payment-submit-result", {
          mode: "stripe",
          outcome: "error",
          message: error.message ?? "Payment failed.",
        });
        setPaymentError(error.message ?? "Payment failed.");
        return;
      }

      if (
        paymentIntent &&
        (paymentIntent.status === "succeeded" ||
          paymentIntent.status === "processing")
      ) {
        logBookingDiagnostic("payment-submit-result", {
          mode: "stripe",
          outcome: paymentIntent.status,
        });
        // UC-8 BR-13 (#241): Stripe accepted the payment, but ShowUp has not recorded it
        // yet. Ask ShowUp (which checks Stripe itself) before saying "paid".
        onSuccess(bookingId ? await waitForBooking(bookingId) : "received");
        return;
      }

      logBookingDiagnostic("payment-submit-result", {
        mode: "stripe",
        outcome: paymentIntent?.status ?? "unknown",
      });
      setPaymentError("Payment requires additional confirmation.");
    } finally {
      setIsPaying(false);
    }
  };

  return (
        <div className="space-y-6">
      <div className="p-4 space-y-1" style={{ borderRadius: "var(--radius-xl)", border: "1px solid var(--al-outline-variant)", background: "var(--al-surface-container-lowest)" }}>
        <p className="text-sm font-medium">Payment due</p>
        <p className="text-2xl font-semibold">
          {formatCurrency(amountCents, currency)}
        </p>
        {serviceName ? (
          <p className="text-sm font-medium">{serviceName}</p>
        ) : null}
        {serviceDurationMinutes ? (
          <p className="text-xs" style={{ color: "var(--al-on-surface-variant)" }}>
            {serviceDurationMinutes} minutes
          </p>
        ) : null}
        <p className="text-xs" style={{ color: "var(--al-on-surface-variant)" }}>
          Booking time: {slotLabel} ({timezone})
        </p>
      </div>

      <form onSubmit={handlePayment} className="space-y-4">
        {usePaymentSimulator ? (
          <div className="space-y-3 rounded-md border border-dashed p-3" style={{ borderColor: "var(--al-outline-variant)", background: "var(--al-surface-container-low)" }}>
            <p className="text-xs" style={{ color: "var(--al-on-surface-variant)" }}>Playwright payment simulator</p>
            <div className="space-y-2">
              <Label htmlFor="playwright-card-number">Card number</Label>
              <Input
                id="playwright-card-number"
                name="playwrightCardNumber"
                value={mockCardNumber}
                onChange={(event) => setMockCardNumber(event.target.value)}
                autoComplete="cc-number"
                placeholder="4242 4242 4242 4242"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="playwright-card-expiry">Expiry</Label>
                <Input
                  id="playwright-card-expiry"
                  name="playwrightCardExpiry"
                  value={mockExpiry}
                  onChange={(event) => setMockExpiry(event.target.value)}
                  autoComplete="cc-exp"
                  placeholder="12 / 34"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="playwright-card-cvc">CVC</Label>
                <Input
                  id="playwright-card-cvc"
                  name="playwrightCardCvc"
                  value={mockCvc}
                  onChange={(event) => setMockCvc(event.target.value)}
                  autoComplete="cc-csc"
                  placeholder="123"
                />
              </div>
            </div>
          </div>
        ) : (
          <PaymentElement options={{ layout: "tabs" }} />
        )}
        {paymentError ? (
          <p className="text-sm" style={{ color: "var(--al-status-negative)" }}>{paymentError}</p>
        ) : null}
        {bookingUrl ? (
          <p className="text-xs" style={{ color: "var(--al-on-surface-variant)" }}>
            Need to finish later? Use your booking link:{" "}
            <a href={bookingUrl} className="underline">
              Resume payment
            </a>
            .
          </p>
        ) : null}
        <button
          type="submit"
          disabled={
            (usePaymentSimulator
              ? mockCardNumber.replace(/\s+/g, "").length < 12
              : !stripe || !elements) ||
            isPaying ||
            Boolean(isCancelling)
          }
          style={{
            width: "100%",
            background: isPaying ? "var(--al-primary)" : "var(--al-primary)",
            color: "var(--al-on-primary)",
            borderRadius: "var(--radius-lg)",
            padding: "0.625rem 1.25rem",
            fontSize: "0.875rem",
            fontWeight: 600,
            border: "none",
            cursor: isPaying ? "not-allowed" : "pointer",
            opacity: isPaying ? 0.7 : 1,
          }}
        >
          {isPaying
            ? "Processing…"
            : paymentError
              ? "Pay again"
              : "Pay now"}
        </button>

        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={onBack} disabled={isPaying || Boolean(isCancelling)} style={{ background: "transparent", border: "1px solid var(--al-hairline-rest)", color: "var(--al-primary)", borderRadius: "var(--radius-lg)", padding: "0.5rem 1rem", fontSize: "0.875rem", cursor: "pointer" }}>Back to details</button>
          {onCancel ? (
            <button type="button" onClick={() => { void onCancel(); }} disabled={isPaying || Boolean(isCancelling)} style={{ background: "var(--al-status-negative-bg)", border: "1px solid var(--al-status-negative-border)", color: "var(--al-status-negative)", borderRadius: "var(--radius-lg)", padding: "0.5rem 1rem", fontSize: "0.875rem", cursor: "pointer" }}>
              {isCancelling ? "Cancelling…" : "Cancel booking"}
            </button>
          ) : null}
        </div>
        {cancelError ? <p className="text-sm" style={{ color: "var(--al-status-negative)" }}>{cancelError}</p> : null}
      </form>
    </div>
  );
}

export function BookingForm({
  shopSlug,
  shopName,
  timezone,
  slotMinutes,
  defaultDate,
  paymentsEnabled = false,
  forcePaymentSimulator = false,
  selectedEventTypeId = null,
  selectedEventTypeName = null,
  selectedDurationMinutes = null,
}: BookingFormProps) {
  const searchParams = useSearchParams();
  const resumeAppointmentId = searchParams.get("appointment");
  const effectiveDurationMinutes = selectedDurationMinutes ?? slotMinutes;
  const [date, setDate] = useState(defaultDate);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  // Mirrors selectedSlot so effects can report what they cleared without
  // adding it to their dependency lists (GH #84 diagnostics).
  const selectedSlotRef = useRef<string | null>(null);
  useEffect(() => {
    selectedSlotRef.current = selectedSlot;
  }, [selectedSlot]);
  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<BookingErrorState | null>(null);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [availabilityError, setAvailabilityError] = useState<string | null>(
    null
  );
  // What the Customer is told after booking (UC-8 BR-13, #241): null until done.
  const [success, setSuccess] = useState<PaymentOutcome | null>(null);
  // The booking a real Stripe payment belongs to, for the return check.
  const [paymentBookingId, setPaymentBookingId] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [stripeAccountId, setStripeAccountId] = useState<string | null>(null);
  const [usePaymentSimulator, setUsePaymentSimulator] = useState(false);
  const [bookingUrl, setBookingUrl] = useState<string | null>(null);
  const [manageToken, setManageToken] = useState<string | null>(null);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeFailed, setResumeFailed] = useState(false);
  const [paymentAmountCents, setPaymentAmountCents] = useState(0);
  const [paymentCurrency, setPaymentCurrency] = useState("GBP");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [smsOptIn, setSmsOptIn] = useState(false);
  const [emailOptIn, setEmailOptIn] = useState(true);
  const [isCancellingBooking, setIsCancellingBooking] = useState(false);
  const [cancelBookingError, setCancelBookingError] = useState<string | null>(null);
  const [cancelBookingMessage, setCancelBookingMessage] = useState<string | null>(null);
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);

  const timeFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour: "numeric",
        minute: "2-digit",
      }),
    [timezone]
  );

  const [availabilityDurationMinutes, setAvailabilityDurationMinutes] =
    useState(effectiveDurationMinutes);

  useEffect(() => {
    setAvailabilityDurationMinutes(effectiveDurationMinutes);
  }, [effectiveDurationMinutes]);

  // Clearing the selection and forgetting the confirmation attempt are one act.
  // Split them and a latched submitAttempted renders the slot-required message on
  // a form the customer has not confirmed (UC-6 BR-7, GH #84 VERIFY).
  // useCallback with no dependencies keeps this stable for the availability effect.
  const clearSlotSelection = useCallback(() => {
    setSelectedSlot(null);
    setSubmitAttempted(false);
  }, []);

  const shouldResume =
    Boolean(resumeAppointmentId) && !resumeFailed && !success && !clientSecret;

  // The slot-required message is derived, never stored, so it cannot outlive the
  // condition it describes. A stored error wins, so a conflict that clears the
  // selection shows the conflict rather than the slot-required message (GH #84).
  const bannerError =
    error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null);

  logBookingDiagnostic("render", {
    shouldResume,
    resumeLoading,
    resumeAppointmentId,
    clientSecret: Boolean(clientSecret),
    success,
    paymentsEnabled,
    forcePaymentSimulator,
  });

  useEffect(() => {
    if (resumeAppointmentId) {
      setResumeFailed(false);
    }
  }, [resumeAppointmentId]);

  useEffect(() => {
    if (shouldResume) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    const loadAvailability = async () => {
      setLoading(true);
      setAvailabilityError(null);
      logBookingDiagnostic("slot-cleared", {
        reason: "availability-reload",
        date,
        previousSlot: selectedSlotRef.current,
        effectiveDurationMinutes,
        refreshToken,
        selectedEventTypeId,
      });
      clearSlotSelection();
      setSlots([]);

      try {
        const params = new URLSearchParams({
          shop: shopSlug,
          date,
        });
        if (selectedEventTypeId) {
          params.set("service", selectedEventTypeId);
        }
        const res = await fetch(`/api/availability?${params.toString()}`, {
          method: "GET",
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as
            | AvailabilityErrorResponse
            | null;
          setAvailabilityError(data?.error ?? "Failed to load availability");
          return;
        }

        const data = (await res.json()) as AvailabilityResponse;
        if (!active) return;
        setAvailabilityDurationMinutes(
          data.durationMinutes ?? effectiveDurationMinutes
        );
        setSlots(data.slots ?? []);
        logBookingDiagnostic("availability-loaded", {
          shopSlug,
          date,
          slotCount: data.slots?.length ?? 0,
          durationMinutes: data.durationMinutes ?? effectiveDurationMinutes,
        });
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          logBookingDiagnostic("availability-failed", {
            shopSlug,
            date,
          });
          setAvailabilityError("Failed to load availability");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAvailability();

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    clearSlotSelection,
    date,
    effectiveDurationMinutes,
    refreshToken,
    selectedEventTypeId,
    shouldResume,
    shopSlug,
  ]);

  useEffect(() => {
    if (!shouldResume || !resumeAppointmentId) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    const resumePayment = async () => {
      setResumeLoading(true);
      setError(null);
      setAvailabilityError(null);
      setCancelBookingError(null);
      setCancelBookingMessage(null);
      setManageToken(null);

      try {
        logBookingDiagnostic("resume-start", {
          appointmentId: resumeAppointmentId,
        });
        const res = await fetch(`/api/bookings/${resumeAppointmentId}`, {
          method: "GET",
          signal: controller.signal,
        });

        if (!res.ok) {
          setResumeFailed(true);
          const data = (await res.json().catch(() => null)) as
            | { error?: string }
            | null;
          setError({ message: data?.error ?? "Failed to resume booking" });
          logBookingDiagnostic("resume-failed-response", {
            appointmentId: resumeAppointmentId,
            status: res.status,
            error: data?.error ?? "Failed to resume booking",
          });
          return;
        }

        const data = (await res.json()) as BookingResponse;
        if (!active) return;

        logBookingDiagnostic("slot-selected", {
          reason: "resume",
          slot: data.appointment.startsAt,
          appointmentId: resumeAppointmentId,
        });
        setSelectedSlot(data.appointment.startsAt);
        setBookingUrl(data.bookingUrl ?? data.appointment.bookingUrl ?? null);
        setManageToken(data.manageToken ?? null);
        logBookingDiagnostic("resume-success", {
          appointmentId: resumeAppointmentId,
          paymentRequired: data.paymentRequired,
          paymentStatus: data.appointment.paymentStatus,
          hasClientSecret: Boolean(data.clientSecret),
          hasManageToken: Boolean(data.manageToken),
        });

        if (!data.paymentRequired || data.appointment.paymentStatus === "paid") {
          setSuccess("confirmed");
          return;
        }

        // #241: a redirect return (3-D Secure) can land before the webhook. Ask ShowUp
        // once before offering the payment form to someone who may already have paid.
        const current = await checkPaymentStateOnce(resumeAppointmentId);
        if (!active) return;
        if (current === "booked") {
          setSuccess("confirmed");
          return;
        }
        if (current === "processing") {
          setSuccess("processing");
          return;
        }
        setPaymentBookingId(resumeAppointmentId);

        if (!data.clientSecret) {
          logBookingDiagnostic("resume-blocked", {
            appointmentId: resumeAppointmentId,
            reason: "missing-client-secret",
          });
          setError({ message: "Payment cannot be resumed. Please contact the business." });
          return;
        }

        setPaymentAmountCents(data.amountCents);
        setPaymentCurrency(data.currency);
        setUsePaymentSimulator(Boolean(data.usePaymentSimulator));
        setShowPaymentDetails(false);
        setStripeAccountId(data.stripeAccountId ?? null);
        setClientSecret(data.clientSecret);
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          logBookingDiagnostic("resume-failed-exception", {
            appointmentId: resumeAppointmentId,
            message: err instanceof Error ? err.message : "Unknown error",
          });
          setResumeFailed(true);
          setError({ message: "Failed to resume booking" });
        }
      } finally {
        if (active) {
          setResumeLoading(false);
        }
      }
    };

    resumePayment();

    return () => {
      active = false;
      controller.abort();
    };
  }, [resumeAppointmentId, shouldResume]);

  const clearResumeQueryParam = () => {
    if (typeof window === "undefined") return;
    const currentUrl = new URL(window.location.href);
    if (!currentUrl.searchParams.has("appointment")) return;
    currentUrl.searchParams.delete("appointment");
    window.history.replaceState(
      null,
      "",
      `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
    );
  };

  const handleBookAgain = () => {
    setSuccess(null);
    setError(null);
    setAvailabilityError(null);
    setCancelBookingError(null);
    setCancelBookingMessage(null);
    setClientSecret(null);
    setUsePaymentSimulator(false);
    setBookingUrl(null);
    setManageToken(null);
    setResumeFailed(true);
    setResumeLoading(false);
    setIsCancellingBooking(false);
    setShowPaymentDetails(false);
    logBookingDiagnostic("slot-cleared", {
      reason: "book-again",
      previousSlot: selectedSlot,
    });
    clearSlotSelection();
    setRefreshToken((value) => value + 1);
    clearResumeQueryParam();
  };

  const handleCancelBooking = async () => {
    if (!manageToken) {
      setCancelBookingError("Manage link missing. Please refresh the page and try again.");
      return;
    }

    setIsCancellingBooking(true);
    setCancelBookingError(null);

    try {
      const response = await fetch(`/api/manage/${manageToken}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = (await response.json().catch(() => null)) as
        | CancellationResponse
        | null;

      if (!response.ok || !data?.success) {
        throw new Error(data?.error ?? "Failed to cancel booking.");
      }

      setCancelBookingMessage(data.message);
      setClientSecret(null);
      setShowPaymentDetails(false);
      setManageToken(null);
      setBookingUrl(null);
      logBookingDiagnostic("slot-cleared", {
        reason: "cancel-booking",
        previousSlot: selectedSlot,
      });
      clearSlotSelection();
      setResumeFailed(true);
      setError(null);
      setAvailabilityError(null);
      setRefreshToken((value) => value + 1);
      clearResumeQueryParam();
    } catch (cancelError) {
      setCancelBookingError(
        cancelError instanceof Error ? cancelError.message : "Failed to cancel booking."
      );
    } finally {
      setIsCancellingBooking(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCancelBookingMessage(null);
    setCancelBookingError(null);

    if (!selectedSlot) {
      logBookingDiagnostic("submit-without-slot", {
        shopSlug,
        date,
        slotCount: slots.length,
        loading,
      });
      setSubmitAttempted(true);
      return;
    }

    try {
      setIsSubmitting(true);
      logBookingDiagnostic("submit-start", {
        shopSlug,
        selectedSlot,
        paymentsEnabled,
      });
      const endpoint = paymentsEnabled
        ? "/api/bookings/create"
        : "/api/appointments";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shop: shopSlug,
          startsAt: selectedSlot,
          eventTypeId: selectedEventTypeId ?? undefined,
          customer: {
            fullName,
            phone,
            email,
            smsOptIn,
            emailOptIn,
          },
        }),
      });

      if (res.status === 409) {
        const data = (await res.json().catch(() => null)) as
          | BookingErrorResponse
          | null;
        logBookingDiagnostic("submit-conflict", {
          shopSlug,
          selectedSlot,
          error: data?.error ?? "That slot was just taken. Please pick another.",
        });
        setError({
          message: data?.error ?? "That slot was just taken. Please pick another.",
          hint: "Please select a different time slot and try again.",
        });
        logBookingDiagnostic("slot-cleared", {
          reason: "submit-conflict",
          previousSlot: selectedSlot,
        });
        clearSlotSelection();
        setRefreshToken((value) => value + 1);
        return;
      }

      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as
          | BookingErrorResponse
          | null;
        logBookingDiagnostic("submit-failed-response", {
          shopSlug,
          selectedSlot,
          status: res.status,
          error: data?.error ?? "Failed to create booking",
        });
        setError({ message: data?.error ?? "Failed to create booking" });
        return;
      }

      const data = (await res.json()) as BookingResponse;
      const resolvedBookingUrl =
        data.bookingUrl ?? data.appointment.bookingUrl ?? null;

      if (paymentsEnabled && data.paymentRequired) {
        setBookingUrl(resolvedBookingUrl);
      } else {
        setBookingUrl(null);
      }
      setManageToken(data.manageToken ?? null);
      setPaymentBookingId(data.appointment.id);
      logBookingDiagnostic("submit-success", {
        shopSlug,
        appointmentId: data.appointment.id,
        paymentRequired: data.paymentRequired,
        paymentStatus: data.appointment.paymentStatus,
        hasClientSecret: Boolean(data.clientSecret),
        hasManageToken: Boolean(data.manageToken),
      });

      if (
        paymentsEnabled &&
        data.paymentRequired &&
        resolvedBookingUrl &&
        typeof window !== "undefined"
      ) {
        try {
          const url = new URL(resolvedBookingUrl);
          if (url.origin === window.location.origin) {
            window.history.replaceState(
              null,
              "",
              `${url.pathname}${url.search}${url.hash}`
            );
          }
        } catch {
          // Ignore invalid URLs
        }
      }

      if (paymentsEnabled && data.paymentRequired) {
        if (!data.clientSecret) {
          logBookingDiagnostic("submit-blocked", {
            shopSlug,
            appointmentId: data.appointment.id,
            reason: "missing-client-secret",
          });
          setError({ message: "Payment could not be initialized." });
          return;
        }
        setPaymentAmountCents(data.amountCents);
        setPaymentCurrency(data.currency);
        setUsePaymentSimulator(Boolean(data.usePaymentSimulator));
        setStripeAccountId(data.stripeAccountId ?? null);
        setClientSecret(data.clientSecret);
        setShowPaymentDetails(false);
        return;
      }

      setSuccess("confirmed");
    } catch (submitError) {
      logBookingDiagnostic("submit-failed-exception", {
        shopSlug,
        selectedSlot,
        message: submitError instanceof Error ? submitError.message : "Unknown error",
      });
      setError({ message: "Failed to create booking" });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (success) {
    const depositCollected = paymentAmountCents > 0;
    const formattedDeposit = depositCollected
      ? new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: paymentCurrency,
        }).format(paymentAmountCents / 100)
      : null;

    return (
      <div className="space-y-5 rounded-2xl border border-al-outline-variant bg-al-surface-container-lowest p-6 shadow-sm">
        <div className="space-y-2">
          <PaymentOutcomeMessage outcome={success} formattedDeposit={depositCollected ? formattedDeposit : null} />
          {selectedSlot ? (
            <p className="text-sm font-medium text-al-on-surface">
              {timeFormatter.format(new Date(selectedSlot))} ({timezone})
            </p>
          ) : null}
          {selectedEventTypeName ? (
            <p className="text-sm font-medium text-al-on-surface">
              {selectedEventTypeName} - {effectiveDurationMinutes} min
            </p>
          ) : null}
        </div>

        {manageToken ? (
          <div className="space-y-4 rounded-xl border border-al-outline-variant bg-al-surface-container-low p-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-al-on-surface">Manage your booking</h3>
              <p className="text-pretty text-sm text-al-on-surface-variant">
                Use this link to view details or cancel your appointment.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={`/manage/${manageToken}`}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "var(--al-primary)",
                  color: "var(--al-on-primary)",
                  borderRadius: "var(--radius-lg)",
                  padding: "0.5rem 1rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  textDecoration: "none",
                }}
              >
                Manage booking
              </a>
              <button type="button" onClick={handleBookAgain} style={{ flex: 1, background: "transparent", border: "1px solid var(--al-outline-variant)", color: "var(--al-primary)", borderRadius: "var(--radius-lg)", padding: "0.5rem 1rem", fontSize: "0.875rem", cursor: "pointer" }}>Book again</button>
            </div>
            <p className="text-xs text-al-on-surface-variant">
              Save this link if you may need to change or cancel later.
            </p>
          </div>
        ) : (
          <button type="button" onClick={handleBookAgain} style={{ background: "transparent", border: "1px solid var(--al-outline-variant)", color: "var(--al-primary)", borderRadius: "var(--radius-lg)", padding: "0.5rem 1rem", fontSize: "0.875rem", cursor: "pointer" }}>Book again</button>
        )}
      </div>
    );
  }

  if (shouldResume && resumeLoading) {
    return (
      <div className="p-6 space-y-2" style={{ borderRadius: "var(--radius-xl)", border: "1px solid var(--al-outline-variant)", background: "var(--al-surface-container-lowest)" }}>
        <h2 className="text-xl font-semibold">Loading your booking</h2>
        <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
          Fetching payment details…
        </p>
      </div>
    );
  }

  if (paymentsEnabled && clientSecret) {
    const slotLabel = selectedSlot
      ? timeFormatter.format(new Date(selectedSlot))
      : "Selected slot";
    const shouldUsePaymentSimulator = forcePaymentSimulator || usePaymentSimulator;
    const resolvedStripePromise = shouldUsePaymentSimulator ? null : getStripePromise(stripeAccountId);

    if (!shouldUsePaymentSimulator && !resolvedStripePromise) {
      return (
        <div className="p-6 space-y-2" style={{ borderRadius: "var(--radius-xl)", border: "1px solid var(--al-outline-variant)", background: "var(--al-surface-container-lowest)" }}>
          <h2 className="text-xl font-semibold">Payment unavailable</h2>
          <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
            Payment setup is missing. Please try again later.
          </p>
        </div>
      );
    }

    if (showPaymentDetails) {
      return (
        <div className="p-4 space-y-3" style={{ borderRadius: "var(--radius-xl)", border: "1px solid var(--al-outline-variant)", background: "var(--al-surface-container-lowest)" }}>
          <p className="text-sm font-medium">Booking details</p>
          <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
            {slotLabel} ({timezone})
          </p>
          <div className="grid gap-1 text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
            {fullName ? <p>Name: {fullName}</p> : null}
            {phone ? <p>Phone: {phone}</p> : null}
            {email ? <p>Email: {email}</p> : null}
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => setShowPaymentDetails(false)}
              disabled={isCancellingBooking}
              style={{
                background: "var(--al-primary)",
                color: "var(--al-on-primary)",
                borderRadius: "var(--radius-lg)",
                padding: "0.5rem 1rem",
                fontSize: "0.875rem",
                fontWeight: 600,
                border: "none",
                cursor: "pointer",
              }}
            >
              Return to payment
            </button>
            {manageToken ? (
              <button type="button" onClick={() => { void handleCancelBooking(); }} disabled={isCancellingBooking} style={{ background: "var(--al-status-negative-bg)", border: "1px solid var(--al-status-negative-border)", color: "var(--al-status-negative)", borderRadius: "var(--radius-lg)", padding: "0.5rem 1rem", fontSize: "0.875rem", cursor: "pointer" }}>
                {isCancellingBooking ? "Cancelling…" : "Cancel booking"}
              </button>
            ) : null}
          </div>
          {cancelBookingError ? (
            <p className="text-sm" style={{ color: "var(--al-status-negative)" }}>{cancelBookingError}</p>
          ) : null}
        </div>
      );
    }

    if (shouldUsePaymentSimulator) {
      return (
        <Elements stripe={null}>
          <PaymentStep
          amountCents={paymentAmountCents}
          currency={paymentCurrency}
          timezone={timezone}
          slotLabel={slotLabel}
          usePaymentSimulator
          bookingUrl={bookingUrl}
          returnUrl={bookingUrl}
          bookingId={paymentBookingId}
          onSuccess={setSuccess}
          onBack={() => {
            setShowPaymentDetails(true);
          }}
          isCancelling={isCancellingBooking}
          cancelError={cancelBookingError}
          serviceName={selectedEventTypeName}
          serviceDurationMinutes={effectiveDurationMinutes}
          {...(manageToken ? { onCancel: handleCancelBooking } : {})}
        />
        </Elements>
      );
    }

    return (
      <Elements stripe={resolvedStripePromise} options={{ clientSecret, appearance: stripeElementsAppearance }}>
        <PaymentStep
          amountCents={paymentAmountCents}
          currency={paymentCurrency}
          timezone={timezone}
          slotLabel={slotLabel}
          usePaymentSimulator={false}
          bookingUrl={bookingUrl}
          returnUrl={bookingUrl}
          bookingId={paymentBookingId}
          onSuccess={setSuccess}
          onBack={() => {
            setShowPaymentDetails(true);
          }}
          isCancelling={isCancellingBooking}
          cancelError={cancelBookingError}
          serviceName={selectedEventTypeName}
          serviceDurationMinutes={effectiveDurationMinutes}
          {...(manageToken ? { onCancel: handleCancelBooking } : {})}
        />
      </Elements>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-7">
      {selectedEventTypeName ? (
        <div style={{
          background: 'var(--al-surface-container-low)',
          borderRadius: '16px',
          padding: '20px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <div>
            <div style={{
              fontSize: '10px', fontWeight: 800, letterSpacing: '0.2em',
              textTransform: 'uppercase' as const, color: 'var(--al-on-surface-variant)',
              opacity: 0.55, marginBottom: '6px',
            }}>Selected service</div>
            <div style={{
              fontSize: '16px', fontWeight: 700, color: 'var(--al-primary)', marginBottom: '4px',
            }}>{selectedEventTypeName}</div>
            <div style={{ fontSize: '13px', color: 'var(--al-on-surface-variant)' }}>
              {effectiveDurationMinutes} minutes {'\u00b7'} {timezone}
            </div>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.16em',
            textTransform: 'uppercase' as const,
            color: 'var(--al-status-positive)',
            background: 'var(--al-status-positive-bg)',
            padding: '6px 14px', borderRadius: '9999px',
          }}>
            <span style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: 'var(--al-status-positive)',
            }} />
            Selected
          </div>
        </div>
      ) : null}

      {cancelBookingMessage ? (
        <div className="p-3" style={{ borderRadius: "var(--radius-lg)", border: "1px solid var(--al-status-positive-border)", background: "var(--al-status-positive-bg)" }}>
          <p className="text-sm" style={{ color: "var(--al-status-positive)" }}>{cancelBookingMessage}</p>
        </div>
      ) : null}

      <div style={{ marginBottom: '24px' }}>
        <label
          htmlFor="booking-date"
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 800, color: 'var(--al-primary)',
            marginBottom: '8px',
          }}
        >
          Date
          <span style={{
            width: '6px', height: '6px', borderRadius: '50%',
            background: 'var(--al-primary)', display: 'inline-block',
          }} />
        </label>
        <div
          className="al-input-wrap"
          style={{
            background: 'var(--al-surface-container-lowest)',
            border: '1px solid var(--al-hairline-strong)',
            borderRadius: '12px',
            padding: '14px 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          }}>
          <input
            id="booking-date"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setError(null);
              setSubmitAttempted(false);
            }}
            required
            style={{
              fontFamily: 'var(--font-manrope-raw), sans-serif',
              fontSize: '16px', fontWeight: 700, color: 'var(--al-primary)',
              border: 'none', outline: 'none', background: 'transparent', width: '100%',
            }}
          />
          <span
            className="material-symbols-outlined"
            style={{ color: 'var(--al-outline)', fontSize: '20px', flexShrink: 0 }}
            aria-hidden="true"
          >calendar_today</span>
        </div>
      </div>

      <fieldset>
        <div style={{ marginBottom: '12px' }}>
          <legend style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 800, color: 'var(--al-primary)',
            marginBottom: '4px',
          }}>
            Available slots
            <span style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: 'var(--al-primary)', display: 'inline-block',
            }} />
          </legend>
          <p style={{ fontSize: '13px', color: 'var(--al-on-surface-variant)' }}>
            {availabilityDurationMinutes} minutes {'\u00b7'} {timezone}
          </p>
        </div>
        {loading ? (
          <p style={{ fontSize: '13px', color: 'var(--al-on-surface-variant)' }}>Loading slots…</p>
        ) : availabilityError ? (
          <p style={{ fontSize: '13px', color: 'var(--al-error)' }}>{availabilityError}</p>
        ) : slots.length === 0 ? (
          <p style={{ fontSize: '13px', color: 'var(--al-on-surface-variant)' }}>
            No slots available for this day.
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap' as const, gap: '10px' }}>
            {slots.map((slot) => {
              const label = timeFormatter.format(new Date(slot.startsAt));
              const selected = selectedSlot === slot.startsAt;
              return (
                <button
                  key={slot.startsAt}
                  type="button"
                  onClick={() => {
                    logBookingDiagnostic("slot-selected", {
                      reason: "click",
                      slot: slot.startsAt,
                      date,
                      previousSlot: selectedSlot,
                    });
                    setSelectedSlot(slot.startsAt);
                    setError(null);
                  }}
                  data-slot={slot.startsAt}
                  data-booking-slot={slot.startsAt}
                  aria-pressed={selected}
                  style={{
                    fontFamily: 'var(--al-font-mono)',
                    fontSize: '13px',
                    fontWeight: selected ? 700 : 600,
                    fontVariantNumeric: 'tabular-nums',
                    color: selected ? 'var(--al-on-primary)' : 'var(--al-on-surface-variant)',
                    background: selected ? 'var(--al-primary)' : 'var(--al-surface-container-lowest)',
                    border: `1px solid ${selected ? 'var(--al-primary)' : 'var(--al-hairline-strong)'}`,
                    borderRadius: '12px',
                    padding: '12px 20px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    boxShadow: selected ? '0 0 0 4px rgba(0,30,64,0.08)' : 'none',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </fieldset>

      <div>
        <div style={{ marginBottom: '20px' }}>
          <label htmlFor="full-name" style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 800, color: 'var(--al-primary)',
            marginBottom: '8px',
          }}>
            Full name
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--al-primary)', display: 'inline-block' }} />
          </label>
          <div className="al-input-wrap" style={{
            background: 'var(--al-surface-container-lowest)',
            border: '1px solid var(--al-hairline-strong)',
            borderRadius: '12px',
            padding: '14px 16px',
            transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
          }}>
            <input
              id="full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Jordan Carter"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
              style={{
                fontFamily: 'var(--font-manrope-raw), sans-serif',
                fontSize: '16px', fontWeight: 700, color: 'var(--al-primary)',
                border: 'none', outline: 'none', background: 'transparent', width: '100%',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label htmlFor="phone" style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              fontSize: '13px', fontWeight: 800, color: 'var(--al-primary)',
              marginBottom: '8px',
            }}>
              Phone
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--al-primary)', display: 'inline-block' }} />
            </label>
            <div className="al-input-wrap" style={{
              background: 'var(--al-surface-container-lowest)',
              border: '1px solid var(--al-hairline-strong)',
              borderRadius: '12px',
              padding: '14px 16px',
              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
            }}>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+44 7700 900123"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                style={{
                  fontFamily: 'var(--font-manrope-raw), sans-serif',
                  fontSize: '16px', fontWeight: 700, color: 'var(--al-primary)',
                  border: 'none', outline: 'none', background: 'transparent', width: '100%',
                }}
              />
            </div>
          </div>
          <div>
            <label htmlFor="email" style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              fontSize: '13px', fontWeight: 800, color: 'var(--al-primary)',
              marginBottom: '8px',
            }}>
              Email
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--al-primary)', display: 'inline-block' }} />
            </label>
            <div className="al-input-wrap" style={{
              background: 'var(--al-surface-container-lowest)',
              border: '1px solid var(--al-hairline-strong)',
              borderRadius: '12px',
              padding: '14px 16px',
              transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
            }}>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                spellCheck={false}
                placeholder="you@email.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                style={{
                  fontFamily: 'var(--font-manrope-raw), sans-serif',
                  fontSize: '16px', fontWeight: 700, color: 'var(--al-primary)',
                  border: 'none', outline: 'none', background: 'transparent', width: '100%',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column' as const, gap: '12px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }}>
          <span style={{
            width: '20px', height: '20px',
            border: smsOptIn ? '2px solid var(--al-primary)' : '2px solid var(--al-hairline-strong)',
            borderRadius: '6px', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: smsOptIn ? 'var(--al-primary)' : 'var(--al-surface-container-lowest)',
            transition: 'all 0.15s ease',
          }}>
            {smsOptIn && <span style={{ color: 'var(--al-on-primary)', fontSize: '14px', fontWeight: 700 }}>{'\u2713'}</span>}
          </span>
          <input
            type="checkbox"
            checked={smsOptIn}
            onChange={(event) => setSmsOptIn(event.target.checked)}
            style={{ position: 'absolute' as const, opacity: 0, width: 0, height: 0 }}
            aria-label="Send me SMS updates about this booking"
          />
          <span style={{ fontSize: '14px', fontWeight: 500, color: 'var(--al-on-surface)' }}>
            Send me SMS updates about this booking.
          </span>
        </label>

        <label style={{
          display: 'flex', alignItems: 'flex-start', gap: '12px',
          padding: '16px 20px',
          background: 'var(--al-surface-container-low)',
          borderRadius: '12px', cursor: 'pointer',
        }}>
          <span style={{
            width: '20px', height: '20px',
            border: emailOptIn ? '2px solid var(--al-primary)' : '2px solid var(--al-hairline-strong)',
            borderRadius: '6px', flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: emailOptIn ? 'var(--al-primary)' : 'var(--al-surface-container-lowest)',
            transition: 'all 0.15s ease', marginTop: '2px',
          }}>
            {emailOptIn && <span style={{ color: 'var(--al-on-primary)', fontSize: '14px', fontWeight: 700 }}>{'\u2713'}</span>}
          </span>
          <input
            type="checkbox"
            checked={emailOptIn}
            onChange={(event) => setEmailOptIn(event.target.checked)}
            style={{ position: 'absolute' as const, opacity: 0, width: 0, height: 0 }}
            aria-label="Send me email reminders"
          />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--al-on-surface)', marginBottom: '4px' }}>
              Send me email reminders.
            </div>
            <div style={{ fontSize: '13px', color: 'var(--al-on-surface-variant)', lineHeight: 1.5 }}>
              Get an email reminder about 24 hours before your appointment. You can opt out later.
            </div>
          </div>
        </label>
      </div>

      {bannerError ? (
        <div className="p-3.5" style={{ borderRadius: "var(--radius-lg)", border: "1px solid var(--al-status-negative-border)", background: "var(--al-status-negative-bg)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--al-status-negative)" }}>{bannerError.message}</p>
          {bannerError.hint ? (
            <p className="mt-1.5 text-sm opacity-85">{bannerError.hint}</p>
          ) : null}
        </div>
      ) : null}

      {!paymentsEnabled && (
        <p className="text-sm text-al-on-surface-variant text-center">
          No payment required &mdash; your slot is reserved as soon as you confirm.
        </p>
      )}

      <BookingPrivacyNotice shopName={shopName} />

      <button type="submit" disabled={isSubmitting} style={{ width: "100%", height: "2.75rem", background: isSubmitting ? "var(--al-primary)" : "var(--al-primary)", color: "var(--al-on-primary)", borderRadius: "var(--radius-lg)", fontSize: "1rem", fontWeight: 600, border: "none", cursor: isSubmitting ? "not-allowed" : "pointer", opacity: isSubmitting ? 0.7 : 1 }}>
        {isSubmitting ? "Booking…" : "Confirm booking"}
      </button>
    </form>
  );
}
