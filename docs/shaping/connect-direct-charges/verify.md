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

# RE-VERIFY FOR V5 (AC-72, #163) — independent fresh session, 2026-11-13

**Verdict: PASS WITH FLAGS — V5 code verified; AC-59 to AC-71 BLOCKED on network, not failed.** This
covers the V5 slice (BR-11, AC-72), the shop name on card statements. An independent verifier ran the
gates, AC-56 to AC-72, and two discrimination mutations in a fresh session. No source file changed
permanently. Both mutations were restored by `git checkout HEAD -- <path>`, and the restored file is
byte-identical (md5 `058b71e34e87913e2964d7880f088f9b` before and after). Working tree clean at the end,
`HEAD` at `84f84e7`.

**Wave base:** `9b37f0b`, as the contract names. **Wave commits since base:** 12. The V5 increment since
the V4 re-verify (`e75b72b`) adds `e5c9d15`, `a8860cd`, `f81fdfd`, `c054b70` and `84f84e7`. Only `c054b70`
touches source: two lines in `src/app/api/settings/stripe-connect/create-account/route.ts` and eleven in
`tests/anchored/uc-8-connect-direct-charges.test.tsx`. Every other path is docs. **Branch:**
`feat/151-connect-direct-charges`.

**Staged-path scope (rule 15).** The V5 plan names three files to modify. The source and test diff since
`e75b72b` touches exactly two of them plus `docs/context/anchored-criteria.md`. No source file changed
outside the plan.

**Test database isolation confirmed before any write.** `.env.test.local` host (`ep-winter-bonus-abqpcqv2`)
differs from `.env.local` host (`ep-jolly-sun-ab0x2lpf-pooler`).

## Network blocker (stated by the verify prompt, confirmed here)

This session's egress blocks TCP 5432. Probes: `ep-winter-bonus-abqpcqv2...:5432` times out and
`ep-jolly-sun-ab0x2lpf-pooler...:5432` is refused, while the same host answers on 443 and `github.com:22`
connects. The filtering is port-selective, not host-specific, and a verifier cannot change it. Every
DB-backed suite therefore fails inside its `beforeEach` fixture seed (`db.insert(user)` at
`uc-8-connect-payments.test.ts:128`) with `ETIMEDOUT` on IPv4 and `ENETUNREACH` on IPv6. **No log in the
blocked set contains an `AssertionError`** — the test bodies never ran. These criteria are BLOCKED, not
FAILED.

## Gates

| # | Gate | Result |
|---|------|--------|
| 1 | `pnpm check` | **PASS.** 0 errors. Exactly the 2 expected warnings — `services/actions.ts:9` and `messages.ts:12`, both `import/order`, pre-existing. |
| 2 | `BASE=9b37f0b pnpm blocklist` | **PASS.** 12 commits checked (five more than the V4 re-verify). No `--color-` or `var(--color-` token in the diff. |
| 3 | `pnpm test:anchored` | **PARTIAL — BLOCKED.** 12 files, 89 tests (one more than V4's 88; AC-72 adds it). 69 passed, 20 failed, all 20 on TCP 5432 egress in three DB-backed files: `uc-4-jobs-history-floor` (4), `uc-5-welcome-activation` (4), `uc-8-connect-payments` (12). `criteria-isolation` 11/11. |
| 4 | AC-56 to AC-72 | **5 PASS, 12 BLOCKED.** The five jsdom criteria exit 0 and select one test. The twelve DB-backed criteria exit 1 on the connection, with no assertion reached. |

### Gate 4 — each criterion command

The `.tsx` file now holds 5 tests, so each of its criteria reports `1 passed | 4 skipped` — one skip more
than the V4 re-verify, consistent with AC-72 being added. Selection is still exactly one test per
criterion, so no command became vacuous.

| AC | File | Exit | Selection |
|----|------|------|-----------|
| AC-56 | uc-8-connect-direct-charges.test.tsx | 0 | 1 passed \| 4 skipped |
| AC-57 | uc-8-connect-direct-charges.test.tsx | 0 | 1 passed \| 4 skipped |
| AC-58 | uc-8-connect-direct-charges.test.tsx | 0 | 1 passed \| 4 skipped |
| AC-62 | uc-8-connect-direct-charges.test.tsx | 0 | 1 passed \| 4 skipped |
| **AC-72** | uc-8-connect-direct-charges.test.tsx | **0** | **1 passed \| 4 skipped** |
| AC-59 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress, `1 failed \| 11 skipped` |
| AC-60 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-61 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-63 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-64 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-65 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-66 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-67 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-68 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-69 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-70 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |
| AC-71 | uc-8-connect-payments.test.ts | 1 | BLOCKED — 5432 egress |

**Mitigation, not evidence.** AC-59 to AC-71 all exited 0 at the V4 re-verify on `e75b72b`. The V5
increment adds two lines to a Connect onboarding route and touches no file on the payment, refund,
webhook or booking path. The blocked criteria cannot have regressed through this diff, but this session
did not re-run them, so they stay BLOCKED and the V5 verdict carries flag F4.

## V5 discrimination check

**Mutation 1 — remove `name: shop.name` from `create-account/route.ts:61`. AC-72 FAILS as expected.**
Exit 1, `AssertionError: expected undefined to be 'Bob's Barbers'`. With the field gone, `accounts.create`
sends no business name, and Stripe would derive the statement descriptor from `business_profile.url` — the
platform domain, the exact defect BR-11 names.

**Mutation 2 — replace `shop.name` with `shop.slug` on the same line. AC-72 FAILS as expected.**
Exit 1, `AssertionError: expected 'trimz' to be 'Bob's Barbers'`. The verifier added this second mutation
because the AC-72 assertion compares a literal to a literal, so the first mutation alone does not prove
the criterion pins the shop's *name* rather than any shop string. It does: a neighbouring field on the
same record fails it.

Both files restored by `git checkout HEAD -- src/app/api/settings/stripe-connect/create-account/route.ts`.
`md5sum` matches the pre-mutation value, `git status` empty, `HEAD` unmoved. AC-72 then passed again
(exit 0, `1 passed | 4 skipped`). The criterion walks the V5 defect path and is not vacuous.

## BR-11 adversarial sweep

1. **One creation path only.** `grep` for `accounts.create` across `src/` returns a single call site,
   `create-account/route.ts:38`. No `accounts.update` call exists, so nothing overwrites
   `business_profile` after creation. BR-11's "every new connected account" therefore holds by
   construction, not by convention.
2. **No raw descriptor is set.** `grep` for `statement_descriptor` across `src/` returns nothing. The
   implementation follows the V5 plan's rule: let Stripe derive the descriptor rather than send a value
   Stripe can reject.
3. **`shop.name` is never null.** `shops.name` is `text("name").notNull()` in `src/lib/schema.ts`, so the
   field always sends a string.
4. **`criteria-isolation` covers the new row.** The guard parses the `.tsx` file and resolves 5 AC
   identifiers to one test each (11/11 pass). AC-72's `describe` block is `onboarding under managed risk`,
   which carries no AC identifier, as the V5 plan required.
5. **Registry matches the use case.** `docs/context/anchored-criteria.md:140` carries the AC-72 row with
   the same criterion text and command as the UC-8 table.

## Flags

- **F1 (BLOCKED, not a defect): TC6 did not run.** TC1 to TC5 passed on staging 2026-11-12 (#152 to #156
  closed). TC6 needs one live-mode onboarding, and the V5 plan folds the statement-descriptor check into
  it: after the first real deposit, confirm the charge's `calculated_statement_descriptor` names the shop.
  A code-verify session cannot onboard a live merchant. **#151 stays OPEN** until the owner runs TC6 and
  completes the cutover runbook.
- **F2 RESOLVED by V4** (unchanged). BR-10 and AC-71 closed the public-route deposit gate.
- **F3 (documented intent, unchanged): external refund leaves `stripeRefundId` null.**
- **F4 (NEW, environment): AC-59 to AC-71 BLOCKED on TCP 5432 egress.** Twelve of the seventeen criteria
  could not run in this session. They were green at the V4 re-verify and the V5 diff does not reach their
  code paths, but no run in this session proves them. **Re-run the full `pnpm test:anchored` and AC-59 to
  AC-71 from a network that reaches Neon on 5432 before merging.** This is the one item that keeps the V5
  verdict short of a clean PASS.
- **F5 (NEW, residual gap in BR-11's intent): a 2-to-4 character shop name still yields the URL
  descriptor.** `src/app/app/actions.ts:24` validates `shopName` at `min(2)`, so ShowUp accepts names
  Stripe will not use as a descriptor source (the V5 plan probed `Hi` and `1234` and both fell back to the
  URL). For those shops the card statement still names the platform domain. BR-11 as written holds — the
  account does carry the shop's name in `business_profile.name` — and the failure postcondition survives
  on the words "in place of a usable shop name". The V5 plan declares these names out of scope. Flagging
  it because nothing warns the merchant, and because ShowUp's own floor (2) sits below Stripe's (5). A
  one-line onboarding hint, or a `min(5)` on `shopName`, would close it; that is an owner decision, not a
  V5 defect.
- **F6 (NEW, cosmetic): the test file header is stale.** `tests/anchored/uc-8-connect-direct-charges.test.tsx:2`
  still reads "AC-56 to AC-70", and line 4 lists the jsdom criteria as "AC-56, AC-57, AC-58, AC-62" without
  AC-72. V5 added a test to the file and left the comment. No behaviour effect; a two-line docs fix.

## V5 re-verify verdict

**PASS WITH FLAGS.** The V5 slice itself verifies cleanly: AC-72 exits 0, selects one test, and fails
under both discrimination mutations — including the sharper one that proves it pins the shop's name rather
than any shop string. BR-11 holds by construction, because a single creation path sets
`business_profile.name` and nothing updates it afterwards, and the implementation sets no raw
`statement_descriptor`, as the plan required. Gates 1 and 2 are green, and gate 3 is green on every suite
this network can reach.

The verdict stops short of a clean PASS for one reason: **twelve of seventeen criteria (AC-59 to AC-71)
could not run** (F4). Before merge, re-run them from a network with 5432 egress. Two new non-blocking
flags are owner decisions, not defects (F5 short shop names, F6 stale comment). **#151 stays OPEN**
pending TC6 and the cutover runbook (F1).

## F4 follow-up — DB-backed criteria re-run, 2026-11-16

TCP 5432 to the Neon test host became reachable (`/dev/tcp` check: open). `pnpm test:anchored` was run at `0d497aa` with a clean working tree: **Test Files 12 passed (12), Tests 89 passed (89)**. This covers AC-59 to AC-71 plus UC-4 and UC-5, which F4 had blocked.

**Who ran it**: the implementing session, not an independent verifier. It is a plain run of the gate command with no judgement involved, but rule 1 prefers a fresh session. The owner may accept this run or ask a verifier to repeat it.

