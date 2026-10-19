# VERIFY prompt — cron-execution wave 1 (UC-2, #118)

Run this in a NEW session with fresh context. Written 2026-10-18 by the implementing agent.

---

You are a verifier. You did NOT implement this code. Your job is to verify it works AND that it was
built well. Do not trust the implementer's claims. Re-run everything.

## Inputs

- Use case: `docs/use-cases/UC-2-scheduler-executes-a-job.md` — AC-16 to AC-24, BR-1 to BR-6
- Plans (structure only, for the trajectory check): `docs/shaping/cron-execution/V1-plan.md`, `V2-plan.md`
- Shaping and spike: `docs/shaping/cron-execution/shape/`
- Branch: `shape/118-cron-execution` (PR #121, stacked on PR #119)
- Git diff: `git diff 9da2c34..shape/118-cron-execution` — the code change is commit `4c9b948`
- Surface: backend
- Registry: `docs/context/anchored-criteria.md`
- Known patterns: `docs/signals/patterns/`
- Issue: #118. Related: #120.

## Criteria and commands

The exit code is the evidence. Do not invent a check.

| AC | Criterion | Command |
|----|-----------|---------|
| AC-16 | Scheduler runs a job when it presents a valid bearer token. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-16"` |
| AC-17 | Operator runs a job when they present a valid custom header. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-17"` |
| AC-18 | System refuses a request that presents no secret. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-18"` |
| AC-19 | System refuses a request that presents a secret which does not match. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-19"` |
| AC-20 | System refuses every request when the environment holds no cron secret. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-20"` |
| AC-21 | System performs no work when it refuses a request. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-21"` |
| AC-22 | System answers both request methods on every job endpoint. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-22"` |
| AC-23 | System reports a skipped run when another run holds the same job's lock. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-23"` |
| AC-24 | System schedules the six jobs that reach no row older than today, and no other job. | `pnpm vitest run tests/anchored/uc-2-cron-execution.test.ts -t "AC-24"` |

Gates to run as well:

- `pnpm check` — expect 0 errors. Two import-order warnings in `services/actions.ts` and `messages.ts` pre-date this slice.
- `pnpm test:anchored` — expect 25 passing (UC-1 15, UC-2 10).
- `pnpm blocklist` — expect pass.

## The weakness you must attack

The anchored tests import route modules and assert both methods exist. **They do not prove that Next.js
serves `GET`.** The whole defect in #118 was a route the framework never invoked. The export pattern used
is:

```ts
const route = defineCronRoute(run);
export const GET = route.GET;
export const POST = route.POST;
```

Unit tests cannot confirm the framework registers that. The decisive evidence is an HTTP request to a real
deployment:

1. Open the Vercel preview deployment for PR #121.
2. `curl -s -o /dev/null -w '%{http_code}' <preview>/api/jobs/send-reminders`
3. **Expect 401. A 405 means the slice failed its own purpose**, whatever the unit tests say.
4. Repeat for two more job paths, including one held job, for example `/api/jobs/resolve-outcomes`.

If the preview is protected, see `docs/shaping/` or use `vercel curl`. Record this as the evidence for
AC-16 and AC-22, and mark it BLOCKED if no deployment exists yet.

## Known environment trap

The job route integration tests under `src/app/api/jobs/**/route.test.ts` need a local Postgres on
port 5432. Without one, `pnpm vitest run src/app/api/jobs` produces about 96 failures, every one of them
`ECONNREFUSED` with no assertion failure. That is an environment gap, not a defect. Classify it as
BLOCKED, not FAIL, and say so plainly. If you can start Postgres, run them and report per file.

## Specific claims to check against BR-4

BR-4 says no job's selection or work changed. Read `git show 4c9b948` and confirm, per route:

- The only deletions are the inline `cronSecret` block and the `CRON_HEADER` constant.
- The advisory lock, the query, the loop body and the response shape are untouched.
- `_req` renames appear only where the body stopped reading the request.
- Error bodies still read `{ error: "Unauthorized" }` with 401 and `{ error: "CRON_SECRET not configured" }` with 500.

Check also that `offer-loop` and `resend-booking-confirmation` were NOT changed. Both are deliberately
outside the slice.

## Human checks (production, after deploy)

| # | Check | Status if no deploy yet |
|---|-------|-------------------------|
| TC1 | A request to a job path without a secret returns 401, not 405. | Use the preview instead. |
| TC2 | The platform's cron log shows a 200 for each of the six scheduled jobs after one nightly cycle. | BLOCKED |
| TC3 | A reminder row appears in the message log for an appointment inside a reminder window. | BLOCKED |
| TC4 | No refund and no cancellation appears for an appointment that predates the change. | BLOCKED |

## Steps

Follow Phase 3 of `AI engineering feature loop.md`: Step 1 read the criteria, Step 2 output evaluation,
Step 3 trajectory evaluation (scope proportionality, pattern compliance, dependency hygiene,
architectural alignment, complexity).

Step 2b is already done: `tests/anchored/uc-2-cron-execution.test.ts` exists and is registered in
`docs/context/anchored-criteria.md`. Verify the registration matches the tests rather than writing new
ones. Note that the registry was created by this slice and that UC-1's AC-1 to AC-15 are not yet in it.

## Output

Write the report to `docs/shaping/cron-execution/shape/wave-1/wave-1-verify.md` with the three sections
Phase 3 names: Output Evaluation, Trajectory Evaluation, Summary with a verdict of PASS, PASS WITH FLAGS
or FAIL.

## Constraints

- READ-ONLY on `src/`. Write only the report, and `tests/anchored/` if a criterion lacks a test.
- Do not fix anything. Log each failure to `docs/context/current-issues.md` with expected versus actual,
  and a suggested fix as a read-only observation.
- Trajectory flags do not block the wave. Log them to `docs/signals/friction/` with root cause AGENT.
  A hallucinated dependency is an output FAIL, not a flag.
- Write the report in STE: table cells one sentence, max 25 words, active voice, no contractions.
