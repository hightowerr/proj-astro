// @vitest-environment node
// Anchored test for UC-8 payment page (#241 V2), AC-137 to AC-139.
//
// Drives the real wait (`waitForBooking`) with a virtual clock and a scripted answer from
// ShowUp's return check, then renders the real message component to static markup and
// asserts the text the Customer reads.
import { readFileSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  type BookingPaymentState,
  PAYMENT_CONFIRM_WAIT_MS,
  PaymentOutcomeMessage,
  waitForBooking,
} from "@/components/booking/payment-confirmation";

/** A virtual clock and a scripted sequence of answers from the return check. */
const scripted = (answers: Array<BookingPaymentState | Error>) => {
  let t = 0;
  let calls = 0;
  return {
    deps: {
      now: () => t,
      sleep: async (ms: number) => {
        t += ms;
      },
      fetchState: async () => {
        const answer = answers[Math.min(calls, answers.length - 1)]!;
        calls += 1;
        if (answer instanceof Error) throw answer;
        return answer;
      },
    },
    elapsed: () => t,
    calls: () => calls,
  };
};

const render = (outcome: Parameters<typeof PaymentOutcomeMessage>[0]["outcome"]) =>
  renderToStaticMarkup(<PaymentOutcomeMessage outcome={outcome} formattedDeposit="£10.00" />);

describe("UC-8 payment page (#241)", () => {
  it('AC-137 Customer sees "confirmed, deposit paid" only after ShowUp reports the booking booked', async () => {
    const clock = scripted(["pending", "pending", "booked"]);

    const outcome = await waitForBooking("booking-1", clock.deps);

    expect(outcome).toBe("confirmed");
    expect(clock.calls()).toBe(3);
    const markup = render(outcome);
    expect(markup).toContain("Your booking is confirmed.");
    expect(markup).toContain("£10.00 deposit paid.");

    // The page is wired to the wait (VERIFY F3): no test renders the form, so pin the call
    // sites. A real Stripe success awaits ShowUp; a redirect return asks ShowUp first; only
    // the Stripe-free simulator confirms at once.
    const form = readFileSync(path.join(process.cwd(), "src/components/booking/booking-form.tsx"), "utf-8");
    expect(form).toContain('onSuccess(bookingId ? await waitForBooking(bookingId) : "received")');
    expect(form).toContain("await checkPaymentStateOnce(resumeAppointmentId)");
    expect(form.match(/onSuccess\("confirmed"\)/g) ?? []).toHaveLength(1);
  });

  it("AC-138 Customer sees the received-and-confirming message, not an error, when ShowUp has not booked within 10 seconds", async () => {
    // ShowUp never reports booked, and one check fails outright.
    const clock = scripted(["pending", new Error("payment-status 502"), "pending"]);

    const outcome = await waitForBooking("booking-2", clock.deps);

    expect(outcome).toBe("received");
    expect(clock.elapsed()).toBeLessThanOrEqual(PAYMENT_CONFIRM_WAIT_MS);
    const markup = render(outcome);
    expect(markup).toContain("received your payment and are confirming your booking.");
    expect(markup).toContain("get a text shortly.");
    expect(markup).not.toMatch(/deposit paid/);
    expect(markup).not.toMatch(/error|failed|try again/i);
  });

  it('AC-139 Customer sees "payment processing", not "paid", while Stripe reports the payment processing', async () => {
    const clock = scripted(["processing"]);

    const outcome = await waitForBooking("booking-3", clock.deps);

    expect(outcome).toBe("processing");
    const markup = render(outcome);
    expect(markup).toContain("Payment processing.");
    expect(markup).toContain("as soon as it");
    expect(markup).not.toMatch(/deposit paid|booking is confirmed/i);
  });
});
