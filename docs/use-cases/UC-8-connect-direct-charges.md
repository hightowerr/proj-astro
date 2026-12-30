# UC-8 — Merchant Connects Stripe and Takes Deposits by Direct Charge

**Rigor:** spec-anchored. **Issue:** #151. **Shaping:** [connect-direct-charges-shape.md](../shaping/connect-direct-charges/connect-direct-charges-shape.md).
**Status:** **shape:approved 2026-11-05 (owner).** Shape A, A1-A. Probe P0 passed. D5 and D6 accepted. IMPLEMENTED 2026-11-05 on `feat/151-connect-direct-charges` (V1 to V3). **VERIFY PASS WITH FLAGS 2026-11-05 (fresh session); DRIFT AUDIT (3 EVOLUTION, 0 SHORTCUT) + RETRO applied 2026-11-05.** TC1 to TC6 BLOCKED on staging, so **#151 stays OPEN** pending the owner's staging checks and cutover runbook.

**Spec EVOLUTION 2026-11-06 (owner approved):** BR-10 and AC-71 added after VERIFY flag F2. V4 re-verified PASS WITH FLAGS 2026-11-06.

**Spec EVOLUTION 2026-11-13 (owner: "do it at cutover", #163):** BR-11 and AC-72 added as slice V5. **V5 approved by the owner and implemented 2026-11-13. V5 re-verified PASS WITH FLAGS.**

**Spec EVOLUTION 2026-12-29 (#241, gates `shape:approved` 2026-12-29 by the owner):** step 6 reworded; flows 6a to 6d, BR-12 to BR-15, AC-132 to AC-140, TC7 and TC8 added. A payment no longer depends on the webhook alone.

**Spec EVOLUTION 2026-12-30 (#240, gate `shape:approved` 2026-12-30 by the owner):** BR-16, BR-17, AC-141 to AC-147 and TC9 added. Every amount shows its record's currency, from one owner.

**Merged and deployed 2026-11-19** (`56b31f9`, production `proj-astro-qmk1j7lja`). **TC6 PASS 2026-11-20/21 (owner, live, shop `kicksnare`).** **PRODUCTION-COMPLETE — #151 CLOSED 2026-11-21.**

## Actors

- **Merchant**: a shop owner who connects Stripe and receives deposits.
- **Customer**: a person who pays a deposit for a booking.
- **Stripe**: the payment provider, which holds the connected account and sends webhook events.
- **System**: ShowUp.

## Scope

Connected account creation, dashboard access, deposit charge, refund, dispute record and payout display.
Deposit amounts, cancellation policy and booking logic do not change.

## Preconditions

- The platform is set to direct charges with Stripe responsible for losses.
- The Connect webhook endpoint receives `payment_intent.*`, `charge.refunded`, `charge.dispute.*` and `account.updated`.

## Main Success Flow

1. Merchant starts Stripe Connect.
2. System creates a connected account with Stripe responsible for losses and a full dashboard, then opens hosted onboarding.
3. Merchant completes onboarding. System marks the shop complete.
4. Customer books. System creates the deposit on the connected account with a 50p application fee.
5. Customer pays through the payment form for that account.
6. System records the payment as soon as it learns of the success, from the webhook, from the Customer's page or from a sweep, then books the appointment and sends confirmations (BR-12).
7. Customer sees that the booking is confirmed and the deposit paid (BR-13).

## Alternate Flows

- **4a. Deposit is 50p or less.** System charges no application fee.
- **5a. Payment fails or is cancelled.** System applies today's failure handling and slot recovery.
- **6a. The success event never arrives.** The next sweep, on the Merchant's dashboard or the daily job, finds the payment pending past 10 minutes, asks Stripe, and records it. Resume at step 6 (BR-14).
- **6b. Stripe reports the payment still processing.** Customer sees that the payment is processing, not that it is paid. The use case continues when Stripe reports success (BR-13).
- **6c. ShowUp has not recorded the payment within 10 seconds of the Customer paying.** Customer sees that the payment was received and that a text will follow. A sweep completes step 6 (BR-13, BR-14).
- **6d. The payment succeeds after the booking was cancelled before capture.** System refunds the payment and leaves the booking cancelled (BR-15).
- **7a. Cancellation refund.** System refunds on the connected account and returns the application fee.
- **7b. Merchant refunds in Stripe.** System records the refund and leaves the appointment status unchanged.
- **7c. Dispute opens.** System marks the outcome disputed and emails the owner a link to the Stripe dashboard.
- **7d. Dispute closes.** System sets the outcome from the dispute result.
- **7e. Payment predates the cutover.** System handles it on the platform account, as today.
- **7f. Shop is suspended when a payment succeeds.** System flags the payout as held.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | Every new connected account has Stripe responsible for losses, the account paying Stripe fees, and a full dashboard. |
| BR-2 | Every new deposit is on the connected account and carries a 50p application fee, unless the deposit is 50p or less. |
| BR-3 | Every Stripe call for a payment addresses the account that holds the payment. |
| BR-4 | A payment with no recorded connected account is handled on the platform. |
| BR-5 | A refund of a direct deposit returns the application fee. |
| BR-6 | Direct and platform webhook events produce the same appointment and payment outcome. |
| BR-7 | Money shown to a merchant states that Stripe's processing fee also applies. |
| BR-8 | A refund issued outside ShowUp updates the payment record and financial outcome, and leaves the appointment status unchanged. |
| BR-9 | A repeated webhook event changes nothing. |
| BR-10 | Every booking route takes a deposit only when the shop's Connect status is complete. |
| BR-11 | Every new connected account carries the shop's name as its business name, so card statements name the shop. |
| BR-12 | A payment's state reaches ShowUp through one implementation, whichever path learns of it first; a later path changes nothing and sends nothing. |
| BR-13 | The Customer is told the deposit is paid only once ShowUp has recorded it, and is never shown an error for a payment Stripe accepted. |
| BR-14 | A payment pending longer than 10 minutes is checked with Stripe by the daily job and whenever the Merchant opens the dashboard or appointments page. |
| BR-15 | A payment that succeeds for a booking cancelled before capture is refunded. |
| BR-16 | Every amount a Merchant or Customer reads shows the currency of the record it comes from: the payment's, or for an unpaid amount the shop policy's. |
| BR-17 | A shop with no payment policy shows and saves one default currency, GBP. |

## Success Postconditions

- A new merchant reaches complete, and their shop can take deposits.
- The deposit is on the connected account, and the platform balance gains the application fee.
- ShowUp's record of a payment matches Stripe's for success, refund and dispute.
- Every payment Stripe took has a booked appointment and one confirmation, or a refund if its booking was cancelled.
- Each sweep reports how many payments it repaired.
- Every amount on every page and message carries its record's currency.

## Failure Postconditions

- The System never creates a new deposit on the platform account for a connected shop.
- The System never creates a deposit on the platform account for a shop whose Connect status is not complete.
- The System never leaves a paid direct deposit pending because the event arrived on the Connect endpoint.
- The System never reports a failed Stripe refund as refunded.
- The System never shows a merchant a payout figure that omits Stripe's fee without saying so.
- The System never creates a connected account whose card statement names the platform's domain in place of a usable shop name.
- The System never sends a second confirmation for one payment.
- A Stripe error during a sweep leaves the payment pending and the Merchant's page usable.
- Saving the Payment policy page never changes a shop's currency unless the Merchant picks another one.

## Acceptance Criteria

The exit code of each command is the evidence. The suite mocks Stripe, so no network call is needed. Real
Stripe behaviour is proven by the Human Checks.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-56 | System creates a new connected account with Stripe responsible for losses and a full dashboard, without a legacy type. | V1 | `pnpm vitest run tests/anchored/uc-8-connect-direct-charges.test.tsx -t "AC-56"` |
| AC-57 | System gives a connected merchant the Stripe dashboard address without requesting a login link. | V1 | `pnpm vitest run tests/anchored/uc-8-connect-direct-charges.test.tsx -t "AC-57"` |
| AC-58 | System states that Stripe's processing fee also applies wherever it shows a merchant payout. | V1 | `pnpm vitest run tests/anchored/uc-8-connect-direct-charges.test.tsx -t "AC-58"` |
| AC-59 | System creates a deposit on the connected account with a 50p fee and no transfer. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-59"` |
| AC-60 | System records the connected account on the payment when it creates the deposit. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-60"` |
| AC-61 | System returns the connected account with the client secret for a new and a resumed booking. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-61"` |
| AC-62 | System loads the payment form for the connected account of the booking. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-direct-charges.test.tsx -t "AC-62"` |
| AC-63 | System books the appointment when the Connect endpoint receives a payment success event. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-63"` |
| AC-64 | System applies failure handling when the Connect endpoint receives a payment failure event. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-64"` |
| AC-65 | System flags the payout as held when a direct payment succeeds on a suspended shop. | V2 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-65"` |
| AC-66 | System refunds a direct deposit on the connected account and returns the application fee. | V3 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-66"` |
| AC-67 | System refunds a payment with no recorded connected account on the platform, as today. | V3 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-67"` |
| AC-68 | System addresses the connected account on cancel, reconcile and expiry calls for a direct payment. | V3 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-68"` |
| AC-69 | System records a refund issued in Stripe and leaves the appointment status unchanged. | V3 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-69"` |
| AC-70 | System marks a direct payment disputed and emails the owner the Stripe dashboard address. | V3 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-70"` |
| AC-71 | System charges a deposit on the public booking route only when the shop's Connect status is complete. | V4 | `pnpm vitest run tests/anchored/uc-8-connect-payments.test.ts -t "AC-71"` |
| AC-72 | System sends the shop name as the business name when it creates a connected account. | V5 | `pnpm vitest run tests/anchored/uc-8-connect-direct-charges.test.tsx -t "AC-72"` |
| AC-132 | System books the appointment and sends one confirmation when a check finds a success whose webhook never arrived. (DB) | #241 V1 | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-132"` |
| AC-133 | System sends no second confirmation when the webhook arrives after a check booked the appointment. (DB) | #241 V1 | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-133"` |
| AC-134 | System refunds a payment that succeeds after its booking was cancelled before capture. (DB) | #241 V1 | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-134"` |
| AC-135 | System's daily job repairs payments pending longer than 10 minutes in every shop and reports the count. (DB) | #241 V1 | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-135"` |
| AC-136 | Merchant sees a repaired booking on the dashboard, and a Stripe error leaves the page usable. (DB) | #241 V1 | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-136"` |
| AC-140 | System applies a payment's state through one module on the webhook, return check, sweep and Reconcile paths. | #241 V1 | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-140"` |
| AC-137 | Customer sees "confirmed, deposit paid" only after ShowUp reports the booking booked. | #241 V2 | `pnpm vitest run tests/anchored/uc-8-payment-page.test.tsx -t "AC-137"` |
| AC-138 | Customer sees the received-and-confirming message, not an error, when ShowUp has not booked within 10 seconds. | #241 V2 | `pnpm vitest run tests/anchored/uc-8-payment-page.test.tsx -t "AC-138"` |
| AC-139 | Customer sees "payment processing", not "paid", while Stripe reports the payment processing. | #241 V2 | `pnpm vitest run tests/anchored/uc-8-payment-page.test.tsx -t "AC-139"` |
| AC-141 | Merchant sees the services list's deposits in the shop's currency. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-141"` |
| AC-142 | Merchant sees the dashboard's retained and refunded money in the shop's currency. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-142"` |
| AC-143 | Customer receives the refund message in the payment's currency. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-143"` |
| AC-144 | Merchant sees a service's deposit override in the shop's currency. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-144"` |
| AC-145 | Merchant sees a payment card's amount in the payment's currency. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-145"` |
| AC-146 | System pre-selects GBP on the Payment policy page for a shop with no policy, as the first booking does. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-146"` |
| AC-147 | System formats every amount through the money module, with no currency literal or symbol elsewhere. | #240 V1 | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-147"` |

## Human Checks (VERIFY)

Run on the staging preview with the #151 platform's test keys.
Step-by-step issues: TC1 #152 (PASS 2026-11-07, closed), TC2 #153 (PASS 2026-11-08, closed), TC3 #154 (PASS 2026-11-09, closed), TC4 #155 (PASS 2026-11-11, closed), TC5 #156 (PASS 2026-11-12, closed).

| # | Check |
|---|-------|
| TC1 | A new merchant onboards through hosted onboarding and reaches complete. The account shows Stripe responsible for losses. |
| TC2 | A customer pays a deposit with a test card. The appointment books, the charge is on the connected account, and the platform balance gains 50p. |
| TC3 | A cancellation refunds the customer and returns the 50p. Repeat with a low merchant balance and record the result. |
| TC4 | A dispute test card opens a dispute. The appointment shows disputed, the owner gets the email, and the link opens Stripe. |
| TC5 | The merchant refunds in their Stripe dashboard. ShowUp shows the refund, and the appointment status holds. |
| TC6 | One real onboarding in live mode, as #40 already requires. **PASS 2026-11-20/21** on `www.showup.dev`: `kicksnare` onboarded ("Astro", no 500), shows connected, live `account.updated` deliveries 200. Money path: a real deposit booked, `payment_intent.succeeded` 200, appointment booked, dashboard refund sent `charge.refunded` 200 and ShowUp showed it, statement reads Kicksnare. |
| TC7 | (#241) On staging, disable the Connect webhook endpoint, then pay a deposit with a test card and stay on the page. The page says confirmed and paid; the confirmation SMS arrives; the booking is on the dashboard. Re-enable the endpoint and resend the event: no second SMS. |
| TC8 | (#241) With the webhook still disabled, pay and close the tab at once. Wait 10 minutes, open the dashboard: the booking appears and the SMS arrives. |
| TC9 | (#240) On staging, register a new merchant: Payment policy shows GBP before any booking. Services list shows the policy deposit as £20.00; set the Trim deposit to £10.00 and the list shows £10.00; book and pay: £10.00 is charged; the dashboard shows £; cancel within the window: the refund message names £. |

## Architecture Context Updates Needed (APPLIED in RETRO 2026-11-05)

1. ✅ `architecture-context.md`: replaced "Connect Express (destination charges)" (§2 stack) and the §4 webhook table rows (Connect endpoint now lists the `payment_intent.*` + `charge.refunded` events; platform endpoint marked pre-cutover-only).
2. ✅ `architecture-context.md` §10: invariant 39 — every Stripe call for a payment passes through `paymentStripeOptions`.
3. ✅ `architecture-context.md` §7: Booking Creation steps 5 and 10 — deposit charges on the connected account; payment success arrives on the Connect endpoint (BR-6). Dispute Handling step 4 uses `STRIPE_DASHBOARD_URL`.
4. ✅ `env-setup.md`: named the direct-charge platform per environment and listed the Connect webhook event subscriptions.
5. ✅ `current-issues.md`: updated "Stripe processing fee not recoverable on refund" — the merchant now bears it (D5).
6. ✅ `tier-pricing.ts` comment and `product-rules.md`: restated the direct-charge fee economics.
