# VERIFY — payment-sync (#241), UC-8 V1 and V2

**Verdict: PASS WITH FLAGS.** Branch `feat/241-payment-sync`, commit under test `12f7daf`, wave base
`89f2839`. Run 2026-12-29 in a fresh session with no implementing context (rule 1).

AC-132 to AC-140 each exit 0 and each selects one test. Four gates pass. **Seven of the eight prescribed
mutations discriminate**: mutation 4 leaves AC-136 green (flag F2), and mutation 8 leaves the whole suite
green, which is the coverage gap the prompt asked about (flag F3). Seven adversarial checks pass, and an
eighth, added by this session, found a latent defect: the return check spends the Customer's
booking-create rate-limit budget (flag F1). TC7 and TC8 stay BLOCKED until the owner deploys.

## Method

Every check ran from a `git archive` export of `12f7daf` in the scratchpad, never in the worktree, so a
parallel session could not change a result (skill `verify-from-archive-export`). The export carries its
own `.git`, an alternates pointer to `/home/yunix/learning-agentic/ideas/proj-astro/.git/objects` for
history, an `origin` remote pointing at that same repository as a local path (the blocklist script
fetches `origin`), a symlink to the worktree `node_modules`, and copies of `.env`, `.env.local` and
`.env.test.local`. A second export, `exp-mut`, took the mutations and the adversarial tests; a third,
`exp-master`, at `origin/master` (`773f16f`), supplied the baseline. `git status` read empty in the
worktree and in the export before and after the run, and no source file in the repository was touched.

`TEST_POSTGRES_URL` points at the `ep-winter-bonus` Neon branch. The production host
(`ep-little-dream`) was never touched. Every sweep in a DB check is either scoped to the test's own
shop or answers "succeeded" only for the test's own PaymentIntents and throws for every other id, so
the all-shops job never wrote to a staging row (#239). Staging and production were not contacted.

## Criteria

Each command is the registry row from `docs/context/anchored-criteria.md`. Each reports `1 passed`
with the rest skipped, so each selects one test.

| AC | Criterion | Exit |
|----|-----------|:----:|
| AC-132 | System books the appointment and sends one confirmation when a check finds a success whose webhook never arrived | 0 |
| AC-133 | System sends no second confirmation when the webhook arrives after a check booked the appointment | 0 |
| AC-134 | System refunds a payment that succeeds after its booking was cancelled before capture | 0 |
| AC-135 | System's daily job repairs payments pending longer than 10 minutes in every shop and reports the count | 0 |
| AC-136 | Merchant sees a repaired booking on the dashboard, and a Stripe error leaves the page usable | 0 |
| AC-137 | Customer sees "confirmed, deposit paid" only after ShowUp reports the booking booked | 0 |
| AC-138 | Customer sees the received-and-confirming message, not an error, when ShowUp has not booked within 10 seconds | 0 |
| AC-139 | Customer sees "payment processing", not "paid", while Stripe reports the payment processing | 0 |
| AC-140 | System applies a payment's state through one module on the webhook, return check, sweep and Reconcile paths | 0 |

## Gates

| Gate | Expected | Result |
|---|---|---|
| `pnpm check` | 0 errors | **0 errors, 2 `import/order` warnings**, in `settings/services/actions.ts:9` and `lib/messages.ts:14`, as named |
| `pnpm test:anchored` | every file passes | **20 files, 174 tests, all pass**, `criteria-isolation` (18 tests) included |
| `pnpm vitest run` | 907/909 | **907 passed, 2 failed of 909.** The two are `email-template-rendering > preserves HTML structure after rendering` and `appointments/route > creates an appointment and returns 200`; both fail on the `origin/master` export too (12 passed, 2 failed of 14 when run alone there) |
| `BASE=89f2839 pnpm blocklist` | pass | **pass (2 commits checked against `89f2839`)**, the wave's own commits only (rule 14) |

## Discrimination

Each mutation was applied in the `exp-mut` export, the named criterion run, then `git checkout --`
restored the file.

| # | Mutation | Predicted | Result |
|---|---|---|:---:|
| 1 | `runPaymentIntentSideEffects` notifies whenever the payment succeeded, not only on the transition | AC-133 red | **red** — "expected 1 times, but got 2 times" |
| 2 | `paymentToRefund` branch removed from `applyPaymentIntentEvent` | AC-134 red | **red** — refund "called 1 times, but got 0 times" |
| 3 | `lt(createdAt, cutoff)` dropped from `sweepStalePayments` | AC-135 red | **red** — the fresh payment reads `booked`, expected `pending` |
| 4 | `try/catch` removed from `sweepShopOnPageLoad` | AC-136 red | **GREEN — does not discriminate (F2)** |
| 4b | per-payment `try/catch` removed from `sweepStalePayments` (added by this session) | AC-136 red | **red** — the sweep returns null and `failing?.errors` is undefined |
| 5 | old inline Reconcile logic restored (`git checkout 89f2839 -- reconcile/route.ts`) | AC-140 red | **red** — "reconcile/route.ts bypasses the payment-sync module" |
| 6 | `waitForBooking` returns `"confirmed"` on `"processing"` | AC-139 red | **red** — "expected 'confirmed' to be 'processing'" |
| 7 | `waitForBooking` throws when the deadline passes | AC-138 red | **red** — the test fails with the thrown error |
| 8 | `booking-form.tsx` calls `onSuccess("confirmed")` straight after `confirmPayment` | no criterion | **GREEN everywhere — coverage gap confirmed (F3)** |

## Flags

**F1 — the return check spends the Customer's booking-create rate-limit budget. Latent, not a FAIL
today; it becomes a BR-13 defect the day the operator sets `RATE_LIMIT_MODE=enforce`.**
`POST /api/bookings/[bookingId]/payment-status` calls `checkBookingRateLimit(req, undefined)`, which
counts against the shared booking keys `rl:book:ip:<ip>:60` and `rl:book:ip:<ip>:3600`
(`src/lib/rate-limit.ts:19-25`: 5 per minute, 20 per hour). `waitForBooking` polls that route once a
second for ten seconds, so one Customer paying once makes up to ten calls on one IP. Proved in the
export with `RATE_LIMIT_MODE=enforce` and the real Upstash store: ten consecutive calls return
`200,200,200,200,200,429,429,429,429,429`. Two consequences. First, from the sixth second the checks
fail, so a Customer whom ShowUp books after five seconds is told "received" instead of "confirmed" —
BR-13's honest-copy half still holds (the fallback is never an error), but the "told once ShowUp has
recorded it" half degrades. Second, those polls consume the Customer's own booking-create budget: one
payment takes about eleven of the twenty hourly slots, so a Customer who books, pays and then wants a
second appointment can be refused. Invariant 37 scopes that guard to "public booking-create routes" —
routes that create a booking and send SMS and email — and this one only reads and syncs, so it is
borrowing the wrong budget. `RATE_LIMIT_MODE` is unset today and defaults to `log`, which is why nothing
breaks now; UC-7 decision D5 plans the flip to `enforce` with no code change. **Fix**: give the status
check its own counter key and a cap above the poll count (say 30 per minute per IP), or exempt it and
rely on the booking-create guard upstream. Small. **DRIFT AUDIT owes a ruling.**

**F2 — AC-136 does not pin the outer guard in `sweepShopOnPageLoad`. Advisory.**
Removing the `try/catch` (and keeping the `clearTimeout`) leaves AC-136 green, because the error the
test injects comes from `retrieve`, which `sweepStalePayments` catches per payment and pushes into
`result.errors`. The outer `catch` therefore guards a different and real case the criterion never
exercises: a throw from the `db.query.payments.findMany` that selects the batch, which no inner handler
covers and which would take the Merchant's dashboard and appointments page down with it. Mutation 4b
shows the composition is pinned, so the guarantee is not unevidenced — only this layer of it is.
**Fix**: extend AC-136 with a third case where the batch query itself throws, for example by injecting
a `retrieve` that is never reached. Small. **DRIFT AUDIT owes a ruling** — the same shape as #236 F1
and #230 F4: correct code, missing evidence.

**F3 — no criterion covers the booking page's wiring to the wait. Material, and the prompt's own
question.** Replacing `onSuccess(bookingId ? await waitForBooking(bookingId) : "received")` with
`onSuccess("confirmed")` in `src/components/booking/booking-form.tsx:319` restores exactly the #241
defect — the page says "deposit paid" before ShowUp has recorded anything — and nothing turns red:
`pnpm test:anchored` reports 21 files and 179 tests green (the extra file and five tests are this
session's adversarial checks), and `pnpm vitest run` reports 912 passed with only the two pre-existing
failures. `pnpm lint` passes too, so not even the now-unused import is caught. AC-137 pins
`waitForBooking` and `PaymentOutcomeMessage`, which V2 deviation 2 extracted for exactly that purpose,
but no test imports `booking-form.tsx` at all, so the call site that joins them is unguarded. The same
hole covers the resume path's `checkPaymentStateOnce` call and the simulator's immediate
`onSuccess("confirmed")`. **Fix**: either a component test that renders `PaymentStep` with a stubbed
`confirmPayment` and a scripted status route, or — cheaper and in the house style — a source-text
assertion in AC-137 like AC-140's, pinning that the success path awaits `waitForBooking`. **DRIFT AUDIT
owes a ruling.**

**F4 — the criteria-isolation guard cannot see single-quoted test names. Advisory.**
`tests/anchored/criteria-isolation.test.ts:38` matches `it(` followed by a double quote only, so the two
single-quoted tests in `tests/anchored/uc-8-payment-page.test.tsx` (AC-137 at line 42 and AC-139 at
line 69, both quoted that way because their names contain `"confirmed, deposit paid"` and `"paid"`) are
invisible to it. The file still passes the guard on AC-138 alone. No criterion is actually ambiguous —
this session confirmed each of the nine commands selects one test — but the guard that exists to catch
that class of defect (#84) is now blind to two of the nine rows, and to any future criterion named with
single quotes. **Fix**: accept either quote in the two regexes, or require the count of AC ids found in
a file to match the count of that file's rows in the registry. Small.

**F5 — a lost `payment_intent.payment_failed` is still unrecoverable. Advisory, and already owned by
V1 deviation 7.** `EVENT_FOR_FINAL_STATUS` in `src/lib/payment-sync.ts:34-37` maps only `succeeded` and
`canceled`, so a pull that finds a payment back at `requires_payment_method` after a failed attempt
records the status and stops; the webhook's failure branch, which sets `slotOpeningToRetry` and
re-offers the slot, never runs from a pull. Flow 6a's premise — the event never arrives — applies to
failure events as much as to successes, so the slot of a booking whose failure webhook was lost is
never re-offered. The plan's deviation 7 states and justifies this ("R0 to R6 concern successes"), and
no acceptance criterion or business rule asks for it, so it is in scope as written, not a behaviour
deviation under rule 5. Recording it so a later wave does not rediscover it.

**Note, below flag level.** AC-136 proves `sweepShopOnPageLoad` repairs a booking, and AC-140 proves
`dashboard/page.tsx` and `appointments/page.tsx` import the module, but nothing pins that the `await`
runs *before* the page reads what to show. Moving it after the reads would leave every test green. No
test renders either page, so this is the same hole as F3 rather than a separate one.

## Adversarial checks

**1. One confirmation under a race — PASS.** The return check and the Connect webhook fired together
with `Promise.all` on one payment: both answer 200, exactly one confirmation SMS and one email are sent,
and the appointment reads `booked` / `paid`. The guard is the conditional `pending → booked` update
inside the transaction, so only the winner gets `appointmentToNotify`.

**2. The shared database — PASS.** With the all-shops job run against two shops in the same database and
the mock answering only for one shop's PaymentIntents, the first shop's booking is repaired and the
second shop's is untouched: its payment row keeps its status and its `updated_at` to the millisecond,
its appointment stays `pending`, and the job reports the foreign payment in `errors`. Nothing was
written on the foreign side.

**3. The webhook's behaviour — PASS.** `git diff 89f2839 12f7daf -- src/lib/payment-intent-events.ts`
holds only the late-success refund (D5): the `paymentToRefund` field, the cancelled-before-capture
update, `refundLateSuccess` and the two import lines it needs (`db` as a value, `processRefund`), plus
two extra columns on the existing-payment read. No event type, status write, slot recovery or
confirmation path changed. Both webhook routes, `src/app/api/stripe/webhook/route.ts` and
`connect-webhook/route.ts`, are byte-identical to the base.

**4. The simulator path — PASS (static).** `booking-form.tsx:276` calls `onSuccess("confirmed")` and
returns inside the `usePaymentSimulator` branch, before any `stripe.confirmPayment`, so no wait runs and
the page still confirms at once. V2 deviation 3 states this. Checked by reading, because no test
renders the component (F3); the Playwright specs that drive the simulator were not run here.

**5. The resume path — PASS.** With a payment succeeded at Stripe and no webhook delivered, the return
check answers `{"state":"booked"}`, the appointment reads `booked`, and one confirmation SMS is sent —
so the resume branch takes `setSuccess("confirmed")` rather than offering the payment form again. The
companion case also holds: with Stripe reporting `processing`, the route answers
`{"state":"processing"}`, the appointment stays `pending` and no SMS is sent.

**6. The dashboard never blocks — PASS.** With `retrieve` returning a promise that never settles,
`sweepShopOnPageLoad` resolved `null` in 3 365 ms against its 3 000 ms budget, so the page proceeds.

**7. Hobby limits — PASS.** `vercel.json` carries twelve `crons` entries, every one of them daily:
eleven between `0 2 * * *` and `0 5 * * *`, plus `sync-stale-payments` at `30 1 * * *`. No schedule is
sub-daily. `tests/anchored/uc-2-cron-execution.test.ts` (AC-24) and `uc-2-job-leases.test.ts` (AC-130)
both read twelve.

**8. The rate limit (added by this session) — FAIL, reported as F1.** See F1 for the evidence.

## Plan deviations

All seven rows of the V1 deviation table and all five of the V2 table are confirmed in the code, and all
twelve are structural. No behaviour deviation was found, so no decision is owed under rule 5. V1 row 6
(the Reconcile Payments button has no click handler) is confirmed —
`src/components/payments/reconcile-button.tsx` renders a `Button` with no `onClick` — and is logged in
`docs/context/current-issues.md`. V1 row 7 is confirmed and carried forward as F5. V1 row 5 is
confirmed: `reconcile/route.test.ts` is now a wiring test over a mocked `sweepStalePayments`.

## Human checks

**TC7 — BLOCKED.** Disable the Connect webhook endpoint on staging, pay a deposit with a test card and
stay on the page; the page must say confirmed and paid, the SMS must arrive, and the booking must appear
on the dashboard; re-enable the endpoint, resend the event, and no second SMS may follow. Needs a
deploy. The owner runs it.

**TC8 — BLOCKED.** With the webhook still disabled, pay and close the tab at once; after ten minutes the
dashboard must show the booking and the SMS must arrive. Needs a deploy. The owner runs it.

**Staging pre-flight, owed before either.** Confirm the staging alias serves this commit and not an
older build (#230's checks found the alias pinned by hand); confirm one webhook delivery returns 200, so
a failure in TC7 means the endpoint was disabled and not misconfigured (#230 found a mismatched
`STRIPE_CONNECT_WEBHOOK_SECRET`); and confirm `job_leases` holds no row for `sync-stale-payments`, so
the daily sweep is not skipping as `locked` (#236, #239). This session did not contact staging.

## Evidence

Export: `/tmp/claude-1000/s/352538608977/scratchpad/exp` at `12f7daf`; mutation and adversarial export
`exp-mut`; baseline export `exp-master` at `773f16f`. The adversarial checks are
`exp-mut/tests/anchored/zz-adversarial.test.ts` (A1, A2, A5, A5b, A6, A7). Full-suite logs are
`full-vitest.log` (clean) and `mut8-vitest.log` (mutation 8) in the same scratchpad directory. The
scratchpad is session-scoped and will be cleared.
