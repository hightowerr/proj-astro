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
| 1 | The webhook delegates to P1 | P1 delegates to the webhook: `syncPaymentIntent` builds the event Stripe would have sent and runs `applyPaymentIntentEvent` and `runPaymentIntentSideEffects` | Same single implementation, and the two webhook routes need no edit (BR-6 unchanged) | guard-by-construction |
| 2 | D5's refund lives in P1 | It lives in the shared webhook module (`paymentToRefund`, `refundLateSuccess`), so every path, the webhook included, gets it | One place for the late-success rule | — |
| 3 | Sweep with an age window | Newest first; `olderThanMs: 0` means no age filter | AC-68 showed a just-written payment missed by a clock comparison when the database clock runs ahead | — |
| 4 | Pages race the sweep against 3 s | `sweepShopOnPageLoad(shopId)` in the module does the race and the catch; both pages call it | One bounded entry point | extract-for-testability |
| 5 | Test files: the new anchored file only | `src/app/app/payments/reconcile/route.test.ts` rewritten as a wiring test | It mocked `db` to the old inline calls; AC-132 and AC-134 now cover the behaviour against the real database | — |
| 6 | — | Not fixed: the **Reconcile Payments button has no click handler** and never calls the route | Found in the spike; out of scope; the dashboard sweep covers the need. Logged in current-issues | — |
| 7 | — | A pull applies only final statuses (`succeeded`, `canceled`); a failed payment is recorded, and the webhook keeps the failure handling and slot recovery | R0 to R6 concern successes; failure recovery through a pull is not asked for | — |
