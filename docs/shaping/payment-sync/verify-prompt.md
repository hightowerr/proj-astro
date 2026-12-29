# VERIFY prompt — payment-sync (#241), UC-8 V1 and V2

Run this in a **fresh session**, not as a subagent of the implementing session (rule 1).

**RE-VERIFY (2026-12-29, after DRIFT AUDIT):** test the head of `feat/241-payment-sync`. Scope: AC-132 to AC-140; F1 (`checkPaymentStatusRateLimit`, its own key and cap, plus `src/lib/__tests__/payment-status-rate-limit.test.ts`; repeat the ten-call enforce probe and expect ten 200s), F2 (AC-136 batch-query case; mutation 4 must now turn AC-136 red), F3 (mutation 8 must now turn AC-137 red; moving the page sweep after the reads must turn AC-140 red), F4 (`criteria-isolation` now sees AC-137 and AC-139), and `pnpm test:anchored`. Append a RE-VERIFY section to `verify.md`.

You are the independent verifier. Branch `feat/241-payment-sync` at `12f7daf`, worktree `../proj-astro-241`.
Wave base `89f2839`. Spec: `docs/use-cases/UC-8-connect-direct-charges.md` (steps 6–7, flows 6a–6d, BR-12 to
BR-15, AC-132 to AC-140), and UC-2 AC-24 and AC-130, now twelve jobs. Plans:
`docs/shaping/payment-sync/shape/wave-1/V1-plan.md` and `wave-2/V2-plan.md`. Read both deviation tables first.
Write the report to `docs/shaping/payment-sync/verify.md`.

Change no source file permanently. Restore every mutation, and leave `git status` empty. Use skill
`verify-from-archive-export`. DB criteria need `TEST_POSTGRES_URL`. That branch also serves staging (#239),
so never run a sweep without a shop scope or a guarded Stripe mock. Never touch production.

## Criteria

Run each command in `docs/context/anchored-criteria.md` for AC-132 to AC-140. Each must report one passed.

## Gates

- `pnpm check`: 0 errors; the 2 `import/order` warnings exist on `master`.
- `pnpm test:anchored`: every file passes, `criteria-isolation` included.
- `pnpm vitest run`: expect 907/909. `appointments/route` and `email-template-rendering` fail on `master` too.
- `BASE=89f2839 pnpm blocklist`: pass.

## Discrimination

1. In `runPaymentIntentSideEffects`, send confirmations whenever the payment is succeeded, not only when `appointmentToNotify` is set → AC-133.
2. Remove the `paymentToRefund` branch from `applyPaymentIntentEvent` → AC-134.
3. Drop the `lt(createdAt, cutoff)` filter from `sweepStalePayments` → AC-135 (the fresh payment is checked).
4. Remove the `try/catch` in `sweepShopOnPageLoad` → AC-136.
5. Restore the old inline Reconcile logic → AC-140.
6. In `waitForBooking`, return `"confirmed"` on `"processing"` → AC-139.
7. In `waitForBooking`, throw when the deadline passes → AC-138.
8. In `booking-form.tsx`, call `onSuccess("confirmed")` straight after `confirmPayment` → no criterion; report it as a coverage gap or show which criterion covers the wiring.

## Adversarial checks

1. **One confirmation under a race.** Run the return check and the webhook for one payment at the same time (`Promise.all`). Exactly one SMS and one email.
2. **The shared database.** Confirm that AC-135's all-shops job leaves other shops' unsettled payments untouched: the mock throws for foreign ids, and nothing is written.
3. **The webhook's behaviour.** `git diff 89f2839 12f7daf -- src/lib/payment-intent-events.ts`: the only change is the late-success refund (D5). Both webhook routes are unchanged.
4. **The simulator path.** With `usePaymentSimulator`, the page still confirms at once.
5. **The resume path.** After a redirect return with the payment succeeded and the webhook not yet arrived, the page confirms instead of showing the payment form.
6. **The dashboard never blocks.** With Stripe hanging, the dashboard renders within about 3 seconds.
7. **Hobby limits.** `vercel.json` has twelve crons, all daily.

## Human checks (owner, staging, after deploy)

TC7 and TC8 in UC-8. Mark them BLOCKED. Run the staging pre-flight first: the deployed commit, one webhook delivery returning 200, and no held job lease.
