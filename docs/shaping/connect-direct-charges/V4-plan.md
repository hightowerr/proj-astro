# V4 Plan — Public Booking Route Derives Connect Status

**Use case:** [UC-8](../../use-cases/UC-8-connect-direct-charges.md). **Criterion:** AC-71. **Rule:** BR-10.
**Depends on:** V3. **Source:** VERIFY flag F2. Owner approved the fix on 2026-11-06.

**Demo:** a stale booking page for a suspended shop creates a free booking, with no platform charge.

## Files to modify

- `src/app/api/bookings/create/route.ts`
- `tests/anchored/uc-8-connect-payments.test.ts`
- `docs/context/anchored-criteria.md`
- `docs/use-cases/UC-8-connect-direct-charges.md`

## Structure

Pass `paymentsEnabled: shop.stripeOnboardingStatus === "complete"` to `createAppointment`. This matches
`/api/appointments` and both slot-recovery callers, as invariant 16 requires.

## Tests

| AC | Case |
|----|------|
| AC-71 | POST the real route for `not_started`, `pending` and `suspended`: no PaymentIntent. Then `complete`: a direct charge. |

AC-71 failed before the fix (`expected true to be false`) and passes after it.
