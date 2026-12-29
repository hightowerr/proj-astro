# V1 plan — one sync module, swept daily and on the dashboard

**Implements:** UC-8 step 6, flows 6a and 6d; BR-12, BR-14, BR-15. UC-2 AC-24 and AC-130 move to twelve.
**Criteria:** AC-132 to AC-136, AC-140. **Branch:** `feat/241-payment-sync`. **Wave base:** set at TRIGGER.

## Files to create

| File | Purpose |
|---|---|
| `src/lib/payment-sync.ts` | P1 `syncPaymentIntent(intent, { accountId })`: one transaction for the status and the guarded `pending → booked`; after commit, side effects only on the transition (confirmation SMS and email, calendar), suspended-shop hold, compensating refund for a success on a booking cancelled before capture. P5 `sweepStalePayments({ shopId?, olderThanMs, limit })` → `{ checked, repaired, errors }` |
| `src/app/api/jobs/sync-stale-payments/route.ts` | P6, `defineCronRoute(run, { lease: "sync-stale-payments" })`, all shops, logs the count |
| `tests/anchored/uc-8-payment-sync.test.ts` | AC-132 to AC-136, AC-140. Real DB; Stripe's `paymentIntents.retrieve` injected; message senders mocked to count sends |

## Files to modify

| File | Change |
|---|---|
| `src/lib/payment-intent-events.ts` | P2: `applyPaymentIntentEvent` / `runPaymentIntentSideEffects` delegate to P1 for the intent (webhook outcome unchanged except D5) |
| `src/app/app/payments/reconcile/route.ts` | P8: calls `sweepStalePayments({ shopId, olderThanMs: 0 })` |
| `src/app/app/dashboard/page.tsx`, `src/app/app/appointments/page.tsx` | P7: `sweepStalePayments({ shopId, olderThanMs: 10 min, limit: 10 })` raced against 3 s; errors logged, never thrown |
| `vercel.json` | `sync-stale-payments` at `30 1 * * *` |
| `tests/anchored/uc-2-cron-execution.test.ts` (AC-24), `tests/anchored/uc-2-job-leases.test.ts` (AC-130) | 11 → 12 |
| `docs/context/anchored-criteria.md` | Register the six criteria |

## Data shapes

- `syncPaymentIntent` returns `{ transitioned: boolean, refunded: boolean, status }`.
- Stale = `payments.status` in (`requires_payment_method`, `requires_action`, `processing`) and `payments.created_at < now() - olderThan`, with a `stripe_payment_intent_id`.

## Discrimination (for VERIFY)

- Send confirmations whenever status is succeeded, not only on the transition → AC-133 red.
- Drop the compensating refund → AC-134 red.
- Sweep ignores the age window → AC-135 red (a fresh payment is touched).
- Let a Stripe error throw out of the dashboard sweep → AC-136 red.
- Reconcile route keeps its own logic → AC-140 red.

## Deviation table (IMPLEMENT fills)

| # | Planned | Built | Why | Pattern reused |
|---|---|---|---|---|
