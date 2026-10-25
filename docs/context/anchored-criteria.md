# Anchored Criteria Registry

Every spec-anchored criterion, its verification command and its test. A verifier runs the command and
reads the exit code as the evidence.

**A command must select one test.** `vitest -t <pattern>` matches a substring of a test's full name, which
includes its suite names, so an AC identifier in a `describe` name makes that criterion's command run the
whole block and its exit code mean "all of them passed". `tests/anchored/criteria-isolation.test.ts` holds
that invariant for every `uc-*` criteria file and fails if an AC identifier resolves to more than one test.
Expect `1 passed | N skipped` from any command here.

Backfill owed: UC-1 holds AC-1 to AC-15 in its own file. Those rows belong here. This registry starts at
UC-2 because UC-2 created it.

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
| AC-23 | System reports a skipped run when another run holds the same job's lock. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-23"` |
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
