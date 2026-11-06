# Verify Report — UC-8 Connect Direct Charges (#151)

**Verdict: PASS WITH FLAGS.** Run in a fresh session by an independent verifier. No source file
changed permanently. Every discrimination mutation was restored by ref. Working tree clean at the end,
`HEAD` at `f50a61f`.

**Wave base:** `9b37f0b`. **Wave commits:** 4 (`c7d535c`, `cd44fed`, `24e611a`, `f50a61f`).
**Branch:** `feat/151-connect-direct-charges`.

**Test database isolation confirmed before any write.** `.env.test.local` host
(`ep-winter-bonus-abqpcqv2`) differs from `.env.local` host (`ep-jolly-sun-ab0x2lpf-pooler`).

## Gates

| # | Gate | Result |
|---|------|--------|
| 1 | `pnpm check` | **PASS.** 0 errors. Exactly the 2 expected warnings, in `services/actions.ts` and `messages.ts` (import/order, pre-existing). |
| 2 | `BASE=9b37f0b pnpm blocklist` | **PASS.** 4 commits checked. No `--color-` or `var(--color-` token in the diff. |
| 3 | `pnpm test:anchored` | **PASS.** 12 files, 87 tests. `criteria-isolation` now 11 tests (UC-8 files added). |
| 4 | AC-56 to AC-70 | **PASS.** Each command exits 0 and selects one test. See table below. |

### Gate 4 — each criterion command

Every command returned `Tests 1 passed`, with the rest of the file skipped. One test selected per
criterion, so the isolation invariant holds for UC-8.

| AC | File | Selection |
|----|------|-----------|
| AC-56 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-57 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-58 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-59 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-60 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-61 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-62 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-63 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-64 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-65 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-66 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-67 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-68 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-69 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |
| AC-70 | uc-8-connect-payments.test.ts | 1 passed \| 10 skipped |

## Adversarial checks

**1. Every Stripe call for a payment addresses the account (BR-3). PASS.**
Twelve call sites take a payment, PaymentIntent, or charge id. Eleven pass `paymentStripeOptions(payment)`
or an equivalent `{ stripeAccount }`:

- `appointments.ts:1223` `paymentIntents.create` — direct charge options.
- `stripe-refund.ts:80` `getExistingRefundIdFromPaymentIntent.retrieve` — passed options.
- `stripe-refund.ts:227` `refunds.create` — spreads options.
- `confirmation.ts:386` `refunds.create` — spreads options.
- `cancel/route.ts:162` retrieve, `:209` cancel, and the catch retrieve — all pass options.
- `connect-webhook/route.ts:486` suspension-sweep cancel — options from the pending list.
- `bookings/[bookingId]/route.ts:98` resume retrieve — options from the row account.
- `reconcile/route.ts:62` retrieve — passed options.

Two sites carry no account, and both are correct, because the payment lives on the platform (null account,
BR-4): `stripe-refund.ts:207` retrieve and `:255` fallback refund both sit inside the `!isDirectCharge`
branch. One further call, `stripe-utils.ts:35` `charges.retrieve`, has no account. It is pre-wave
`transfer.*` handling, untouched by the wave, and a platform transfer holds its source charge on the
platform. Direct charges create no platform transfer, so this path never serves a connected payment.

**2. A paid direct deposit reaches `booked` with no transfer_data. PASS.**
The Connect route verifies the signature, dedups on `processedStripeEvents`, then routes a
`payment_intent.succeeded` through `isPaymentIntentEvent` to `applyPaymentIntentEvent`.
`handlePaymentIntent` finds the payment by the PaymentIntent id and sets the appointment to `booked`.
No step reads `transfer_data`. The suspended-shop guard reads `event.account` first and uses
`transfer_data.destination` only as a legacy fallback.

**3. A null-account payment follows the pre-wave refund logic, including the reverse-transfer fallback.
PASS.** The diff of `stripe-refund.ts` against the base confirms the `!isDirectCharge` branch is the
pre-wave path: it retrieves the PaymentIntent, detects `transfer_data.destination`, sets `reverse_transfer`
plus `refund_application_fee`, and keeps the fallback gated on `usedConnect`. The only addition is a spread
of `paymentStripeOptions`, which returns `{}` for a null account, so platform behaviour is unchanged.

**4. The migration is additive and replays nothing. PASS.**
`0051_payment_stripe_account_id.sql` is one statement: `ALTER TABLE "payments" ADD COLUMN
"stripe_account_id" text;` — nullable, no default, no rewrite. The schema adds a matching nullable column.
`_journal.json` only appends idx 49 (`0051_payment_stripe_account_id`); no existing entry changed, so no
earlier migration replays. `0049_snapshot.json` is a new additive file.

**5. A `charge.refunded` from a ShowUp refund cannot corrupt state, in either arrival order. PASS.**
The branch finds the payment by PaymentIntent id, skips when `refundedAmountCents` already equals
`charge.amount_refunded` (BR-9), and never writes `appointments.status` (D6).

- ShowUp refund first: `persistRefundCancellation` sets `refundedAmountCents` to the full amount, so the
  later event equals it and is a no-op.
- External or ShowUp-fired event first: the event sets `refundedAmountCents` and, on a full refund,
  `financialOutcome = refunded`, leaving `stripeRefundId` null. A later ShowUp cancel does not early-return,
  reaches Stripe, and resolves the full case through the already-refunded path. A remaining-amount mismatch
  surfaces as an error, not as a false success.

Event replay is also blocked by the `processedStripeEvents` insert-or-return dedup.

**6. Each merchant-facing money string carries BR-7. PASS.**
Three disclosures state that Stripe's processing fee also applies:

- `payment-card.tsx` FeeBreakdown: "Your payout before Stripe's fee" — the one payout figure.
- `stripe-connect-card.tsx` StartView: "A 50p platform fee applies per booking deposit. Stripe's
  processing fee also applies."
- `stripe-connect-card.tsx` ConnectedView: "50p per booking deposit, plus Stripe's processing fee".

Other `payout` strings are status text ("Payouts enabled", "Payout routed to your connected bank
account."), not figures.

## Discrimination

Each mutation failed the expected criterion, and each restored clean by `git checkout HEAD -- <path>`.
Working tree empty after each.

| Mutation | Criteria that failed | Criteria that held |
|----------|----------------------|--------------------|
| `paymentStripeOptions` returns `{}` always | AC-59, AC-66, AC-68 | AC-60 (reads the persisted column, not the helper) |
| Add `transfer_data` back to the PI params | AC-59 | AC-60 |
| Remove the `isPaymentIntentEvent` branch | AC-63, AC-64, AC-65 | — |
| Remove `refund_application_fee` from the direct refund branch | AC-66 | AC-67 (null-account path) |

Each criterion walks its own defect path. No criterion is vacuous.

## Supporting observations

- **BR-6 holds by construction.** Both `/api/stripe/webhook` and `/api/stripe/connect-webhook` call the
  shared `payment-intent-events.ts` module and share the `processedStripeEvents` dedup table, so a direct
  and a platform success event produce the same outcome.
- **AC-56 account shape.** `create-account` calls `accounts.create` with `controller.losses.payments:
  "stripe"`, `stripe_dashboard.type: "full"`, `requirement_collection: "stripe"`, and
  `card_payments` plus `transfers` requested. No top-level `type` field. The `type: "account_onboarding"`
  is the link type, not the account type.
- **AC-57 dashboard.** No `createLoginLink` call remains in `src/`. The dispute email and both routes use
  `STRIPE_DASHBOARD_URL`.

## Flags

- **F1 (BLOCKED, not a defect): TC1 to TC6 did not run.** They need the staging preview, the #151
  platform's test keys, and the runbook's Connect webhook events. A fresh code-verify session cannot
  onboard a real merchant or take a real charge. **#151 stays OPEN** until the owner runs them and
  completes the cutover runbook.
- **F2 (observation, not a defect): deposit routing on an incomplete account.** `createAppointment` routes
  a deposit to the platform with no fee when a shop has a `stripeAccountId` but `stripeOnboardingStatus`
  is not `complete`. This guards against charging an account that cannot yet accept charges, and it stays
  consistent with the cutover reset, which nulls both fields.
- **F3 (documented intent): external refund leaves `stripeRefundId` null.** The `charge.refunded` event
  does not carry the refund id, so the field stays null, as the V3 plan records. A later ShowUp cancel
  resolves the full-refund case through the already-refunded path.

## Verdict

**PASS WITH FLAGS.** Four gates green, fifteen criteria exit 0 and isolate, six adversarial checks hold,
and all four discrimination mutations fail the right criteria and restore clean. The only open item is the
staging human-check set (F1), so **#151 stays OPEN** pending TC1 to TC6 and the cutover runbook.

---

# RE-VERIFY — independent fresh session, 2026-11-06

**Verdict: PASS WITH FLAGS.** This confirms the 2026-11-05 verdict above. A second independent verifier
re-ran the full prompt in a fresh session. No source file changed permanently. Every discrimination
mutation was restored by `git checkout HEAD -- <path>`. Working tree clean at the end, `HEAD` at
`c109212`.

**Wave base:** `9b37f0b`. **Wave commits since base:** 5 (`c7d535c` docs, `cd44fed` feat, `24e611a`
feat, `f50a61f` docs, `c109212` docs). Only `cd44fed` and `24e611a` change `src`/`drizzle`.
**Branch:** `feat/151-connect-direct-charges`.

**Source identical to the originally-verified tip.** Between `f50a61f` (original VERIFY) and `c109212`,
the only non-doc change is `src/lib/tier-pricing.ts` (+5 lines), a RETRO docblock stating the UC-8 fee
model — comment only, no executable change. The original green therefore carries; every gate, check and
mutation was re-run anyway.

**Test database isolation confirmed before any write.** `.env.test.local` host (`ep-winter-bonus-abqpcqv2`)
differs from `.env.local` host (`ep-jolly-sun-ab0x2lpf-pooler`).

## Gates

| # | Gate | Result |
|---|------|--------|
| 1 | `pnpm check` | **PASS.** 0 errors. Exactly the 2 expected warnings — `services/actions.ts` and `messages.ts`, both `import/order`, pre-existing. |
| 2 | `BASE=9b37f0b pnpm blocklist` | **PASS.** 5 commits checked (one more than the original run, the extra being docs commit `c109212`). No `--color-` or `var(--color-` token in the `src` diff. |
| 3 | `pnpm test:anchored` | **PASS.** 12 files, 87 tests. |
| 4 | AC-56 to AC-70 | **PASS.** Each registry command exits 0 and selects one test. |

Gate 4 selection re-confirmed empirically: `uc-8-connect-direct-charges.test.tsx` criteria report
`1 passed | 3 skipped`; `uc-8-connect-payments.test.ts` criteria report `1 passed | 10 skipped`. One test
per criterion, so the isolation invariant holds for UC-8.

## Adversarial checks

1. **Every Stripe call for a payment addresses the account (BR-3). PASS.** Thirteen call sites take a
   payment, PaymentIntent or charge id. Ten pass `paymentStripeOptions(payment)` or an equivalent
   `{ stripeAccount }`: `appointments.ts:1223` create; `stripe-refund.ts:80` retrieve and `:227` refund;
   `confirmation.ts:386` refund; `cancel/route.ts:162` retrieve, `:209` cancel, `:226` retrieve;
   `connect-webhook/route.ts:486` sweep cancel (account from the pending list, built from the payment row);
   `bookings/[bookingId]/route.ts:98` resume retrieve; `reconcile/route.ts:62` retrieve. Three carry no
   account and all are correct, because the payment lives on the platform (BR-4): `stripe-refund.ts:207`
   and `:255` sit inside the `!isDirectCharge` branch (the `:255` fallback is gated on `usedConnect`, which
   requires `!isDirectCharge`), and `stripe-utils.ts:35` is pre-wave `transfer.*` handling, unchanged by the
   wave — a direct charge creates no platform transfer, so this path never serves a connected payment.
2. **A paid direct deposit reaches `booked` with no `transfer_data`. PASS.** The Connect route verifies the
   signature, dedups on `processedStripeEvents`, then routes `payment_intent.succeeded` through
   `isPaymentIntentEvent` to `applyPaymentIntentEvent` → `handlePaymentIntent`, which finds the payment by
   PaymentIntent id and sets the appointment `booked`. No step on that path reads `transfer_data`; it
   appears only in the suspended-shop guard, which reads `event.account` first and uses
   `transfer_data.destination` only as a legacy fallback, after `booked` is set.
3. **A null-account payment follows the pre-wave refund logic, including the reverse-transfer fallback.
   PASS.** The `9b37f0b..HEAD` diff of `stripe-refund.ts` shows the `!isDirectCharge` branch keeps the
   pre-wave path: retrieve the PaymentIntent, detect `transfer_data.destination`, set `reverse_transfer`
   plus `refund_application_fee`, and keep the ungated reverse-transfer fallback. The only null-path
   additions spread `paymentStripeOptions`, which returns `{}` for a null account, so platform behaviour is
   unchanged.
4. **The migration is additive and replays nothing. PASS.** `0051_payment_stripe_account_id.sql` is one
   statement — `ALTER TABLE "payments" ADD COLUMN "stripe_account_id" text;` — nullable, no default, no
   rewrite. `_journal.json` appends only idx 49; the diff touches no existing entry. `0049_snapshot.json`
   is a new file (drizzle names snapshots by journal idx, so idx 49 → `0049`). Git status: both new files
   added, journal modified by append only.
5. **A `charge.refunded` from a ShowUp refund cannot corrupt state, in either arrival order. PASS.** The
   branch finds the payment by PaymentIntent id, no-ops when `refundedAmountCents` already equals
   `charge.amount_refunded` (BR-9), and never writes `appointments.status` (D6). ShowUp-refund-first: the
   full amount is already persisted, so the later event equals it and is a no-op. Event-first: the event
   sets `refundedAmountCents` and, on a full refund, `financialOutcome = refunded`, leaving `stripeRefundId`
   null; a later ShowUp cancel does not early-return, reaches Stripe, and resolves the full case through the
   already-refunded path, while a remaining-amount mismatch surfaces as an error. Replay is also blocked by
   the `processedStripeEvents` dedup.
6. **Each merchant-facing money string carries BR-7. PASS.** Three disclosures name Stripe's processing
   fee: `payment-card.tsx` "Your payout before Stripe&apos;s fee" (the one payout figure);
   `stripe-connect-card.tsx` StartView "A 50p platform fee applies per booking deposit. Stripe&apos;s
   processing fee also applies."; ConnectedView "50p per booking deposit, plus Stripe&apos;s processing
   fee". Other `payout` strings are status text, not figures.

Supporting: `accounts.create` carries no top-level `type` — `controller.losses.payments: "stripe"`,
`fees.payer: "account"`, `stripe_dashboard.type: "full"`, `requirement_collection: "stripe"`, with
`card_payments` and `transfers` requested (AC-56, BR-1). No `createLoginLink` call remains in `src/` except
the test mock that asserts it is **not** called. `STRIPE_DASHBOARD_URL` backs the dashboard route, the
create-account complete branch and the dispute email (AC-57, AC-70).

## Discrimination

Each mutation failed the expected criterion and restored clean (`git status` empty after each).

| Mutation | Criteria that failed | Criteria that held |
|----------|----------------------|--------------------|
| `paymentStripeOptions` returns `{}` always | AC-59, AC-66, AC-68 | AC-60 (reads the persisted column, not the helper) |
| Add `transfer_data` back to the PI params | AC-59 | AC-60 |
| Remove the `isPaymentIntentEvent` branch | AC-63, AC-64, AC-65 | — |
| Remove `refund_application_fee` from the direct refund branch | AC-66 | AC-67 (null-account path) |

Each criterion walks its own defect path; none is vacuous.

## Flags (unchanged from the original VERIFY)

- **F1 (BLOCKED, not a defect): TC1 to TC6 did not run.** They need the staging preview, the #151
  platform's test keys and the runbook's Connect webhook events. A code-verify session cannot onboard a
  real merchant or take a real charge. **#151 stays OPEN** until the owner runs them and completes the
  cutover runbook.
- **F2 (observation, not a defect): deposit routing on an incomplete account.** `createAppointment` routes
  a deposit to the platform with no fee when a shop has a `stripeAccountId` but `stripeOnboardingStatus` is
  not `complete`. This guards against charging an account that cannot yet accept charges.
- **F3 (documented intent): external refund leaves `stripeRefundId` null.** The `charge.refunded` event
  carries no refund id, so the field stays null; a later ShowUp cancel resolves the full case through the
  already-refunded path.

## Re-verify verdict

**PASS WITH FLAGS.** Four gates green, fifteen criteria exit 0 and isolate, six adversarial checks hold,
and all four discrimination mutations fail the right criteria and restore clean. The result reproduces the
2026-11-05 VERIFY on byte-identical source (bar one comment). The only open item is the staging
human-check set (F1), so **#151 stays OPEN** pending TC1 to TC6 and the cutover runbook.

---

# RE-VERIFY FOR V4 (AC-71) — independent fresh session, 2026-11-06

**Verdict: PASS WITH FLAGS.** This covers the V4 slice (BR-10, AC-71), the fix for VERIFY flag F2. An
independent verifier ran the gates, AC-56 to AC-71, and the V4 discrimination check in a fresh session.
No source file changed permanently. The one discrimination mutation was restored by
`git checkout HEAD -- <path>`. Working tree clean at the end, `HEAD` at `e75b72b`.

**Wave base:** `9b37f0b`. **Wave commits since base:** 7 (`c7d535c` docs, `cd44fed` feat, `24e611a` feat,
`f50a61f` docs, `c109212` docs, `383afa5` fix, `e75b72b` docs). The V4 increment since the prior re-verify
adds `383afa5` and `e75b72b`. Only `383afa5` touches `src`: a one-line change to
`src/app/api/bookings/create/route.ts`, plus the AC-71 test and docs. **Branch:**
`feat/151-connect-direct-charges`.

**Test database isolation confirmed before any write.** `.env.test.local` host (`ep-winter-bonus-abqpcqv2`)
differs from `.env.local` host (`ep-jolly-sun-ab0x2lpf-pooler`).

## Gates

| # | Gate | Result |
|---|------|--------|
| 1 | `pnpm check` | **PASS.** 0 errors. Exactly the 2 expected warnings — `services/actions.ts` and `messages.ts`, both `import/order`, pre-existing. |
| 2 | `BASE=9b37f0b pnpm blocklist` | **PASS.** 7 commits checked (two more than the prior re-verify: `383afa5` fix and `e75b72b` docs). No `--color-` or `var(--color-` token in the diff. |
| 3 | `pnpm test:anchored` | **PASS.** 12 files, 88 tests (one more than the prior 87; AC-71 adds it). `criteria-isolation` 11 tests. |
| 4 | AC-56 to AC-71 | **PASS.** Each registry command exits 0 and selects one test. |

### Gate 4 — each criterion command

Every command exits 0 and selects one test, with the rest of the file skipped. The payments file now holds
12 tests, so its criteria report `1 passed | 11 skipped` (one more skip than the prior re-verify). The
`.tsx` criteria report `1 passed | 3 skipped`.

| AC | File | Selection |
|----|------|-----------|
| AC-56 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-57 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-58 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-59 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-60 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-61 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-62 | uc-8-connect-direct-charges.test.tsx | 1 passed \| 3 skipped |
| AC-63 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-64 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-65 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-66 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-67 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-68 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-69 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-70 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |
| AC-71 | uc-8-connect-payments.test.ts | 1 passed \| 11 skipped |

## V4 discrimination check

**Mutation: remove `paymentsEnabled` from `src/app/api/bookings/create/route.ts`. AC-71 FAILS as expected.**
With the line gone, `createAppointment` falls back to its `?? true` default, so the public route takes a
deposit for a shop whose Connect status is not complete. AC-71 failed with exit 1 and
`AssertionError: expected true to be false`, the message the V4 plan predicts. The file was restored by
`git checkout HEAD -- src/app/api/bookings/create/route.ts`; `git status` empty after. AC-71 then passed
again (exit 0, `1 passed | 11 skipped`). The criterion walks the V4 defect path and is not vacuous.

## `createAppointment` callers derive `paymentsEnabled` (BR-10, invariant 16)

Every production caller passes `paymentsEnabled: shop.stripeOnboardingStatus === "complete"`. The default
in `appointments.ts:846` is `?? true`, guarded by the TRIPWIRE comment at `:842`, so a caller that omits
the field would charge an incomplete account. All four production callers derive it:

| Caller | Line | Derives `paymentsEnabled` |
|--------|------|---------------------------|
| `src/app/api/bookings/create/route.ts` | 195 | ✅ V4 fix |
| `src/app/api/appointments/route.ts` | 98 | ✅ |
| `src/lib/slot-recovery.ts` (slot_recovery) | ~755 | ✅ |
| `src/lib/slot-recovery.ts` (sooner_swap) | ~986 | ✅ |

The remaining `createAppointment` call sites all sit under `src/**/__tests__/` or `*.test.ts`. They are
test fixtures that exercise the `?? true` default deliberately and route no live deposit, so they are out of
scope for BR-10. `appointments.ts:1015` is a comment, not a call.

## Flags

- **F1 (BLOCKED, not a defect): TC1 to TC6 did not run.** They need the staging preview, the #151
  platform's test keys and the runbook's Connect webhook events. A code-verify session cannot onboard a
  real merchant or take a real charge. **#151 stays OPEN** until the owner runs them and completes the
  cutover runbook.
- **F2 RESOLVED by V4.** The original VERIFY flagged that the public booking route did not gate deposits on
  Connect status. BR-10 and AC-71 now close that gap, and the discrimination check proves the guard is
  live. F2 is no longer open.
- **F3 (documented intent, unchanged): external refund leaves `stripeRefundId` null.** The `charge.refunded`
  event carries no refund id, so the field stays null; a later ShowUp cancel resolves the full case through
  the already-refunded path.

## V4 re-verify verdict

**PASS WITH FLAGS.** Four gates green, sixteen criteria (AC-56 to AC-71) exit 0 and isolate, the V4
discrimination mutation fails AC-71 and restores clean, and all four production `createAppointment` callers
derive `paymentsEnabled`. V4 closes VERIFY flag F2 (BR-10, AC-71). The only open item is the staging
human-check set (F1), so **#151 stays OPEN** pending TC1 to TC6 and the cutover runbook.
