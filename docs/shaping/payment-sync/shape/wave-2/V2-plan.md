# V2 plan — the page waits for ShowUp before saying paid

**Implements:** UC-8 step 6 and 7, flows 6b and 6c; BR-13. **Criteria:** AC-137 to AC-139. **Depends on:** V1 (P1).

## Files to create

| File | Purpose |
|---|---|
| `src/app/api/bookings/[bookingId]/payment-status/route.ts` | P3: POST, rate-limited like the booking routes; retrieves the intent on the booking's account, calls `syncPaymentIntent`, answers `{ state: "booked" \| "processing" \| "pending" }` |
| `tests/anchored/uc-8-payment-page.test.tsx` | AC-137 to AC-139, rendering the real success view with the status answer mocked |

## Files to modify

| File | Change |
|---|---|
| `src/components/booking/booking-form.tsx` | P4: after `confirmPayment` returns `succeeded` or `processing`, poll P3 (1 s interval, 10 s total). `booked` → today's success view. `processing` → D6 processing copy. Timeout or an error from P3 → D6 fallback copy, never an error |
| `docs/context/anchored-criteria.md` | Register the three criteria |

## Discrimination (for VERIFY)

- Show the success view straight after `confirmPayment` (today's behaviour) → AC-137 red.
- Show an error on timeout → AC-138 red.
- Treat `processing` as paid → AC-139 red.

## Deviation table (IMPLEMENT fills)

| # | Planned | Built | Why | Pattern reused |
|---|---|---|---|---|
| 1 | P4 changes the payment step only | The resume path also asks ShowUp once before offering the payment form | H1: a 3-D Secure redirect return can land before the webhook, and the form would ask a paying customer to pay again | — |
| 2 | Copy inline in the success view | `PaymentOutcomeMessage` and `waitForBooking` in `src/components/booking/payment-confirmation.tsx`; the success view renders the component | AC-137 to AC-139 render the real component and drive the real wait with a virtual clock | extract-for-testability |
| 3 | — | The payment simulator keeps today's immediate confirmation | It never touches Stripe, so there is nothing for ShowUp to check; local and e2e runs rely on it | — |
| 4 | D6 copy as one line | Each D6 sentence pair is split into a heading and a body, with no new words | The success view has a heading and a body | — |
| 5 | — | AC-140 also lists the return-check route | It is the fourth pull path | guard-by-construction |
