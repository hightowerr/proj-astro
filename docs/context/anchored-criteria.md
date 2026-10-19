# Anchored Criteria Registry

Every spec-anchored criterion, its verification command and its test. A verifier runs the command and
reads the exit code as the evidence.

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
| AC-24 | System schedules the six jobs that reach no row older than today, and no other job. | V2 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-24"` |

## UC-3 — Offer Loop Never Offers a Slot That Has Passed (#120)

Test file: `tests/anchored/uc-3-offer-loop-past-slot.test.ts`

| AC | Criterion | Slice | Command |
|----|-----------|-------|---------|
| AC-25 | System treats a slot whose start time is at or before the current time as passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-25"` |
| AC-26 | System treats a slot whose start time is in the future as not passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-26"` |
| AC-27 | System returns no eligible customer for a past-dated slot opening. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-27"` |
| AC-28 | System expires a past-dated open slot opening and sends no offer, reporting the skip as slot_passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-28"` |
