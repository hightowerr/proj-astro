# UC-4 — Background Jobs Respect a History Floor

**Rigor:** spec-anchored. **Issue:** #128. **Shaping:** [br5-history-floor-shape.md](../shaping/br5-history-floor/br5-history-floor-shape.md).
**Status:** shape approved 2026-10-20 (owner). V1 implemented 2026-10-20. V2 (drip floor, BR-6/AC-32) implemented 2026-10-22. VERIFY owed in a fresh session.

## Actors

- **System**: ShowUp's `resolve-outcomes` and `expire-confirmations` background jobs.
- **Operator**: the owner, who configures the floor.

## Scope

The lower bound on the two BR-5 jobs' selection. A configured floor keeps each job from acting on
an appointment dated before go-live. The jobs' own resolution and expiry logic is unchanged for an
appointment on or after the floor.

## Preconditions

- The environment holds `JOBS_HISTORY_FLOOR`, an ISO date, for a job to run.

## Main Success Flow

1. Scheduler runs a job.
2. System reads the history floor.
3. System selects only appointments dated on or after the floor.
4. System performs that job's work on those appointments, as before.

## Alternate Flows

- **2a. The environment holds no valid floor.** System performs no work and returns 500.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | `resolve-outcomes` resolves no appointment whose end time precedes the floor. |
| BR-2 | `expire-confirmations` expires no confirmation whose deadline precedes the floor. |
| BR-3 | A job performs no work and returns 500 when no valid floor is configured. |
| BR-4 | The floor check runs before a job acquires its lock or reads any row. |
| BR-5 | An appointment on or after the floor is processed exactly as before. |
| BR-6 | The onboarding drips email no shop created before the floor, and send nothing when no floor is configured. |

## Success Postconditions

- Each job acts only on appointments dated on or after the floor.
- Both jobs carry a schedule, and the Scheduler reaches each.

## Failure Postconditions

- A job without a configured floor changes no appointment, payment or stat, and sends no message.
- No pre-floor appointment is resolved, voided, cancelled or refunded by these jobs.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-29 | System resolves no appointment that ended before the history floor. | V1 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-29"` |
| AC-30 | System selects no confirmation whose deadline precedes the history floor. | V1 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-30"` |
| AC-31 | System performs no work and returns 500 when no history floor is configured. | V1 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-31"` |
| AC-32 | System emails no onboarding drip to a shop created before the history floor. | V2 | `pnpm vitest run tests/anchored/uc-4-jobs-history-floor.test.ts -t "AC-32"` |

AC-24 (UC-2) is updated to assert the ten scheduled jobs, which now include these two.

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | With `JOBS_HISTORY_FLOOR` unset, a `POST` to each job returns 500 and changes nothing. |
| TC2 | With the floor set, a seeded pre-floor appointment is untouched while a post-floor one resolves/expires. |

## Deploy note

`JOBS_HISTORY_FLOOR` must be set in production before these jobs are scheduled, or each run fails
closed with 500. Set it to the scheduler's go-live date.
