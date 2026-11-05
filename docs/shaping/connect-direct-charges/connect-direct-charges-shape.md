# Shaping — Stripe Connect: direct charges + managed risk (#151)

**Status:** **shape:approved 2026-11-05 (owner).** Shape A, A1-A. Fit check passes. IMPLEMENTED 2026-11-05 on
`feat/151-connect-direct-charges`. **VERIFY PASS WITH FLAGS + DRIFT AUDIT + RETRO applied 2026-11-05.** TC1 to
TC6 BLOCKED on staging; #151 stays OPEN. Verify report: `verify.md`. Drift:
`docs/signals/drift/connect-direct-charges-wave-1.md`.

**Rigor:** spec-anchored (payment state, payouts). **Use case:** [UC-8](../../use-cases/UC-8-connect-direct-charges.md).
**Spike:** [spike.md](./spike.md). **Plans:** [V1](./V1-plan.md), [V2](./V2-plan.md), [V3](./V3-plan.md).

## Source

- GitHub issue **#151** (root cause + evidence). Stripe error on `POST /api/settings/stripe-connect/create-account`:
  > You tried to create an Accounts v1 connected account using the legacy `type` field with your platform
  > as the losses collector. Use Accounts v2, remove `type`, and set `losses_collector` to `stripe`.
- Stripe → Connect → Platform setup (test mode, **affects live too**): Business model **direct charges**;
  Negative balance liability **Stripe is responsible for losses** (`losses_collector: stripe`);
  `fees_collector: account`. Integration updates recommend moving destination charges + `on_behalf_of` → direct charges.

## Frame

### Problem
- A new merchant cannot complete Stripe Connect onboarding: `stripe.accounts.create({ type: "express" })` 500s
  because the platform is now configured for **direct charges + Stripe-managed risk**, which the
  app's legacy integration does not match.
- Confirmed to affect **live** mode → **launch blocker** (new real merchants cannot connect Stripe).
- The app's whole money path is built on the legacy model: Express accounts, **destination charges** with
  `on_behalf_of` + `transfer_data` + a 50p `application_fee`, and `reverse_transfer` refunds.

### Outcome
- A new merchant completes Connect onboarding and reaches "complete" under the platform's current
  (direct-charges + managed-risk) config, in **test and production**.
- Customer deposits are still collected with the platform's 50p fee retained; refunds, disputes and payouts
  still behave correctly.
- Payments already taken stay refundable.

## Requirements (R) — negotiated 2026-11-05

🟡 marks changes from the draft. The top level stays at nine, so new needs sit as sub-requirements.

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A new merchant completes Connect onboarding (create → onboard → `complete`) under direct-charges + managed-risk, in test and live | Core goal |
| 🟡 R0.1 | Merchant onboarding rests on a generally available Stripe configuration, not a preview API | Must-have |
| R1 | A customer booking still collects the deposit, with the platform's 50p fee retained | Must-have |
| 🟡 R1.1 | Money figures shown to the merchant do not overstate what they receive | Must-have |
| 🟡 R2 | Existing connected shops re-onboard under the new model, and payments already taken stay refundable and reconcilable | Must-have |
| R3 | Refunds still work under the new charge model (customer refunded; fee handling defined) | Must-have |
| 🟡 R3.1 | A refund the merchant issues outside ShowUp appears in ShowUp | Must-have |
| 🟡 R4 | Each dispute maps to its appointment, sets the financial outcome, notifies the owner, and resolves on close | Must-have |
| R5 | Payouts still reach the connected account | Must-have |
| R6 | No customer-facing regression in the booking/payment UX | Must-have |
| R7 | Verifiable in Stripe test mode on the staging preview (unblocks the #40/#41/#150 sweep) | Must-have |
| 🟡 R8 | Cutover is one release proven on staging, with additive schema and rollback by redeploy, and no feature flag | Must-have |

## Shapes (S)

### CURRENT — legacy destination-charge Express (what exists)
- `accounts.create({ type: "express", capabilities: { card_payments, transfers } })`.
- Booking charge: PaymentIntent on the platform with `on_behalf_of` + `transfer_data[destination]` + `application_fee_amount` (50p).
- Refund: `reverse_transfer: true` + `refund_application_fee: true` (`src/lib/stripe-refund.ts`). `confirmation.ts` sets neither.
- `payment_intent.*` handled by `/api/stripe/webhook`. `account.updated`, `transfer.*`, `charge.dispute.*` by `/api/stripe/connect-webhook`.
- Stripe fees: platform pays. Loss liability: connected account.

### 🟡 A — Migrate to direct charges + managed risk (SELECTED)

Parts are in Detail A. Summary:

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **A1** | **Account creation:** remove `type`, add managed-risk `controller`, full dashboard, keep `card_payments` + `transfers` | |
| A1-A | **Selected.** v1 `accounts.create` with `controller` on the installed SDK. P0 passed on the #151 platform. | |
| A1-B | Not selected. `v2.core.accounts.create` after upgrading the SDK. | |
| **A2** | **Dashboard access:** replace the three `createLoginLink` calls with `dashboard.stripe.com` | |
| **A3** | **Payment locator:** nullable `payments.stripe_account_id` + one helper giving Stripe request options. Null means the platform. | |
| **A4** | **Direct charge:** PI on the connected account with 50p fee, and the account recorded on the payment | |
| **A5** | **Payment form:** booking responses return the account; `loadStripe` is keyed by account | |
| **A6** | **Webhook move:** extract the `payment_intent.*` handling to a shared module and call it from the Connect route; suspended guard reads `event.account` | |
| **A7** | **Routed calls:** resume, cancel, reconcile, refund, expiry refund and suspension sweep all use A3; direct refund sets `refund_application_fee`; legacy branch stays | |
| **A8** | **External refund:** Connect route handles `charge.refunded` and records the refund | |
| **A9** | **Dispute link:** dispute email uses A2 | |
| **A10** | **Fee honesty:** payment card and Connect card state that Stripe's processing fee also applies | |
| **A11** | **Cutover runbook:** subscribe Connect endpoints to the new events in test and live; reset shops holding a legacy account id | |

### B — Revert the platform config (DEAD)
- Change the platform's Connect setup back to destination charges + connected-account loss liability.
- Owner ruled it out in #151: no self-serve toggle, and Stripe steers toward direct charges.
- 🟡 The sandbox accepting `type: "express"` does not reopen B. That sandbox is not the blocked platform.

## 🟡 Detail A: Concrete affordances

Tables only: the `/breadboarding` skill is not installed in this environment.

### UI affordances

| ID | Place | Affordance | Wires out |
|----|-------|------------|-----------|
| U1 | Settings / Payments | "Connect with Stripe" button | N1 |
| U2 | Settings / Payments | Stripe dashboard button | N2 |
| U3 | Settings / Payments | Fee note: 50p plus Stripe's processing fee (A10) | — |
| U4 | Appointment detail | Payment card: "Your payout" becomes a figure before Stripe's processing fee (A10) | — |
| U5 | Booking page | Stripe Payment Element, for the booking's account | N6 |

### Non-UI affordances

| ID | Affordance | Change | Wires out |
|----|------------|--------|-----------|
| N1 | `create-account` route | A1. Already-complete branch returns the N2 URL. | Stripe, `shops` |
| N2 | `stripeDashboardUrl` constant | A2. Used by `dashboard` route, N1 and the dispute email. | — |
| N3 | `payments.stripe_account_id` | A3. New nullable column. | — |
| N4 | `paymentStripeOptions(payment)` | A3. Returns `{ stripeAccount }`, or nothing when N3 is null. | N3 |
| N5 | `createAppointment` | A4. Direct PI, write N3, metadata from the account, return `stripeAccountId`. Keeps the at-or-under-50p rule. | Stripe, N3 |
| N6 | `bookings/create`, `appointments`, `bookings/[bookingId]` | A5. Return `stripeAccountId`. `[bookingId]` retrieves through N4. | N4, U5 |
| N7 | `payment-intent-events` module | A6. Shared PI handling and post-commit side effects. | `appointments`, SMS, email, calendar, offer loop |
| N8 | `/api/stripe/webhook` | A6. Calls N7. Stays for old platform payments. | N7 |
| N9 | `/api/stripe/connect-webhook` | A6, A8, A9. Adds `payment_intent.*` and `charge.refunded`. Sweep cancel uses N4. | N7, N4, `payments` |
| N10 | `stripe-refund`, `confirmation` | A7. Direct: N4 + `refund_application_fee`, no `reverse_transfer`. Null N3: today's logic. | Stripe, N4 |
| N11 | `manage cancel`, `reconcile` | A7. Retrieve and cancel through N4. | Stripe, N4 |

## Fit Check: R × A

| Req | Requirement | Status | A |
|-----|-------------|--------|---|
| R0 | A new merchant completes Connect onboarding (create → onboard → `complete`) under direct-charges + managed-risk, in test and live | Core goal | ✅ |
| R0.1 | Merchant onboarding rests on a generally available Stripe configuration, not a preview API | Must-have | ✅ |
| R1 | A customer booking still collects the deposit, with the platform's 50p fee retained | Must-have | ✅ |
| R1.1 | Money figures shown to the merchant do not overstate what they receive | Must-have | ✅ |
| R2 | Existing connected shops re-onboard under the new model, and payments already taken stay refundable and reconcilable | Must-have | ✅ |
| R3 | Refunds still work under the new charge model (customer refunded; fee handling defined) | Must-have | ✅ |
| R3.1 | A refund the merchant issues outside ShowUp appears in ShowUp | Must-have | ✅ |
| R4 | Each dispute maps to its appointment, sets the financial outcome, notifies the owner, and resolves on close | Must-have | ✅ |
| R5 | Payouts still reach the connected account | Must-have | ✅ |
| R6 | No customer-facing regression in the booking/payment UX | Must-have | ✅ |
| R7 | Verifiable in Stripe test mode on the staging preview (unblocks the #40/#41/#150 sweep) | Must-have | ✅ |
| R8 | Cutover is one release proven on staging, with additive schema and rollback by redeploy, and no feature flag | Must-have | ✅ |

**Notes:**
- R0 passes on P0: the #151 platform (`acct_1Sy8cRBhS78eeISH`, test mode) rejected `type: "express"` and accepted the A1-A shape, a direct PI with fee, and an onboarding link. Staging TC1 proves onboarding to `complete`, and TC6 proves live.
- R1, R3 and R4 pass on known mechanisms. Staging TC2 to TC4 prove them end to end.

## Decisions

| # | Decision | Answer |
|---|----------|--------|
| D1 | R2 existing shops | Re-onboard; keep old refunds (owner, 2026-11-05) |
| D2 | R4 disputes | Must-have: attribute and notify (owner, 2026-11-05) |
| D3 | R8 rollout | Single cutover, staging-proven (owner, 2026-11-05) |
| D4 | Dashboard | Full, generally available (owner, 2026-11-05) |
| D5 | Merchant pays Stripe's processing fee, including on a refunded deposit. Full dashboard forces this (P4). | Accepted (owner, 2026-11-05) |
| D6 | External refund updates the payment record and financial outcome, and leaves the appointment status unchanged | Accepted (owner, 2026-11-05) |
