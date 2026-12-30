/**
 * What the booking page tells the Customer after they pay (UC-8 BR-13, #241).
 *
 * The page used to say "deposit paid" as soon as Stripe's browser call returned
 * `succeeded` or `processing`, before ShowUp had recorded anything. It now waits up to
 * ten seconds for ShowUp to report the booking booked, and otherwise says only what is
 * true: the payment is processing, or it was received and a text will follow. It never
 * shows an error for a payment Stripe accepted.
 */

export type BookingPaymentState = "booked" | "processing" | "pending";
export type PaymentOutcome = "confirmed" | "processing" | "received";

/** Decision D3. */
export const PAYMENT_CONFIRM_WAIT_MS = 10_000;
export const PAYMENT_CONFIRM_POLL_MS = 1_000;

type Deps = {
  fetchState: (bookingId: string) => Promise<BookingPaymentState>;
  sleep: (ms: number) => Promise<void>;
  now: () => number;
};

const defaultDeps: Deps = {
  fetchState: async (bookingId) => {
    const res = await fetch(`/api/bookings/${bookingId}/payment-status`, { method: "POST" });
    if (!res.ok) throw new Error(`payment-status ${res.status}`);
    const data = (await res.json()) as { state?: BookingPaymentState };
    return data.state ?? "pending";
  },
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
};

/** Asks ShowUp until it reports the booking booked, or the wait runs out. */
export async function waitForBooking(
  bookingId: string,
  deps: Partial<Deps> = {}
): Promise<PaymentOutcome> {
  const { fetchState, sleep, now } = { ...defaultDeps, ...deps };
  const deadline = now() + PAYMENT_CONFIRM_WAIT_MS;
  let last: BookingPaymentState | null = null;

  for (;;) {
    try {
      last = await fetchState(bookingId);
    } catch {
      // A failed check is not an answer; keep the last one and try again.
    }
    if (last === "booked") return "confirmed";
    if (now() + PAYMENT_CONFIRM_POLL_MS > deadline) break;
    await sleep(PAYMENT_CONFIRM_POLL_MS);
  }
  return last === "processing" ? "processing" : "received";
}

/** The headline and body for each outcome. Copy for processing and received: decision D6. */
export function PaymentOutcomeMessage({
  outcome,
  formattedDeposit,
}: {
  outcome: PaymentOutcome;
  formattedDeposit: string | null;
}) {
  if (outcome === "processing") {
    return (
      <div className="space-y-2">
        <h2 className="text-balance text-2xl font-semibold text-al-on-surface">Payment processing.</h2>
        <p className="text-pretty text-sm text-al-on-surface-variant">
          We&rsquo;ll text you as soon as it&rsquo;s confirmed.
        </p>
      </div>
    );
  }

  if (outcome === "received") {
    return (
      <div className="space-y-2">
        <h2 className="text-balance text-2xl font-semibold text-al-on-surface">
          We&rsquo;ve received your payment and are confirming your booking.
        </h2>
        <p className="text-pretty text-sm text-al-on-surface-variant">You&rsquo;ll get a text shortly.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase text-al-primary">Booking confirmed</p>
      <h2 className="text-balance text-2xl font-semibold text-al-on-surface">Your booking is confirmed.</h2>
      <p className="text-pretty text-sm text-al-on-surface-variant">
        {formattedDeposit
          ? `${formattedDeposit} deposit paid. The balance is settled in studio after your appointment.`
          : "We\u2019ve reserved your slot. See you on the day."}
      </p>
    </div>
  );
}

/** One check, for the resume path: null when the check itself fails. */
export async function checkPaymentStateOnce(bookingId: string): Promise<BookingPaymentState | null> {
  try {
    return await defaultDeps.fetchState(bookingId);
  } catch {
    return null;
  }
}
