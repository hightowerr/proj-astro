# Anchored Criteria Registry

Every spec-anchored criterion, its verification command and its test. A verifier runs the command and
reads the exit code as the evidence.

**A command must select one test.** `vitest -t <pattern>` matches a substring of a test's full name, which
includes its suite names, so an AC identifier in a `describe` name makes that criterion's command run the
whole block and its exit code mean "all of them passed". `tests/anchored/criteria-isolation.test.ts` holds
that invariant for every `uc-*` criteria file and fails if an AC identifier resolves to more than one test.
Expect `1 passed | N skipped` from any command here.

Backfill done 2026-10-25: UC-1 AC-1 to AC-15 are recorded below, copied from the UC-1 use case and verified
against the post-#138 isolated commands. The registry was created by UC-2; UC-1 predates it.

## UC-1 — Save Availability Hours (#57, #58)

Test files: `tests/anchored/uc-1-save-availability.test.ts` (AC-1 to AC-7),
`tests/anchored/uc-1-availability-form.test.tsx` (AC-8 to AC-15).

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-1 | System rejects a save when any open day closes at or before it opens. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-1"` |
| AC-2 | System changes no stored settings or hours when it rejects a save. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-2"` |
| AC-3 | System names every invalid day in a rejection, not only the first. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-3"` |
| AC-4 | System returns a rejection as a result the page can show, and does not raise an error. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-4"` |
| AC-5 | System accepts a closed day whose hidden close time is before its open time. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-5"` |
| AC-6 | System stores settings and hours together and reports success when every open day is valid. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-6"` |
| AC-7 | System refuses a save from a user who does not own the shop. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-7"` |
| AC-8 | User sees "Saved" beside the Save button after a successful save. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-8"` |
| AC-9 | User sees "Saved" disappear after editing any value. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-9"` |
| AC-10 | User sees the server's error on each named day after a rejected save, with input kept. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-10"` |
| AC-11 | User sees "Could not save. Try again." after an unexpected failure, with input kept. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-11"` |
| AC-12 | User sees an error on a day as soon as its close time is at or before its open time. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-12"` |
| AC-13 | User sees no error on a closed day, whatever its hidden hours. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-13"` |
| AC-14 | User sees each day's summary change as they type its hours. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-14"` |
| AC-15 | System sends nothing and focuses the first invalid day when the user saves invalid hours. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-15"` |

## UC-2 — Scheduler Executes a Background Job (#118)

Test file: `tests/anchored/uc-2-cron-execution.test.ts`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-16 | Scheduler runs a job when it presents a valid bearer token. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-16"` |
| AC-17 | Operator runs a job when they present a valid custom header. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-17"` |
| AC-18 | System refuses a request that presents no secret. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-18"` |
| AC-19 | System refuses a request that presents a secret which does not match. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-19"` |
| AC-20 | System refuses every request when the environment holds no cron secret. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-20"` |
| AC-21 | System performs no work when it refuses a request. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-21"` |
| AC-22 | System answers both request methods on every job endpoint. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-22"` |
| ~~AC-23~~ | Retired by #236: it mocked the lock answer and could not see a stuck lock. AC-126 replaces it. | V1 | — |
| AC-24 | System schedules the eleven jobs cleared to run, and no other job. | V2 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-24"` |

## UC-3 — Offer Loop Never Offers a Slot That Has Passed (#120)

Test file: `tests/anchored/uc-3-offer-loop-past-slot.test.ts`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-25 | System treats a slot whose start time is at or before the current time as passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-25"` |
| AC-26 | System treats a slot whose start time is in the future as not passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-26"` |
| AC-27 | System returns no eligible customer for a past-dated slot opening. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-27"` |
| AC-28 | System expires a past-dated open slot opening and sends no offer, reporting the skip as slot_passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-28"` |

## UC-4 — Background Jobs Respect a History Floor (#128)

Test file: `tests/anchored/uc-4-jobs-history-floor.test.ts`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-29 | System resolves no appointment that ended before the history floor. | V1 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-29"` |
| AC-30 | System selects no confirmation whose deadline precedes the history floor. | V1 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-30"` |
| AC-31 | System performs no work and returns 500 when no history floor is configured. | V1 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-31"` |
| AC-32 | System emails no onboarding drip to a shop created before the history floor. | V2 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-32"` |

## UC-5 — Merchant Welcome and Activation (#101)

Test file: `tests/anchored/uc-5-welcome-activation.test.ts`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-33 | System sends a sign-up email whose subject and body state the account is ready. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-33"` |
| AC-34 | System renders email verification as a secondary link, with the dashboard as the primary action. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-34"` |
| AC-35 | System emails an activation nudge to a merchant who has no shop. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-35"` |
| AC-36 | System emails no activation nudge to a merchant who has a shop. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-36"` |
| AC-37 | System emails each activation nudge once. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-37"` |
| AC-38 | System sends no second welcome in the day-1 trial drip. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-38"` |

## UC-6 — Booking Error Banner Tells the Truth (#84)

Test file: `tests/anchored/uc-6-booking-error-banner.test.tsx`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-39 | System hides the slot-selection error when the Customer selects a slot. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-39"` |
| AC-40 | System shows the slot-selection error when the Customer confirms with no slot selected. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-40"` |
| AC-41 | System shows no slot guidance beneath an error that is not about slots. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-41"` |
| AC-42 | System shows the pick-another guidance when a slot is already taken. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-42"` |
| AC-43 | System clears a stored error when the Customer changes the date. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-43"` |
| AC-44 | System submits the booking when the Customer confirms with a slot selected. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-44"` |
| AC-45 | System hides the slot-selection error when the Customer changes the date. | V2 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-45"` |
| AC-46 | System reports no error on the form the Customer reaches by booking again. | V2 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-46"` |

## UC-7 — Rate Limit on Public Booking Writes (#140)

Test file: `tests/anchored/uc-7-rate-limit-booking.test.ts`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-47 | System refuses a booking-create call that exceeds the per-IP cap within the window, in enforce mode. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-47"` |
| AC-48 | System refuses a booking-create call that exceeds the per-phone cap within the window, in enforce mode. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-48"` |
| AC-49 | System allows a booking-create call that is within both caps. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-49"` |
| AC-50 | System allows every booking-create call while the mode is log-only. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-50"` |
| AC-51 | System allows the booking-create call when the rate-limit backend fails. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-51"` |
| AC-52 | System applies the limiter to both booking-create routes. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-52"` |
| AC-53 | System answers a refused call with HTTP 429 and a retry hint. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-53"` |
| AC-54 | System logs a would-block event and allows the caller while the mode defaults to log. | V2 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-54"` |
| AC-55 | System answers a refused bookings/create call with HTTP 429 and a retry hint. | V2 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-55"` |

## UC-8 — Merchant Connects Stripe and Takes Deposits by Direct Charge (#151)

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

## UC-9 — Customer Reaches the Cancel Control From a Message (#164)

Spec: [UC-9](../use-cases/UC-9-manage-link.md). Shaping: [manage-link](../shaping/manage-link/manage-link-shape.md).
All fifteen criteria run against the test database, with Twilio and Resend mocked. The rendered manage page
is covered by Human Checks TC1 and TC2.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-73 | System builds a manage link that addresses the manage page for the appointment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-73"` |
| AC-74 | System derives the same token for one appointment on repeated calls. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-74"` |
| AC-75 | System stores only the token hash when it issues a manage token. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-75"` |
| AC-76 | System sets the token expiry to the end of its appointment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-76"` |
| AC-77 | System accepts a derived token and returns its own appointment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-77"` |
| AC-78 | System refuses a derived token once its appointment has ended. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-78"` |
| AC-79 | System refuses a token derived for a different appointment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-79"` |
| AC-80 | System replaces a legacy random token row as it issues. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-80"` |
| AC-81 | System sends a confirmation SMS whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-81"` |
| AC-82 | System sends a confirmation email whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-82"` |
| AC-83 | System sends a reminder SMS whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-83"` |
| AC-84 | System sends a reminder email whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-84"` |
| AC-85 | System sends a confirmation request whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-85"` |
| AC-86 | System returns a manage token from the booking resume route on every call. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-86"` |
| AC-87 | System sends no confirmation when it cannot issue a manage token. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-87"` |
| AC-88 | System stores no raw manage token in the message log. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-88"` |
| AC-89 | System records a policy version for a booking that requires no payment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-89"` |

### UC-10 — Merchant subscribes to ShowUp Pro (#167)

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
| AC-107 | System sends an active or past-due shop from the subscribe page to the dashboard. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-107"` |
| AC-108 | System opens the Billing portal, not Checkout, when the shop already holds a live subscription. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-108"` |
| AC-109 | System changes no shop for an event naming a second subscription while the stored one is live. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-109"` |
| AC-110 | System records the shop active on return from Checkout before any webhook arrives. (DB) | V1 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-110"` |
| AC-111 | Merchant who pays during the trial sees the live screen on return, with no paywall in between. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-111"` |
| AC-112 | Merchant sees the Stripe Price's amount and currency on the subscribe page and the landing page. | V1 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-112"` |
| AC-99 | System records past due and sends one payment-failed email naming the pause date. (DB) | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-99"` |
| AC-100 | System records active after past due and sends the payment-recovered email. (DB) | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-100"` |
| AC-101 | System records canceled and sends the subscription-ended email when the subscription ends. (DB) | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-101"` |
| AC-102 | System opens a Stripe Billing portal session for the shop's customer. | V2 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-102"` |
| AC-103 | Merchant sees an Upgrade link on the dashboard while the shop is in its trial. | V3 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-103"` |
| AC-104 | Merchant in a trial sees immediate-charge copy, not trial-ended copy, on the subscribe page. | V3 | `pnpm vitest run tests/anchored/uc-10-subscription-ui.test.tsx -t "AC-104"` |
| AC-105 | System passes `checkEnv` in production with no Polar variable set. | V4 | `pnpm vitest run tests/anchored/uc-10-subscription.test.ts -t "AC-105"` |
| AC-106 | System source and tests import no Polar package or module. | V4 | `! grep -rE "@polar-sh|@/lib/polar" src tests package.json` |
| AC-113 | System scores a customer with one ended free appointment at 50, in the neutral tier. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-113"` |
| AC-114 | System keeps a customer with two ended free appointments in 90 days out of the risk tier. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-114"` |
| AC-115 | System records no no-show and counts none when the outcome job resolves a free appointment. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-115"` |
| AC-116 | System scores a customer with one recent unpaid paid appointment at 10, in the risk tier. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-116"` |
| AC-117 | System rescores a stored risk-tier customer whose only voids are free appointments to neutral. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-117"` |
| AC-118 | Merchant sees no no-show count on the Connect card of a free shop with ended appointments. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-118"` |
| AC-119 | System counts one dashboard no-show for a booked appointment that ended unpaid. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-119"` |
| AC-120 | System adds the settled credit for a paid visit that the outcome job resolved. (DB) | V2 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-120"` |
| AC-121 | System counts a resolved paid visit as completed in the no-show stats. (DB) | V2 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-121"` |
| AC-122 | System counts a resolved unpaid paid appointment as a no-show in the no-show stats. (DB) | V2 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-122"` |
| AC-123 | System counts no free appointment as a no-show in the no-show stats, resolved or not. (DB) | V2 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-123"` |
| AC-124 | Merchant sees no "No-show" label in the customer history for an ended free appointment. (DB) | V1 (UC-11) | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-124"` |
| AC-125 | System runs a job when no run holds its lease, and frees the lease when the run ends. (DB) | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-125"` |
| AC-126 | System reports a skipped run and does no work while another run holds an unexpired lease. (DB) | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-126"` |
| AC-127 | System takes over an expired lease and runs the job. (DB) | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-127"` |
| AC-128 | System frees the lease when the job's work fails. (DB) | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-128"` |
| AC-129 | System leaves another run's lease in place when a run frees its own. (DB) | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-129"` |
| AC-130 | System builds every scheduled job route with a named lease, and no job route takes a session lock. | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-130"` |
| AC-131 | Operator reads the job, holder and expiry of a held lease. (DB) | #236 V1 (UC-2) | `pnpm vitest run tests/anchored/uc-2-job-leases.test.ts -t "AC-131"` |
| AC-132 | System books the appointment and sends one confirmation when a check finds a success whose webhook never arrived. (DB) | #241 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-132"` |
| AC-133 | System sends no second confirmation when the webhook arrives after a check booked the appointment. (DB) | #241 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-133"` |
| AC-134 | System refunds a payment that succeeds after its booking was cancelled before capture. (DB) | #241 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-134"` |
| AC-135 | System's daily job repairs payments pending longer than 10 minutes in every shop and reports the count. (DB) | #241 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-135"` |
| AC-136 | Merchant sees a repaired booking on the dashboard, and a Stripe error leaves the page usable. (DB) | #241 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-136"` |
| AC-140 | System applies a payment's state through one module on the webhook, return check, sweep and Reconcile paths. | #241 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-sync.test.ts -t "AC-140"` |
| AC-137 | Customer sees "confirmed, deposit paid" only after ShowUp reports the booking booked. | #241 V2 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-page.test.tsx -t "AC-137"` |
| AC-138 | Customer sees the received-and-confirming message, not an error, when ShowUp has not booked within 10 seconds. | #241 V2 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-page.test.tsx -t "AC-138"` |
| AC-139 | Customer sees "payment processing", not "paid", while Stripe reports the payment processing. | #241 V2 (UC-8) | `pnpm vitest run tests/anchored/uc-8-payment-page.test.tsx -t "AC-139"` |
| AC-141 | Merchant sees the services list's deposits in the shop's currency. | #240 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-141"` |
| AC-142 | Merchant sees the dashboard's retained and refunded money in the shop's currency. | #240 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-142"` |
| AC-143 | Customer receives the refund message in the payment's currency. | #240 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-143"` |
| ~~AC-144~~ | Retired by #240 FIX: it rendered `EventTypeList`, which had no callers, so it proved nothing a Merchant reads. The component is deleted; AC-141 covers the live deposit override. | #240 V1 (UC-8) | — |
| AC-145 | Merchant sees a payment card's amount in the payment's currency. | #240 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-145"` |
| AC-146 | System pre-selects GBP on the Payment policy page for a shop with no policy, as the first booking does. | #240 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-146"` |
| AC-147 | System formats every amount through the money module, with no currency literal or symbol elsewhere. | #240 V1 (UC-8) | `pnpm vitest run tests/anchored/uc-8-money-display.test.tsx -t "AC-147"` |
