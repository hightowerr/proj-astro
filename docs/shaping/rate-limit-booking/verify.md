# VERIFY — Rate Limit on Public Booking Writes (UC-7, #140)

**Verdict: PASS WITH FLAGS.**

**Date:** 2026-10-26. **Phase:** 3 VERIFY. **Branch:** `feat/140-rate-limit-booking` at `b52e2c4`
(implementation commit `2a0d464`; base `380eca6` = `master`). **PR:** [#141](https://github.com/hightowerr/proj-astro/pull/141), OPEN, MERGEABLE.
**Verifier:** fresh session, independent. Did not implement this slice.
**Use case:** [UC-7](../../use-cases/UC-7-rate-limit-booking.md) (BR-1 to BR-7, AC-47 to AC-53).
**Prompt:** [verify-prompt.md](./verify-prompt.md).

Every AC command and gate ran in the repository working tree, which was clean at `b52e2c4` before the first
command and clean after the last. Three source files were altered deliberately for the discrimination and
mutation checks below; each was backed up first, restored from the backup, and confirmed by `md5sum -c`
against a pre-check manifest plus `git status --short` empty and `git diff --stat` empty. The full anchored
suite was re-run green after every restore. **No source file is changed by this verification.**

---

## 1. Criteria — the exit code is the evidence

Each command selects exactly one test. `1 passed | 6 skipped (7)` throughout, so no `-t` filter matched the
describe block; the `criteria-isolation` guard holds for this file.

| AC | Behaviour | Exit | Tests |
|----|-----------|:----:|-------|
| AC-47 | Refuses over the per-IP cap, enforce mode (BR-1) | **0** | 1 passed \| 6 skipped |
| AC-48 | Refuses over the per-phone cap, enforce mode (BR-2) | **0** | 1 passed \| 6 skipped |
| AC-49 | Allows a caller within both caps (BR-3) | **0** | 1 passed \| 6 skipped |
| AC-50 | Allows every call in log mode (BR-4, second half) | **0** | 1 passed \| 6 skipped |
| AC-51 | Allows the call when Redis fails (BR-5, fail-open) | **0** | 1 passed \| 6 skipped |
| AC-52 | Limiter applied to both booking-create routes (BR-6) | **0** | 1 passed \| 6 skipped |
| AC-53 | Refusal is HTTP 429 with a retry hint (BR-7) | **0** | 1 passed \| 6 skipped |

7/7 at exit 0.

## 2. Gates

| Gate | Result | Detail |
|------|:------:|--------|
| `pnpm check` | **PASS** (exit 0) | 0 errors, 2 warnings — exactly the two declared pre-existing `import/order` warnings, in `src/app/app/settings/services/actions.ts:9` and `src/lib/messages.ts:12`. Neither file is touched by this slice. **No new warning for `@/lib/rate-limit`**, so no slice defect. |
| `pnpm blocklist` | **PASS** (exit 0) | `blocklist: pass (2 commits checked against origin/master)`. `BASE` left unset. |
| `pnpm test:anchored` | **PASS** (exit 0) | **63/63 across 9 files**, including `criteria-isolation.test.ts` (9 tests). Matches the expected count exactly. |

## 3. Adversarial checks

### 1. Do the criteria discriminate? — **YES, exactly as the prompt predicted**

`git stash` was not used. `src/lib/rate-limit.ts` ships inside commit `2a0d464`, so it is tracked, not
untracked — but a stash would still have removed it along with the guard and told us nothing about the
wiring. Method used: back up both route files, `git checkout 380eca6 -- src/app/api/appointments/route.ts
src/app/api/bookings/create/route.ts` (guard gone, `rate-limit.ts` kept, `grep -c checkBookingRateLimit` = 0
in both routes), re-run all seven, restore from backup.

| AC | With the guard removed | Expected | Match |
|----|:---------------------:|:--------:|:-----:|
| AC-47 to AC-51 | exit 0 (pass) | pass — limiter logic still present | ✅ |
| AC-52 | **exit 1 (FAIL)** — `expected 'import { z } from "zod";…' to contain 'checkBookingRateLimit(req, phone)'` | FAIL | ✅ |
| AC-53 | **exit 1 (FAIL)** — `expected 500 to be 429` | FAIL | ✅ |

Both wiring criteria walk the real change. **Neither is vacuous.** Restore confirmed: `git status` empty,
`git diff --stat` empty, md5 manifest OK, `pnpm test:anchored` 63/63.

### 2. Is there an unlimited twin? — **No**

`grep -rn "createAppointment(" src/app/api` returns two production call sites,
`src/app/api/appointments/route.ts:93` and `src/app/api/bookings/create/route.ts:185`; the other hits are
`.test.ts` files. Both production routes call `checkBookingRateLimit` first. `grep -rn checkBookingRateLimit
src/` shows exactly those two call sites and the definition — no third guard, no third public route.

Widening the search past `src/app/api`: `src/lib/slot-recovery.ts` also calls `createAppointment`, at lines
736 (`acceptOffer`) and 970 (`acceptSoonerAlert`). Neither is a public booking-create route. They are reached
only from `api/twilio/inbound` (an inbound-SMS webhook carrying `X-Twilio-Signature`), `app/conflicts/actions.ts`
(authenticated staff) and `api/manage/[token]/cancel` (capability token). UC-7 § Not in scope excludes
`manage/[token]/*` and any change to `createAppointment`, so this is **in-scope-correct**, recorded here only
so the next reader does not have to re-derive it.

### 3. Is it really fail-open? — **Yes**

`rateLimit`'s `catch` (`src/lib/rate-limit.ts:50-52`) returns `{ ok: true, retryAfter: 0 }` with no rethrow
and no conditional. The `try` encloses `getRedisClient()` itself, so a missing-credentials throw is caught
too, not just a transport error. AC-51 exercises both the bare `rateLimit` and `checkBookingRateLimit` with
the mock throwing. A Redis outage therefore allows every booking — BR-5 as required, and the
`connect-prompt-event` house precedent (S3).

### 4. Does log mode refuse nobody, and is the default log? — **Yes to both, verified behaviourally**

`getRateLimitMode()` returns `"enforce"` only on an exact `RATE_LIMIT_MODE === "enforce"`, and `"log"` for
every other value including unset. Reading is not proof, so a throwaway probe
(`tests/anchored/zz-verifier-probe.test.ts`, run then deleted; source kept outside the repo) asserted it:

- **P1** — in log mode, six over-cap calls emit `[rate-limit] booking would-block` with `{ mode: "log", ip: "7.7.7.7" }`. Exit 0.
- **P2** — with `RATE_LIMIT_MODE` deleted from `process.env`, `getRateLimitMode()` is `"log"` and seven over-cap calls all return `ok: true`. Exit 0.

So the default is log, not enforce, and nobody is refused while it holds. **But no shipped criterion pins
either property** — see flags F1 and F3.

### 5. Is the guard before the side effects? — **Yes, in both routes**

| Route | Runs before the guard | Guard | Runs after |
|-------|----------------------|-------|-----------|
| `bookings/create` | `req.json()`, Zod parse, `startsAt` validity, `getShopBySlug`, `isBookingBlocked`, `normalizePhoneNumber`/`normalizeEmail` | line 120 | `createAppointment` (185), confirmation SMS + email, Stripe |
| `appointments` | `req.json()`, Zod parse, `startsAt` validity, `getShopBySlug`, `normalizePhoneNumber`/`normalizeEmail` | line 68 | `createAppointment` (93), confirmation SMS + email |

In both, the guard sits immediately before the `try` block that holds every money and message side effect.
Nothing billable precedes it. The phone handed to the limiter is the **normalized** one, which closes the
format-variant bypass a raw body value would have left open (`07…` and `+447…` would otherwise be two
counters).

### 6. Hallucinated dependencies? — **None**

`@upstash/ratelimit` appears nowhere in `package.json` or `pnpm-lock.yaml`. Only `@upstash/redis@^1.36.1`
(`package.json:50`) is present, which is Shape A as selected (D2) and spike finding S4. The anchored test
mocks `@/lib/redis` and the appointments route's data deps only — `@/lib/queries/shops`,
`@/lib/queries/appointments`, `@/lib/messages`, `@/lib/manage-tokens` — and imports the **real**
`@/lib/rate-limit` under test. **No hallucinated dependency.**

## 4. Flags

All five are coverage, drift or documentation flags. **In every case the shipped behaviour is correct** — I
verified the two uncovered behaviours myself (probes P1/P2) rather than inferring them. No business rule is
unmet. Nothing here is a fix to apply at VERIFY; F1 to F3 are for the DRIFT AUDIT and RETRO to rule on.

**F1 — BR-4's first half has no criterion.** BR-4 is "the System *records a would-block event* **and**
refuses nobody". AC-50 asserts only the second half (`results.every(ok)`), and the V1 plan's own AC-50 row
promised more: "the 6th IP call returns `ok:true` **and a would-block line is logged**". The log line is what
TC2 reads during the log-only week, so the untested half is the half the rollout depends on. Behaviour
confirmed correct by probe P1.

**F2 — BR-7 is verified on one route only.** AC-53 drives the real `appointments` POST to a 429. Nothing
executes `bookings/create`'s refusal; AC-52 only greps its source for the call string and the
`createAppointment` ordering. Mutation test: changing `bookings/create`'s refusal to `{ status: 400 }` with
no `Retry-After` header **leaves all seven ACs at exit 0**. The V1 plan said AC-52 and AC-53 would "drive the
real route handlers (POST) … invoked once per route POST with a seeded over-cap state → 429"; the shipped
AC-52 is a source-text assertion instead. This is the weaker instrument, and the gap is exactly where
`bookings/create` differs from `appointments` (it is the Stripe path).

**F3 — the default mode is unpinned.** Mutation test: rewriting `getRateLimitMode` to
`=== "log" ? "log" : "enforce"` — which makes an unset env mean *enforce* — **leaves all seven ACs at exit
0**. UC-7's preconditions say `RATE_LIMIT_MODE` "is set to `log` or `enforce`", so a default is not a stated
business rule and this is not a criterion failure. It is still load-bearing: TC2 and the V1 plan's rollout
section both specify shipping with the variable **unset**, relying on the default. A regression here would
start refusing customers on deploy instead of observing them, silently.

> Recommended, for the RETRO to decide and not written into the shipped spec: one criterion covering
> the would-block log line in log mode with the env unset would close F1 and F3 together, and extending
> AC-53's instrument to both routes would close F2. Raised here and in the contract only.

**F4 — shape drift, cosmetic.** Shape A1 and breadboard N2 specify `rateLimit(...)  → { ok, remaining,
retryAfter }`. The implementation returns `{ ok, retryAfter }`; `remaining` was dropped. Nothing reads it and
no criterion needs it. For the drift audit as an EVOLUTION at the PLAN layer.

**F5 — guard placement drift, an improvement.** Shape A3 says the guard is called "at the top of" each
route; the V1 plan then corrects itself to "after the body parses and the phone is known". The
implementation follows the plan, not A3. This is necessary — the per-phone key needs the normalized phone —
and better, because a malformed body costs no Redis round-trip. It also still satisfies UC-7 and AC-52,
which both specify "before `createAppointment`" rather than "first". EVOLUTION, no decision owed.

## 5. Human checks

| # | Check | Result |
|---|-------|:------:|
| TC1 | Six rapid `POST /api/bookings/create` from one IP in a minute, `RATE_LIMIT_MODE=enforce`; the sixth returns 429 with `Retry-After`, the fifth succeeds | **BLOCKED** |
| TC2 | During the log-only week on production (`RATE_LIMIT_MODE` unset), `[rate-limit] booking would-block` lines appear and no customer is refused | **BLOCKED** |

Not inferred from the unit tests. The reasons, stated precisely, because a deploy *does* exist:

- **TC1.** Redis here is Upstash over REST (`src/lib/redis.ts` needs `UPSTASH_REDIS_REST_URL`/`_TOKEN`), so
  there is no local Redis to stand up — the choice is a real Upstash instance or none. PR #141 has a green
  Vercel preview, but running TC1 against it needs two things outside a code verifier's remit: setting
  `RATE_LIMIT_MODE=enforce` on a deployed environment and redeploying, and creating **five real bookings**,
  each firing a real SMS and email and, on this route, a Stripe call. This verification is explicitly a
  no-SMS, no-email exercise. Separately, the instrument does not exist yet: `bruno/` holds *TC1 Cron
  reachability*, *TC5 Dedup*, *TC6 Email failure* and *TC7 SMS failure*, and **no UC-7 rate-limit case**.
- **TC2.** A production observation over a week that has not started. Not available to any session today.

**To unblock:** the owner (or a session with that authority) adds a Bruno case for UC-7, points it at a
preview with `RATE_LIMIT_MODE=enforce` and a disposable shop, and runs the six POSTs. TC2 opens when the
log-only week starts on production. Per the UC-5 precedent, **#140 should stay OPEN until TC1 and TC2 are
confirmed.**

## 6. Trajectory flags

1. **The prompt's own premises were stale in two places, both harmless.** It described the branch as "one
   commit, no PR yet" — there are two commits (`2a0d464` implementation, `b52e2c4` loop records) and PR #141
   is open — and it called `rate-limit.ts` "a new untracked file", when `2a0d464` tracks it. The warning the
   staleness carried was still right for the right reason: a stash would have taken the limiter away with
   the guard and proved nothing about the wiring. The revert method was used and worked first time, so the
   UC-6 friction lesson (`proj-astro--verify-prompt-stash-method-on-committed-fix.md`) held.
2. **The V1 plan over-promised the test twice** (F1, F2) — the same shape as the UC-6 drift audit's finding
   that "the V1 plan asserted two false things, and no gate can contradict a plan". Two waves running, two
   recurrences: worth a RETRO pattern on checking the shipped test against the plan's own AC table before
   declaring IMPLEMENT done, since both gaps are visible from that one comparison.
3. **A source-text criterion bought less than it looked like it did.** AC-52 discriminates (check 1) but
   cannot see a wrong status code (F2). Related to the existing pattern
   `criterion-must-walk-the-defect-path`; recording the reuse is for the RETRO.
4. No friction signal of my own to log. The gates were accurate, the `-t` filters isolated cleanly, and
   `verify-from-archive-export` was considered and judged unnecessary — the working tree is this repo's only
   worktree and was clean at `b52e2c4`, and an export would have needed its own `pnpm install`. Clean-tree
   assertion plus an md5 manifest before and after each mutation gave the same guarantee more cheaply.

## 7. Evidence

Logs under
`/tmp/claude-1000/-mnt-d-Dropbox-Obsidian-second-brain/1f62bc1c-ff28-4834-81b4-a7ea7e415945/scratchpad/uc7/`:
`AC-4*.log`/`AC-5*.log` (criteria), `gate-check.log`, `gate-blocklist.log`, `gate-anchored.log`,
`gate-anchored-final2.log` (gates), `disc/AC-*.log` (discrimination), `mut-AC-*.log` (F3 mutation),
`mut2-AC-*.log` (F2 mutation), `probe.log` and `probe-source.test.ts` (P1/P2), `backup/pre.md5` (restore
manifest). Scratchpad only; nothing written into the repository but this report and the loop records.

---

# VERIFY V2 — AC-54 and AC-55 (UC-7, #140)

**Verdict: PASS WITH FLAGS.**

**Date:** 2026-10-27. **Phase:** 3 VERIFY (re-verify of the two V2 criteria). **Branch:**
`feat/140-rate-limit-booking` at `6f7e6bc` (base `380eca6` = `master`). **PR:**
[#141](https://github.com/hightowerr/proj-astro/pull/141), OPEN.
**Verifier:** fresh session, independent. Did not implement this slice.
**Scope:** V2 added AC-54 and AC-55 to close V1's coverage flags F1–F3. Per the verify prompt this run
re-checks **all of AC-47 to AC-55** and re-runs the two mutations check 7 names. **No source file is changed
by this verification** — three files were altered for the discrimination and mutation checks, each restored
from a backup, with `git status --short` and `git diff HEAD --stat` confirmed empty after every restore.

## 1. Criteria — the exit code is the evidence

Each command selects exactly one test; spot-checked AC-47 and AC-55 both report `1 passed | 8 skipped (9)`,
so no `-t` filter matched the describe block (the file now holds 9 criteria).

| AC | Behaviour | Slice | Exit |
|----|-----------|:-----:|:----:|
| AC-47 | Refuses over the per-IP cap, enforce mode (BR-1) | V1 | **0** |
| AC-48 | Refuses over the per-phone cap, enforce mode (BR-2) | V1 | **0** |
| AC-49 | Allows a caller within both caps (BR-3) | V1 | **0** |
| AC-50 | Allows every call in log mode (BR-4, second half) | V1 | **0** |
| AC-51 | Allows the call when Redis fails (BR-5, fail-open) | V1 | **0** |
| AC-52 | Limiter applied to both booking-create routes (BR-6) | V1 | **0** |
| AC-53 | `appointments` refusal is HTTP 429 + retry hint (BR-7) | V1 | **0** |
| AC-54 | Would-block log line + unset-env `log` default (BR-4 log half; F1 + F3) | V2 | **0** |
| AC-55 | `bookings/create` refusal is HTTP 429 + retry hint (BR-7 Stripe path; F2) | V2 | **0** |

9/9 at exit 0.

## 2. Gates

| Gate | Result | Detail |
|------|:------:|--------|
| `pnpm check` | **PASS** (exit 0) | 0 errors, 2 warnings — the two declared pre-existing `import/order` warnings in `src/app/app/settings/services/actions.ts:9` and `src/lib/messages.ts:12`. No new warning for `@/lib/rate-limit`. |
| `pnpm blocklist` | **PASS** (exit 0) | `blocklist: pass (6 commits checked against origin/master)`. `BASE` left unset. |
| `pnpm test:anchored` | **PASS** (exit 0) | **65/65 across 9 files**, including `criteria-isolation.test.ts`. Matches the expected count. |

## 3. Adversarial checks

1. **Discrimination (not `git stash`).** Backed up both route files, `git checkout 380eca6 --
   src/app/api/appointments/route.ts src/app/api/bookings/create/route.ts` (guard gone in both, `grep -c
   checkBookingRateLimit` = 0; `rate-limit.ts` kept), re-ran all nine, restored, `git status` empty. With the
   guard removed: **AC-52, AC-53 and AC-55 FAIL**; AC-47 to AC-51 and **AC-54 pass** (AC-54 exercises the
   limiter's mode default, which has no route wiring, so it correctly stays green). The three route-wiring
   criteria walk the real change; none is vacuous.
2. **No unlimited twin.** `grep -rln "createAppointment(" src/app/api` returns the two guarded routes plus two
   `.test.ts` files; no third public booking-create route. (V1 confirmed `slot-recovery`'s callers sit behind
   a Twilio signature, staff auth or a manage token — out of UC-7 scope.)
3. **Fail-open.** `rateLimit`'s `catch` (`rate-limit.ts:50-52`) returns `{ ok: true, retryAfter: 0 }`; the
   `try` encloses `getRedisClient()` itself. A Redis outage allows every booking (BR-5).
4. **Log-mode default.** `getRateLimitMode()` returns `"enforce"` only on an exact `=== "enforce"`; unset or
   any other value is `"log"`. Now pinned behaviourally by AC-54.
5. **Guard before side effects.** Both routes call `checkBookingRateLimit(req, phone)` after validation / shop
   lookup / phone normalization and before `createAppointment` and any SMS/email/Stripe call
   (`bookings/create` line 120, `appointments` line 68). The key is the normalized phone.
6. **No hallucinated dependency.** `@upstash/ratelimit` appears nowhere in `src`, `tests`, or `package.json`
   (only `@upstash/redis@^1.36.1`). The test mocks `@/lib/redis` and the route data deps, importing the real
   `@/lib/rate-limit`.

**7. Do the V2 criteria close the gaps the V1 mutations exposed? — YES.**

| Mutation | Change | Result | Verdict |
|----------|--------|--------|:-------:|
| F3 / AC-54 | `getRateLimitMode` → unset means `enforce` (`=== "log" ? "log" : "enforce"`) | **AC-54 FAIL** (exit 1); AC-50 stays green | closes F3 |
| F2 / AC-55 | `bookings/create` refusal → `{ status: 400 }`, no `Retry-After` | **AC-55 FAIL** (exit 1); **AC-53 stays green** | closes F2 |

Both mutations now turn a test red where V1 left all criteria green. The two routes are checked
independently (AC-55 fails without disturbing AC-53). F1 (BR-4's would-block log line) is closed by AC-54,
which asserts the `[rate-limit] booking would-block` line with `mode: "log"`. Neither V2 criterion is vacuous.
Both files restored, `git diff HEAD --stat` empty.

## 4. Flags

The V2 criteria do what they were added to do: **F1, F2 and F3 are now covered** and each is pinned by a
discriminating criterion. The remaining flags are unchanged from V1 and already ruled on:

- **F4 (cosmetic, EVOLUTION)** — `rateLimit` returns `{ ok, retryAfter }`; the shape's `remaining` was
  dropped. Nothing reads it; no criterion needs it.
- **F5 (improvement, EVOLUTION)** — the guard sits after body parse and phone normalization rather than "at
  the top"; necessary for the per-phone key and captured by the V1 plan. Still before `createAppointment`.

No business rule is unmet. Nothing to fix at VERIFY.

## 5. Human checks

| # | Check | Result |
|---|-------|:------:|
| TC1 | Six rapid `POST /api/bookings/create` from one IP in a minute, `RATE_LIMIT_MODE=enforce`; the sixth returns 429 with `Retry-After`, the fifth succeeds | **BLOCKED** |
| TC2 | During the log-only week on production (`RATE_LIMIT_MODE` unset), `[rate-limit] booking would-block` lines appear and no customer is refused | **BLOCKED** |

Unchanged from V1 and not inferred from the unit tests. Redis here is Upstash over REST
(`UPSTASH_REDIS_REST_URL`/`_TOKEN`), so there is no local Redis to stand up, and no UC-7 rate-limit Bruno case
exists. TC1 on a preview needs `RATE_LIMIT_MODE=enforce` on a deployed env plus five real bookings (real
SMS/email/Stripe); TC2 awaits the production log-only week. **#140 stays OPEN until the owner confirms TC1 and
TC2** (UC-5 precedent).

## 6. Trajectory flags

1. The verify prompt is accurate for V2: its check-7 mutations both discriminated first time, and its warning
   that AC-54 stays green with the guard removed (it tests the limiter, not the wiring) held exactly.
2. `pnpm blocklist` now reports 6 commits against `origin/master` (V1 recorded 2) — expected, the branch
   grew by the V2 and loop-record commits. No defect.
3. No friction of my own. The working tree was clean at `6f7e6bc` before the first command and after the
   last; clean-tree assertion plus per-mutation restore gave the guarantee without an archive export.

## 7. Evidence

Commands run in the repository working tree at `6f7e6bc`. Route backups during the discrimination and
mutation checks kept in the session scratchpad under `backup/`; every restore confirmed by `git checkout HEAD
-- <paths>`, `git status --short` empty and `git diff HEAD --stat` empty. Nothing written into the repository
but this report and the loop records.
