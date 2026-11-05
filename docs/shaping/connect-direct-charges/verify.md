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
