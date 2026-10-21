# UC-2 — Scheduler Executes a Background Job

**Rigor:** spec-anchored. **Issue:** #118. **Shaping:** [cron-execution-shape.md](../shaping/cron-execution/shape/cron-execution-shape.md). **Spike:** [spike-first-run-blast-radius.md](../shaping/cron-execution/shape/spike-first-run-blast-radius.md).
**Status:** shape approved 2026-10-18. V1 and V2 implemented 2026-10-18. VERIFY owed in a fresh session.

## Actors

- **Scheduler**: the hosting platform's cron service, which requests a job path on a schedule.
- **Operator**: the owner, who runs one named job by hand.
- **System**: ShowUp's background job endpoints.

## Scope

How a background job is reached and authorized, and which jobs carry a schedule. The work each job
performs is out of scope. This use case changes no job's own behaviour.

## Preconditions

- The environment holds a cron secret.
- The schedule names the job's path, for a scheduled job.

## Main Success Flow

1. Scheduler requests a job path and presents the cron secret as a bearer token.
2. System accepts the secret.
3. System performs that job's work.
4. System returns the job's own result to the Scheduler.

## Alternate Flows

- **1a. Operator requests the path and presents the cron secret in the custom header.** System accepts and continues at step 3.
- **2a. The request presents no secret, or a secret that does not match.** System refuses the request and performs no work.
- **2b. The environment holds no cron secret.** System refuses the request and performs no work.
- **3a. Another run of the same job holds that job's lock.** System reports a skipped run and performs no work.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | A bearer token and the custom header carry the same authority. |
| BR-2 | A job answers both request methods with the same behaviour, or answers neither. |
| BR-3 | A refused request changes no data and sends no message. |
| BR-4 | A job's own selection and work do not change. |
| BR-5 | A job whose selection reaches rows older than today stays off the schedule until the owner clears its backlog. **Cleared 2026-10-20 for `resolve-outcomes` and `expire-confirmations`: UC-4 (#128) bounds both behind `JOBS_HISTORY_FLOOR`, so they are now scheduled. `connect-reengagement` remains held.** |
| BR-6 | A job that releases a slot stays off the schedule while a released past slot can still reach a customer. **Cleared 2026-10-20: UC-3 (#120) makes the offer loop refuse a passed slot, so `expire-offers` and `expire-pending-recoveries` are now scheduled.** |

## Success Postconditions

- The Scheduler's request performs the job's work.
- Eleven jobs carry a schedule, and the Scheduler reaches each one.

## Failure Postconditions

- A refused request leaves every appointment, payment, offer and score unchanged.
- A refused request sends no message to a customer or a merchant.
- No held job runs on a schedule, so no stale row is resolved, refunded or re-offered.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-16 | Scheduler runs a job when it presents a valid bearer token. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-16"` |
| AC-17 | Operator runs a job when they present a valid custom header. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-17"` |
| AC-18 | System refuses a request that presents no secret. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-18"` |
| AC-19 | System refuses a request that presents a secret which does not match. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-19"` |
| AC-20 | System refuses every request when the environment holds no cron secret. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-20"` |
| AC-21 | System performs no work when it refuses a request. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-21"` |
| AC-22 | System answers both request methods on every job endpoint. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-22"` |
| AC-23 | System reports a skipped run when another run holds the same job's lock. | V1 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-23"` |
| AC-24 | System schedules the eleven jobs cleared to run, and no other job. | V2 | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-24"` |

## Human Checks (VERIFY, production)

| # | Check |
|---|-------|
| TC1 | A request to a job path without a secret returns 401, not 405. |
| TC2 | The platform's cron log shows a 200 for each of the six scheduled jobs after one nightly cycle. |
| TC3 | A reminder row appears in the message log for an appointment inside a reminder window. |
| TC4 | No refund and no cancellation appears for an appointment that predates the change. |
