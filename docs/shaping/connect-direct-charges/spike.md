# Spike — Connect direct charges + Accounts v2 (#151)

### Context
The platform is configured for direct charges + Stripe-managed risk (Accounts v2), but the app uses legacy
Express + destination charges. Before detailing Shape A, we must learn the current integration end-to-end
and the exact target mechanics, verified against the installed Stripe SDK (per AGENTS.md: read the installed
package, not memory) and the Claude/Stripe docs.

### Goal
Describe concretely how the app creates accounts, charges deposits, refunds, handles disputes and payouts
today, and what each must become under direct charges + Accounts v2 — including whether existing
destination-charge accounts can coexist with new direct-charge accounts.

### Questions

| # | Question |
|---|----------|
| **S1** | Installed `stripe` SDK version + API version pinned in `getStripeClient()`? Does it support Accounts v2 / the `controller`/`losses_collector` shape? |
| **S2** | Exact current account-creation call and onboarding flow (`src/app/api/settings/stripe-connect/*`): account links, refresh/return URLs, status transitions to `complete`. |
| **S3** | Target Accounts v2 creation shape for GB Express with `losses_collector: "stripe"` + `card_payments` — the precise params that replace `type: "express"`. |
| **S4** | Current booking-charge call in `src/lib/queries/appointments.ts`: `on_behalf_of`, `transfer_data[destination]`, `application_fee_amount` (50p), `receipt_email`. |
| **S5** | Direct-charge equivalent: PaymentIntent on the connected account (Stripe-Account header) with `application_fee_amount`; how the 50p platform fee is retained; where funds land. |
| **S6** | Refund path (`src/lib/stripe-refund.ts`): `reverse_transfer` + `refund_application_fee` today → equivalent on a direct charge (refund on the connected account; fee handling). |
| **S7** | Disputes: `connect-webhook` handling (`charge.dispute.*`) — does attribution/liability change under direct charges + managed risk? |
| **S8** | Payouts: any code impact, or Stripe-managed on the connected account? |
| **S9** | **Coexistence (R2):** can existing destination-charge Express accounts keep taking destination charges while new accounts use direct charges, or must existing shops be migrated? What distinguishes them at charge time? |
| **S10** | Minimal cutover: can new behaviour be gated (feature flag / per-account) for a low-blast-radius rollout (R8)? |

### Acceptance
Complete when we can describe, for each of account-creation, deposit-charge, refund, dispute and payout:
the current mechanism, the direct-charges + Accounts v2 equivalent (verified against the installed SDK), and
whether old and new connected accounts can coexist — enough to detail Shape A's parts and run a real fit check.

---

## Findings (2026-11-05)

**Evidence labels.** `SDK` = installed `stripe@16.12.0` types. `CODE` = this repo. `DOCS` = docs.stripe.com, read
2026-11-05. `PROBE` = test-mode call with the installed SDK at API `2024-06-20`. All probe accounts were deleted.

**Limit on all PROBE evidence.** The `.env` key belongs to platform `acct_1Sy8cYPcJzyWuu2N` ("Astro sandbox").
On that platform, legacy `type: "express"` is accepted, so #151 does not reproduce there. Probe P0 repeated the
key calls on the platform that raised #151 and closed this gap for account creation, direct PI and onboarding link.

| # | Finding | Evidence |
|---|---------|----------|
| **S1** | SDK 16.12.0, pinned API `2024-06-20`. The SDK has no `v2` resources and no `rawRequest`. It does type v1 `controller.losses.payments: "stripe"`, `controller.fees.payer: "account"` and `controller.stripe_dashboard.type: "express" \| "full" \| "none"`. The latest SDK (23.1.0) has `v2.core.accounts`, but it is a seven-major jump. | SDK, npm |
| **S2** | `create-account` creates the account, stores `pending`, then creates an `account_onboarding` link. `refresh` makes a new link. `status` and `account.updated` promote to `complete` on `charges_enabled` and `details_submitted`. `createLoginLink` has three sites: `create-account:31`, `dashboard:30`, `connect-webhook:485`. | CODE |
| **S3** | Managed risk accepts two forms. DOCS: "If you use Accounts v1, set `controller.losses.payments` to `stripe`." This means Accounts v2 is not the only route. Accepted shape: `controller: { losses: { payments: "stripe" }, fees: { payer: "account" }, stripe_dashboard: { type: "full" }, requirement_collection: "stripe" }`, with no `type`, and with `card_payments` + `transfers`. Omitting `transfers` fails ("card_payments without transfers"). `business_type`, `individual`, `business_profile` prefill are accepted. | DOCS, PROBE |
| **S3a** | Express + managed risk is public preview. At the pinned version it fails. At `2026-10-28.preview` it succeeds. Owner chose full dashboard. | DOCS, PROBE |
| **S3b** | On a full-dashboard account: `account_onboarding` link succeeds, `account_update` link fails, `createLoginLink` fails. | PROBE |
| **S4** | Booking charge: `appointments.ts:1214-1225` sets `transfer_data`, `application_fee_amount` 50 and `on_behalf_of` when the shop is `complete`. It removes the fee at or under 50p. `buildConnectPaymentMetadata` reads `transfer_data`. `payments.metadata.connectedAccountId` drives `isConnectPayment` on the appointment page. No `receipt_email` is set, despite the question's wording. | CODE |
| **S5** | Direct PI with `{ stripeAccount }` and `application_fee_amount: 50` succeeds and returns a client secret. `transfer_data` and `on_behalf_of` are null. Platform balance gains the fee. Client must call `loadStripe(key, { stripeAccount })` (`@stripe/stripe-js` 4.10 types it). Today the form uses one singleton with no account. | PROBE, DOCS, CODE |
| **S5a** | **Fee shift.** `fees.payer: "application"` fails on a full dashboard, so the merchant pays Stripe's processing fee. The platform nets the 50p. `resolvePayoutDisplay` shows "Your payout" as deposit minus 50p, which becomes an overstatement. | PROBE, DOCS, CODE |
| **S5b** | **Every PaymentIntent call needs the account.** Retrieve without the header returns `resource_missing`. With the header, retrieve and cancel succeed. Sites: `bookings/[bookingId]:96`, `manage cancel:161,202,215`, `reconcile:61`, `stripe-refund:78,200,217,244`, `confirmation:385`, `connect-webhook:428`. | PROBE, CODE |
| **S5c** | **`payment_intent.*` moves.** Direct-charge events go to Connect webhook endpoints, per DOCS. Today only the platform route handles them, and the Connect route logs them as unexpected. Without a change, no paid direct booking leaves `pending`. Owner must subscribe the Connect endpoints in test and live. | DOCS, CODE |
| **S6** | Refund: `refunds.create` with `{ stripeAccount }` and `refund_application_fee: true`. `reverse_transfer` does not apply. `confirmation.ts:385` sets neither Connect flag today. Stripe keeps its processing fee on refund (`current-issues.md`), and the merchant now bears it. Refund against a low merchant balance is not stated in DOCS: test it. | DOCS, CODE |
| **S6a** | Full dashboard lets a merchant refund in Stripe directly. Nothing handles `charge.refunded` today, so ShowUp would keep showing "paid". | DOCS, CODE |
| **S7** | Connect route handles `charge.dispute.*` and maps by `payment_intent`. That mapping still works. DOCS: Stripe debits the connected account first, and the losses collector carries an unrecoverable amount. The dispute email calls `createLoginLink`, which fails on full and falls through to a plain link. | DOCS, CODE |
| **S8** | Payouts: Stripe pays the connected balance. No code change. `payouts_enabled` read still works. `transferHeld` and `resolveTransferContext` were built for transfers. The suspended guard reads `intent.transfer_data.destination`, which is null on a direct charge, so it must read `event.account`. | CODE |
| **S9** | Coexistence: not needed for charging (owner: R2). Old payments have no recorded account, so calls without the header reach them on the platform. Shops holding a legacy `acct_` id must be reset before cutover. DOCS advise against direct charges on legacy Express accounts. | DOCS, CODE |
| **S10** | Owner chose single cutover. A flag cannot restore onboarding, because legacy creation already fails on the blocked platform. | Owner, issue #151 |

### Probe results

| Probe | Call | Result |
|-------|------|--------|
| P1 | `type: "express"` | Accepted on the sandbox. **Rejected on the #151 platform, per its log.** |
| P2 | Controller full, `card_payments` only | Rejected: needs `transfers` |
| P3 | Controller full, `card_payments` + `transfers` | **Accepted.** Reads back `type: "standard"`, `losses: stripe`, `fees: account` |
| P4 | `fees.payer: "application"` on full | Rejected |
| P5, P6 | Express at pinned, at preview | Rejected, accepted |
| P8, P9, P10 | Onboarding link, update link, login link | Accepted, rejected, rejected |
| P12 to P15 | Direct PI with fee; retrieve without header; retrieve and cancel with header | Accepted; `resource_missing`; accepted |

### Probe P0 — the #151 platform (owner-run, 2026-11-05)

Platform `acct_1Sy8cRBhS78eeISH` ("Astro"), test mode, installed SDK, API `2024-06-20`.

| Call | Result |
|------|--------|
| `type: "express"` | **Rejected with the #151 error.** The defect reproduces. |
| Controller full, `card_payments` + `transfers` | **Accepted**: `type=standard`, `losses=stripe` |
| Direct PI with 50p fee, then cancel, with header | Accepted |
| `account_onboarding` link | Accepted |

A1-A is selected. No SDK upgrade or Accounts v2 call is needed. Live mode is not probed: TC6 covers it.

### Open: not yet proven

| # | Gap | How to close |
|---|-----|--------------|
| P17 | Card payment to success, Connect webhook delivery, 50p arriving in platform balance | Staging TC2 (needs an onboarded account) |
| P18 | Refund with fee return; refund against a low balance | Staging TC3 |
| P19 | Dispute test card through the Connect route | Staging TC4 |
