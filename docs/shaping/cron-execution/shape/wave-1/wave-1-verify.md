# Wave 1 VERIFY — cron-execution (UC-2, #118)

Verifier session, fresh context, 2026-10-18. Read-only on `src/`. The verifier did not implement this code.

- Branch: `shape/118-cron-execution`. PR #121, stacked on #119.
- Code under test: commit `4c9b948`. HEAD at verification: `9aba08f`.
- Diff range: `git diff 9da2c34..shape/118-cron-execution`.
- Preview: `https://proj-astro-git-shape-118-cron-execution-hightowerrs-projects.vercel.app`.
- The preview sits behind Vercel SSO, so HTTP evidence came through `vercel curl`, which carries the caller's authentication.

## Output Evaluation

| Slice | Criterion | Command | Exit code | Status | Evidence |
|-------|-----------|---------|-----------|--------|----------|
| V1 | AC-16 scheduler runs a job with a valid bearer token | `vitest -t "AC-16"` | 0 | PASS | One test passed and nine skipped; the preview answered GET on send-reminders with 401, not 405. |
| V1 | AC-17 operator runs a job with a valid custom header | `vitest -t "AC-17"` | 0 | PASS | One test passed and nine skipped; the factory accepts the x-cron-secret header on POST. |
| V1 | AC-18 system refuses a request that presents no secret | `vitest -t "AC-18"` | 0 | PASS | One test passed; an unauthenticated call returns 401 with body error Unauthorized. |
| V1 | AC-19 system refuses a secret that does not match | `vitest -t "AC-19"` | 0 | PASS | One test passed; a wrong bearer, a wrong header and a short secret each return 401 without throwing. |
| V1 | AC-20 system refuses every request when no cron secret is set | `vitest -t "AC-20"` | 0 | PASS | One test passed; GET and POST both return 500 and the handler never runs. |
| V1 | AC-21 system performs no work when it refuses | `vitest -t "AC-21"` | 0 | PASS | One test passed; four refused requests leave the handler spy uncalled. |
| V1 | AC-22 system answers both methods on every job endpoint | `vitest -t "AC-22"` | 0 | PASS | One test passed; all eleven routes use defineCronRoute and export GET and POST as functions. |
| V1 | AC-23 system reports a skipped run under a held lock | `vitest -t "AC-23"` | 0 | PASS | One test passed; send-reminders returns skipped true reason locked when the advisory lock is held. |
| V2 | AC-24 system schedules the six safe jobs and no other | `vitest -t "AC-24"` | 0 | PASS | One test passed; vercel.json crons hold exactly the six forward-window jobs. |
| — | Gate: lint and typecheck | `pnpm check` | 0 | PASS | Zero errors; the two import-order warnings in actions.ts and messages.ts pre-date this slice. |
| — | Gate: anchored suite | `pnpm test:anchored` | 0 | PASS | Twenty-five tests passed across three files, matching UC-1 fifteen and UC-2 ten. |
| — | Gate: blocklist | `pnpm blocklist` | 0 | PASS | The scan reports pass across five commits checked against origin. |
| V1 | Preview GET served, not 405 (AC-16, AC-22) | `vercel curl $BASE/api/jobs/send-reminders` | 0 | PASS | The framework serves GET; it returned HTTP 401 with x-matched-path and body error Unauthorized. |
| V1 | Preview GET on a held job | `vercel curl $BASE/api/jobs/resolve-outcomes` | 0 | PASS | A held job still answers GET with 401; the route is served although it carries no schedule. |
| V1 | Preview GET on a scheduled job | `vercel curl $BASE/api/jobs/scan-calendar-conflicts` | 0 | PASS | The route answered GET with 401 and a JSON error body, not a 405. |
| V1 | Preview POST operator transport | `vercel curl -X POST $BASE/api/jobs/send-reminders` | — | BLOCKED | Vercel attack-challenge mode intercepts POST with a 403 verification page; the app response is unreachable over HTTP. |

### Human checks

| # | Check | Status | Note |
|---|-------|--------|------|
| TC1 | A job path without a secret returns 401, not 405 | PASS | The preview GET returned 401 on three job paths, which settles the #118 defect. |
| TC2 | Cron log shows a 200 for each scheduled job after one nightly cycle | BLOCKED | No nightly cycle has run against this preview yet. |
| TC3 | A reminder row appears for an appointment inside a reminder window | BLOCKED | Needs a production run against live data. |
| TC4 | No refund or cancellation appears for an appointment that predates the change | BLOCKED | Needs a production run; the held-job schedule removal protects this by design. |

### BR-4 — no job's selection or work changed

Confirmed across all eleven changed routes by reading `git show 4c9b948`.

| Claim | Status | Evidence |
|-------|--------|----------|
| Only the inline cronSecret block and the CRON_HEADER constant were deleted | PASS | Every deleted Response.json line is an auth 401 or 500 body; no selection, lock or loop line was removed. |
| The advisory lock, query, loop body and response shape are untouched | PASS | The job routes add no Response.json and no query; only import, run rename and factory export appear. |
| The _req rename appears only where the body stopped reading the request | PASS | Seven routes renamed to _req; four routes that still read req kept the name, and lint found no unused variable. |
| Error bodies read Unauthorized with 401 and CRON_SECRET not configured with 500 | PASS | cron-route.ts carries both bodies with identical text and status, so the existing route tests keep their expectations. |
| offer-loop and resend-booking-confirmation were not changed | PASS | Neither path appears in the commit; both stay outside the slice as intended. |

## Trajectory Evaluation

| Slice | Check | Status | Finding |
|-------|-------|--------|---------|
| V1, V2 | Scope proportionality | FLAG | The diff of eleven mechanical route edits fits the spec, but eslint.config.mjs changed without a slice plan line. |
| V1 | Pattern compliance | OK | The slice reused extract-for-testability for cron-route.ts, single-file-sweep across the eleven routes, and explicit-scope-fencing for the held jobs. |
| V1, V2 | Dependency hygiene | OK | No package was added; the timing-safe compare uses node:crypto, a built-in. |
| V1 | Architectural alignment | OK | The new helper sits in src/lib, matches the route export convention, and keeps each job's runtime nodejs. |
| V1, V2 | Complexity check | OK | The factory is the minimum that makes a one-method route impossible, which is the exact root cause of #118. |
| V1 | Test robustness | FLAG | The AC-22 test imports routes through a template-literal path, so Vite prints a non-analyzable-import warning although the test passes. |

The eslint.config.mjs change carries a logged friction with root cause CODEBASE, so it needs no new signal. The test-robustness flag is logged to `docs/signals/friction/` with root cause AGENT.

## Summary

- Output: 12 of 12 criteria passed (AC-16 to AC-24 plus three gates); the three preview GET checks passed; one preview POST check is BLOCKED by Vercel attack-challenge mode.
- Decisive evidence: the live preview serves GET and returns 401, not 405, on three job paths, which was the whole #118 defect.
- Trajectory: 2 flags raised, both minor and non-blocking.
- Verdict: **PASS WITH FLAGS**.

### Notes for the owner

- POST over HTTP could not be observed because Vercel attack-challenge mode answers it with a browser-verification 403. The operator POST transport is proven at the module level by AC-17 and AC-23, and GET over HTTP proves the framework serves the exported methods. Confirm POST by hand once the challenge clears, or disable the challenge for the preview.
- TC2 to TC4 remain for a production run after one nightly cycle.
- The working tree carries untracked files outside this slice (`scripts/extend-trial.ts`, `tests/56-57/`). They are not part of commit `4c9b948` and the gates passed with them present.
- The registry `docs/context/anchored-criteria.md` matches the test file for AC-16 to AC-24. The UC-1 backfill of AC-1 to AC-15 stays owed, as the registry itself records.
