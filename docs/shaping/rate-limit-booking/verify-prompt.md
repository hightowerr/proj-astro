# VERIFY prompt — rate limit on public booking writes (UC-7, #140)

Run this in a **fresh session**. You did not implement this slice. Verify it independently.
Do not fix anything. Record exit codes as the evidence, then write the verdict.

## Setup

1. Check out the branch under review: `feat/140-rate-limit-booking` (cut from master; one commit, no PR yet
   when this was written — check for a PR number).
2. `pnpm install` if needed.
3. **V2 added AC-54 and AC-55** (2026-10-26) to close V1's coverage flags F1–F3. Verify all of AC-47 to
   AC-55. The two new criteria have their own discrimination below (check 7).
4. **No database and no live Redis are needed.** The anchored test mocks `@/lib/redis` `getRedisClient` with
   an in-memory store and mocks the appointments route's data deps. Nothing here sends SMS or email.

## Spec

Read `docs/use-cases/UC-7-rate-limit-booking.md`. Behaviour under test: both public booking-create routes
(`bookings/create`, `appointments`) cap how often one caller may book, by IP and by phone (BR-1, BR-2, BR-6);
a caller within the caps is allowed (BR-3); in log mode nobody is refused (BR-4); a Redis failure allows the
call (BR-5, fail-open); a refusal is HTTP 429 with a retry hint (BR-7).

Read the shaping doc only after forming your own view of `src/lib/rate-limit.ts` and the two routes.

## Acceptance criteria — the exit code is the evidence

Each command must exit 0 and select one test (expect `1 passed | 8 skipped`; a whole-suite run means the
`-t` filter matched the describe block — a filter defect, not a pass).

| AC | Command |
|----|---------|
| AC-47 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-47"` |
| AC-48 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-48"` |
| AC-49 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-49"` |
| AC-50 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-50"` |
| AC-51 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-51"` |
| AC-52 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-52"` |
| AC-53 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-53"` |
| AC-54 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-54"` |
| AC-55 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-55"` |

## Gates

- `pnpm check` — expect 0 errors. Two pre-existing import-order warnings (`services/actions.ts`,
  `messages.ts`) are not from this slice. If `@/lib/rate-limit` raises a new import-order warning, that is a
  slice defect.
- `pnpm blocklist` — expect pass. Leave `BASE` unset.
- `pnpm test:anchored` — expect 65/65 across 9 files, including `criteria-isolation.test.ts`.

## Adversarial checks

1. **Do the criteria discriminate? Use the right method — NOT `git stash`.** `rate-limit.ts` is a new
   untracked file, so `git stash push <paths>` with it in the pathspec is a **no-op** and leaves the code in
   place (the implementer hit this; it is the UC-6 friction lesson). Instead back up the two route files, then
   `git checkout <base> -- src/app/api/appointments/route.ts src/app/api/bookings/create/route.ts` to remove
   the guard while keeping `rate-limit.ts`, run the suite, then restore from your backup and confirm
   `git diff --stat` is clean. Expect **AC-52 and AC-53 to FAIL** with the guard removed (they walk the
   wiring); AC-47 to AC-51 still pass (they test the limiter logic, which is still present). If AC-52 or
   AC-53 passes with the guard gone, it is vacuous — say so.
2. **Is there an unlimited twin?** `grep -rn "createAppointment(" src/app/api` — every public route that
   creates a booking must call `checkBookingRateLimit` before it. AC-52 asserts both known routes; confirm no
   third public booking-create route exists without the guard.
3. **Is it really fail-open?** Read `rateLimit`'s `catch`. A Redis error must return `{ ok: true }`. A
   fail-closed limiter would block every booking during a Redis outage — the opposite of the requirement.
4. **Does log mode refuse nobody?** AC-50. Confirm `checkBookingRateLimit` returns `ok:true` over-cap when
   `RATE_LIMIT_MODE` is unset or `log`, and that the default (env unset) is `log`, not `enforce`.
5. **Is the guard before the side effects?** In both routes the guard must sit after validation/shop lookup
   and before `createAppointment` (and thus before any SMS/email/Stripe call). AC-52 asserts the source order;
   confirm by reading both routes.
6. **Hallucinated dependencies.** `@upstash/ratelimit` must NOT be a dependency (Shape A reuses
   `@upstash/redis`). Confirm the test mocks only `@/lib/redis` and the appointments route's data deps, and
   imports the real `@/lib/rate-limit`.

**7. Do the V2 criteria (AC-54, AC-55) close the gaps the mutations exposed?** Re-run the verifier's own
mutations and confirm each now turns a test red:
- **F3 / AC-54**: in `src/lib/rate-limit.ts`, change `getRateLimitMode` so an unset env means `enforce`
  (e.g. `=== "log" ? "log" : "enforce"`). AC-54 must FAIL (the over-cap caller would be refused, and AC-54
  asserts it is allowed with the env unset). Restore.
- **F2 / AC-55**: in `src/app/api/bookings/create/route.ts`, change the refusal to `{ status: 400 }` with no
  `Retry-After`. AC-55 must FAIL. AC-53 (the `appointments` route) must stay green — the two routes are
  checked independently now. Restore and confirm `git diff --stat` clean.
If either mutation leaves all criteria green, the V2 criterion is vacuous — say so.

## Human checks

| # | Check | Expected |
|---|-------|----------|
| TC1 | A Bruno case: six rapid `POST /api/bookings/create` from one IP within a minute, `RATE_LIMIT_MODE=enforce`. | The sixth returns HTTP 429 with a `Retry-After` header; the fifth succeeds (or fails for a non-rate-limit reason). |
| TC2 | During the log-only week on production (`RATE_LIMIT_MODE` unset), watch the logs. | `[rate-limit] booking would-block` lines appear for any over-cap caller; no real customer is refused. |

If neither a local Redis nor a deploy is available, record TC1/TC2 as BLOCKED with the reason rather than
inferring them from the unit tests.

## Verdict

Write `docs/shaping/rate-limit-booking/verify.md`: PASS / PASS WITH FLAGS / FAIL, each AC's exit code, the
three gate results, the six adversarial findings, the human-check outcomes (or BLOCKED), and any trajectory
flags. Then update the loop contract, the UC-7 status line, and append a work-log entry. Flag any
hallucinated dependency as a FAIL.
