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
