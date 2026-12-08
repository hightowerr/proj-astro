# UC-10 — Merchant subscribes to ShowUp Pro and keeps the subscription current

**Rigor:** spec-anchored. **Issue:** #167. **Shaping:** [stripe-billing-shape.md](../shaping/stripe-billing/stripe-billing-shape.md).
**Status:** Approved (gates `shape:approved` 2026-12-03, V4 re-approved for the AC-106 EVOLUTION). Implemented, VERIFY PASS WITH FLAGS, RE-VERIFY PASS, DRIFT AUDIT and RETRO applied 2026-12-03. TC1 to TC5 owed. Shape A selected by the owner on 2026-12-02, with D1 "no VAT line", D2 "charge at
checkout", D3 "remove Polar code, keep the columns", D4 "cancel after about two weeks of retries", D5
"Upgrade link in this wave". The gate lines in `docs/loops/feature-loop-contract.md` are authoritative.

## Actors

- **Merchant**: the shop owner, signed in.
- **Stripe**: the payment provider. It hosts Checkout and the Billing portal, and sends subscription events.
- **System**: ShowUp.

## Scope

How a Merchant pays for ShowUp Pro, and how the shop's subscription status follows Stripe afterwards.
The two gates that read the status, `requireShopAuth` and `isBookingBlocked`, do not change.
Deposits (UC-8) do not change. Receipts and invoices are Stripe Billing's, so no ShowUp message covers them.

## Preconditions

- The Merchant is signed in and owns a shop.
- The monthly and annual Stripe Prices are set, which `checkEnv` enforces.

## Main Success Flow

1. Merchant opens the subscribe page and chooses the monthly or annual plan, at the price Stripe charges (BR-13).
2. System opens Stripe Checkout for that plan, for the shop's Stripe customer (BR-1, BR-2, BR-9).
3. Merchant pays with a card on Stripe Checkout.
4. Merchant returns from Stripe Checkout, and the System confirms the subscription with Stripe and records the
   shop as active (BR-3, BR-5).
5. System shows that the shop is live, with the next charge date, and the booking page takes bookings.

## Alternate Flows

- **1a. The shop is in its trial.** Merchant reaches the subscribe page from the dashboard Upgrade link. The
  page states that the charge is immediate. Resume at step 2.
- **1c. The shop is active or past due.** System opens the dashboard in place of the subscribe page (BR-11).
  The use case ends.
- **1b. The Merchant wants to update the card or cancel.** System opens the Stripe Billing portal for the
  shop's customer. The use case ends.
- **2a. The shop has no Billing Customer.** System creates one and stores it on the shop. Resume at step 2.
- **2b. The shop already holds a live subscription.** System opens the Stripe Billing portal in place of
  Checkout (BR-11). The use case ends.
- **3a. Merchant leaves Stripe Checkout without paying.** Stripe returns the Merchant to the subscribe page.
  The shop's status does not change. The use case ends.
- **4a. The event repeats an event the System already applied.** System ignores it. The use case ends.
- **4i. Stripe sends a subscription event, on return or at any later time.** System reads the subscription's
  current state from Stripe and records it (BR-3 to BR-6). Resume at step 5 when this is the first activation;
  otherwise the use case ends.
- **4b. An older event arrives after a newer one.** System records the current state from Stripe, which the
  newer event already wrote, so nothing changes. The use case ends.
- **4c. The event's customer matches no shop.** System logs a warning and records nothing. The use case ends.
- **4d. The event signature is invalid.** System refuses the event and records nothing. The use case ends.
- **4h. The event names a second subscription while the shop's stored subscription is still live.** System
  logs a warning and changes nothing (BR-11). The use case ends.
- **4e. A renewal payment fails, and Stripe reports the subscription past due.** System records `past_due`
  and sends the payment-failed email, which names the date the booking page pauses (BR-7, BR-8, BR-12).
  The use case ends.
- **4f. A retry succeeds, and Stripe reports the subscription active again.** System records `active` and
  sends the payment-recovered email (BR-8). The use case ends.
- **4g. The subscription ends, after retries fail or on cancel.** System records `canceled` and sends the
  subscription-ended email (BR-8). The booking page pauses. The use case ends.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | The System takes payment for ShowUp Pro only through Stripe Checkout on the platform account. |
| BR-2 | One shop has at most one Billing Customer, and every checkout for the shop reuses it. |
| BR-3 | The System maps Stripe statuses: `active` and `trialing` to `active`; `past_due` to `past_due`; `canceled`, `unpaid`, `incomplete_expired` and `paused` to `canceled`. `incomplete` changes nothing. |
| BR-4 | The System applies each Stripe event at most once. |
| BR-5 | The System records the subscription's current state from Stripe, never the state an event carries. |
| BR-6 | The System applies a subscription event only after it verifies the event signature. |
| BR-7 | A `past_due` shop keeps taking bookings. |
| BR-8 | A billing email sends after its status change commits, and at most once per change. |
| BR-9 | Checkout charges the first period at once, and Stripe creates no trial. |
| BR-10 | The System starts and runs with no Polar credential set. |
| BR-11 | A shop holds at most one live subscription. A live subscription is active, past due or incomplete. |
| BR-12 | Stripe Billing owns the retry window: two weeks, then it cancels the subscription. The System runs no timer of its own. |
| BR-13 | Every price a Merchant reads comes from the Stripe Price that Checkout charges. |
| BR-14 | An annual subscription is refundable in full within 14 days of payment. The owner refunds by hand. |
| BR-15 | A cancellation takes effect at the end of the paid period. A switch to annual applies at once; a switch to monthly applies at renewal. |

## Success Postconditions

- A merchant who has paid never sees the paywall, and the booking page never turns away a customer because of billing.
- The shop's status is `active`, and the shop holds its Billing Customer and subscription identifiers.
- Later Stripe events move the shop's status as BR-3 maps them, each once.

## Failure Postconditions

- An abandoned checkout leaves the shop's status and identifiers unchanged.
- A repeated, stale, unsigned or unmatched event changes no shop.
- A failed billing email does not roll back the status change.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.
Criteria marked DB run against the test database. Stripe calls run against a mocked client.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-90 | System opens a Stripe Checkout session in subscription mode for the chosen plan's Price. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-90"` |
| AC-91 | System creates one Stripe customer for a shop and reuses it on a second checkout. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-91"` |
| AC-92 | System creates the checkout session with no trial period. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-92"` |
| AC-93 | System records the shop as active when a verified event reports an active subscription. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-93"` |
| AC-94 | System maps every Stripe subscription status to the app status that BR-3 names. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-94"` |
| AC-95 | System ignores a subscription event whose id it already applied. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-95"` |
| AC-96 | System records the current state when an older event arrives after a newer one. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-96"` |
| AC-97 | System refuses a subscription event with an invalid signature. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-97"` |
| AC-98 | System changes no shop for an event whose customer matches no shop. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-98"` |
| AC-99 | System records past due and sends one payment-failed email naming the pause date. (DB) | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-99"` |
| AC-100 | System records active after past due and sends the payment-recovered email. (DB) | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-100"` |
| AC-101 | System records canceled and sends the subscription-ended email when the subscription ends. (DB) | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-101"` |
| AC-102 | System opens a Stripe Billing portal session for the shop's customer. | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-102"` |
| AC-103 | Merchant sees an Upgrade link on the dashboard while the shop is in its trial. | V3 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-103"` |
| AC-104 | Merchant in a trial sees immediate-charge copy, not trial-ended copy, on the subscribe page. | V3 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-104"` |
| AC-105 | System passes `checkEnv` in production with no Polar variable set. | V4 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-105"` |
| AC-106 | System source and tests import no Polar package or module. | V4 | `! grep -rE "@polar-sh|@/lib/polar" src tests package.json` |
| AC-107 | System sends an active or past-due shop from the subscribe page to the dashboard. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-107"` |
| AC-108 | System opens the Billing portal, not Checkout, when the shop already holds a live subscription. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-108"` |
| AC-109 | System changes no shop for an event naming a second subscription while the stored one is live. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-109"` |
| AC-110 | System records the shop active on return from Checkout before any webhook arrives. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-110"` |
| AC-111 | Merchant who pays during the trial sees the live screen on return, with no paywall in between. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-111"` |
| AC-112 | Merchant sees the Stripe Price's amount and currency on the subscribe page and the landing page. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-112"` |

No criterion covers step 3 or flow 3a: Stripe hosts both. Human check TC1 covers them.
Step 5 is AC-111, tested from the Merchant's side with no webhook delivered.
Step 4 on return is AC-110. Flow 4i is AC-93.
Flow 1b is AC-102. Flow 1c is AC-107. Flow 2a is AC-91. Flow 2b is AC-108. Flows 4a to 4d are AC-95 to AC-98.
Flow 4h is AC-109. Flow 4b is AC-96. AC-108 runs in V1 against a mocked portal call; V2 builds the portal action it reuses.

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | On staging in test mode, subscribe with card 4242. Time from pressing Pay to the live screen: under 5 seconds. Confirm the booking page takes a booking. Leave a second checkout unpaid and confirm nothing changes. Then open the subscribe page again and confirm it sends you to the dashboard. |
| TC2 | On staging, switch monthly to annual in the portal and confirm the prorated charge. Then use a Stripe test clock and a failing card to reach past due. Confirm the banner and the email, update the card in the portal, and confirm the recovered email. |
| TC3 | On staging, cancel in the portal. Confirm the booking page pauses and an existing appointment stays. Resubscribe and confirm the welcome-back copy and the active status. |
| TC4 | On production, subscribe once with a real card, confirm the live screen, and confirm the receipt email shows the trading name, contact address and no VAT number. Then refund the charge in Stripe. |
| TC5 | On staging, buy annual, request a refund within 14 days, refund it in Stripe, and confirm the shop moves to canceled. Confirm the pricing card states the 14-day guarantee. |
