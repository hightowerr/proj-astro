# VERIFY — job-leases (#236), UC-2 V1

**Verdict: PASS WITH FLAGS.** Branch `feat/236-job-leases`, commit under test `08b7dbf`, wave base
`7d86d30`. Run 2026-12-23/24 in a fresh session with no implementing context (rule 1).

AC-125 to AC-131 each exit 0 and each isolate. Five gates pass. Six of the seven prescribed mutations
discriminate; **mutation 7 does not** (flag F1): no criterion pins BR-8's fifteen minutes. Five
adversarial checks pass. TC5 stays BLOCKED until the owner deploys.

## Method

Every check ran from a `git archive` export of `08b7dbf` in the scratchpad, never in the worktree, so a
parallel session could not change a result (skill `verify-from-archive-export`). The export carries its
own `.git`, an alternates pointer to `/home/yunix/learning-agentic/ideas/proj-astro/.git/objects` for
history, a symlink to the worktree `node_modules`, and copies of `.env` and `.env.test.local`. A second
export of `origin/master` (`104cad3`) supplied the baseline. `git status` read empty in both exports and
in the worktree before and after the run. The blocklist guard fetches `origin`, so it alone ran in the
worktree, which it does not write.

`TEST_POSTGRES_URL` points at the `ep-winter-bonus` Neon branch. The production host
(`ep-little-dream`) was never touched.

## Criteria

Each command is the registry row from `docs/context/anchored-criteria.md`. Each reports
`1 passed | 6 skipped`, so each selects one test.

| AC | Criterion | Exit |
|----|-----------|:----:|
| AC-125 | System runs a job when no run holds its lease, and frees the lease when the run ends | 0 |
| AC-126 | System reports a skipped run and does no work while another run holds an unexpired lease | 0 |
| AC-127 | System takes over an expired lease and runs the job | 0 |
| AC-128 | System frees the lease when the job's work fails | 0 |
| AC-129 | System leaves another run's lease in place when a run frees its own | 0 |
| AC-130 | System builds every scheduled job route with a named lease, and no job route takes a session lock | 0 |
| AC-131 | Operator reads the job, holder and expiry of a held lease | 0 |

## Gates

| Gate | Expected | Result |
|---|---|---|
| `pnpm check` | 0 errors | **0 errors, 2 `import/order` warnings.** Both warnings reproduce on the `master` export, same two files and lines |
| `pnpm test:anchored` | 18 files, 163 tests | **18 files, 163 tests, all pass** |
| `pnpm vitest run` | 896/898 | **896 passed, 2 failed of 898.** The two are `email-template-rendering > preserves HTML structure after rendering` and `appointments/route > creates an appointment and returns 200`; both fail on the `master` export too |
| `BASE=7d86d30 pnpm blocklist` | pass | **pass (2 commits checked against `7d86d30`)**, the wave's own commits only (rule 14) |
| `pnpm db:generate` | "No schema changes" | **"No schema changes, nothing to migrate".** `drizzle/0053_job_leases.sql` is the highest prefix and creates one table, four columns, no index and no constraint beyond the primary key |

**Method note.** A first full-suite run reported 7 failures. Five were in `reminder-job.test.ts` and
came from this session's own duplicate vitest process contending on the shared test database, not from
the wave. With one process running, the suite reports 896/898 and the five pass. Anyone re-running the
suite must confirm no second run is live (`pgrep -af "vitest run"`).

## Discrimination

Each mutation was applied in the export, the named criterion run, then `git checkout --` restored the
file and the criterion re-run.

| # | Mutation | Predicted | Result |
|---|---|---|:---:|
| 1 | `freeJobLease` deletes by `job` alone | AC-129 red | **red, green on restore** |
| 2 | Drop `setWhere` from the claim | AC-126 red | **red, green on restore** |
| 3 | Claim with `onConflictDoNothing` | AC-127 red | **red, green on restore** |
| 4 | `freeJobLease` after `await handler`, not in `finally` | AC-128 red | **red, green on restore** |
| 5 | `pg_try_advisory_lock` back in `send-reminders` | AC-130 red | **red, green on restore** |
| 6 | `send-reminders` lease renamed `send-reminders-v2` | AC-130 red | **red, green on restore** |
| 7 | `JOB_LEASE_TTL_MS = 60_000` | AC-131 red | **GREEN — does not discriminate (F1)** |

## Flags

**F1 — no criterion pins the fifteen-minute lease (BR-8). Material, not a FAIL.**
`JOB_LEASE_TTL_MS` set to 60 000 leaves AC-131 green and the whole anchored suite green (163/163).
AC-131 reads the stored expiry and compares it against the same constant it would be measuring
(`tests/anchored/uc-2-job-leases.test.ts:195-196`), so the assertion holds for any TTL. The source is
correct — `src/lib/job-lease.ts:25` is `15 * 60_000`, decision D2 — but nothing would turn red if a
later edit cut it below a run's length, which is exactly the condition BR-8 exists to prevent. Grep
confirms no other test or doc asserts the value. **Fix**: assert the literal, for example
`expect(JOB_LEASE_TTL_MS).toBe(15 * 60_000)` plus the existing window, or have AC-131 compare the
expiry against a hard 15 minutes. Small. **DRIFT AUDIT owes a ruling** — the same shape as manage-link
F5 and #230 F4 (#233): correct code, missing evidence.

**F2 — a comment now states the opposite of the code.** `src/lib/onboarding-drips.ts:149` still reads
"Called from the resolve-outcomes cron AFTER the advisory lock is released". The drips now run inside
the lease (decision D3), and the lock is gone. One line. Advisory.

**F3 — the transport test's header is stale.** `tests/anchored/uc-2-cron-execution.test.ts:2-5` still
says "AC-16 to AC-24" and "AC-16 to AC-21 and AC-23 exercise the shared transport". AC-23 is retired,
and the retirement note sits further down at `:198`. Advisory.

**F4 — dead `?lockId=` parameters remain, and two anchored suites now share a real lease.**
`tests/anchored/uc-4-jobs-history-floor.test.ts:124` and
`tests/anchored/uc-11-free-booking-scoring.test.tsx:72,84` still build a random `lockId` and pass it to
`resolve-outcomes`; `tests/e2e/outcome-resolution.spec.ts:29`,
`tests/e2e/tier-system-edge-cases.spec.ts:35,185` and `tests/e2e/tier-system-full-flow.spec.ts:48,55`
do the same. The route ignores the parameter now (deviation 3, decision D4), so those suites run under
the single real `resolve-outcomes` or `recompute-scores` lease. `fileParallelism: false` keeps one local
run safe, and all 163 anchored tests pass. The exposure is the shared staging database (#239): a real
staging run holding either lease makes those tests read `{"skipped":true,"reason":"locked"}` and fail,
with no sign of why. **Fix**: delete the dead parameters, and note in those suites that the lease is now
global per job. Not a FAIL — behaviour is correct and D4 accepted serial files. **DRIFT AUDIT owes a
ruling.**

**F5 — the architecture context still documents advisory locks.** `backend-architecture.md:13`,
`architecture-context.md:15, 39, 84, 264, 371, 440` and `env-setup.md:70` all describe
`pg_try_advisory_lock` as the mechanism, including a table row that says "Each job has a unique lock
ID". The shape's "Architecture Context Updates Needed" names only `architecture-context.md` invariants
and `env-setup.md:70`, so six of these lines are not queued. **RETRO must apply all of them** (rule 11).
Note that `env-setup.md:70` gives the broken-advisory-lock behaviour as the reason tests use the direct
Neon endpoint; adversarial check 1 shows that reason has lapsed.

**F6 — the spike names the wrong production host.** `spike.md` S3 gives production as
`ep-jolly-sun-ab0x2lpf`; the `POSTGRES_URL` in `.env` is `ep-little-dream-abj7u49o-pooler`. Both are
pooled, so the finding stands, but the identifier is wrong. Advisory.

## Adversarial checks

**1. Behind PgBouncer — PASS.** AC-125 to AC-129 each exit 0 with `TEST_POSTGRES_URL` pointed at
`ep-winter-bonus-abqpcqv2-pooler`, the same branch on its pooled host. A separate probe on that host
shows the mechanism #236 removed really does break there: ten concurrent statements land on five
distinct backends, and of eight concurrent `pg_advisory_unlock` calls after one successful lock, one
returns true and seven return false with "you don't own a lock of type ExclusiveLock". The lease claim
and the free are each one statement, so neither depends on which connection serves it.

**2. Concurrency — PASS.** Two `claimJobLease` calls fired with `Promise.all` on one job name: exactly
one returns a holder, and the stored row carries that holder. Four runs, four times one winner. The
loser is the call that reaches the `on conflict do update` path, where `setWhere` refuses an unexpired
row.

**3. Nothing else changed — PASS.** `git diff -w 7d86d30 08b7dbf -- src/app/api/jobs` holds only lock
removal, the import lines that followed from it, the `defineCronRoute` call, two `onSkipped` blocks and
two comments. No job's selection, batch size, query, write or message changed (UC-2 BR-4). Two ordering
notes, both decision D3 and both documented in the code: in `resolve-outcomes` the history-floor check
now runs inside the lease rather than before the lock, and `processOnboardingDrips` now runs inside the
lease rather than after the unlock. Neither changes what either does.

**4. R5 — PASS, proved live, not only by reading.** With a lease row held, `recompute-scores` answers
`{"skipped":true,"reason":"locked","processed":0,"errors":0,"errorDetails":[]}` and
`scan-calendar-conflicts` answers `{"skipped":true,"reason":"locked"}` plain and
`{"skipped":true,"reason":"locked","debug":{"enabled":true,"decisionLimit":5,"shops":[]}}` with
`?debug=1&debugLimit=5`. Each matches its pre-#236 body. Note that no criterion asserts the fuller
shapes: the two route tests check `skipped` and `reason` only, so R5 rests on this probe.

**5. The migration — PASS.** `package.json` sets `"build": "pnpm run db:migrate && next build"`, and
`vercel.json` overrides no build command, so a deploy migrates before it builds and production gets the
table before the new code serves. `0053_job_leases.sql` only creates a table: nothing is dropped,
altered or back-filled, and no existing row is read. Rollback needs no down migration, because the old
code ignores the table. The advisory locks stuck on production connections today need no cleanup —
nothing reads them after this deploy.

## Plan deviations

All seven rows of the V1 plan's deviation table are confirmed in the code, and all seven are structural.
No behaviour deviation was found, so no decision is owed under rule 5.

## Human check

**TC5 — BLOCKED.** Seven nightly cycles with no `"reason":"locked"` in the cron log and `job_leases`
empty between runs needs production after deploy. The owner runs it.

## Evidence

Export: `/tmp/claude-1000/s/573527084447/scratchpad/exp` at `08b7dbf`; baseline export `exp-master` at
`104cad3`. Logs for every criterion, gate, mutation and pooler run sit beside them in the same
scratchpad directory. The scratchpad is session-scoped and will be cleared.

---

# RE-VERIFY — job-leases (#236), UC-2 V1

**Verdict: PASS WITH FLAGS.** Branch `feat/236-job-leases`, commit under test `13942f9`, wave base
`7d86d30`. Run 2026-12-24 in a fresh session with no implementing context (rule 1).

Scope, as the prompt sets it: AC-125 to AC-131, mutation 7, the F2 to F4 edits, and `pnpm test:anchored`.

All seven criteria exit 0 and each isolates. **Mutation 7 now discriminates, so F1 is CLOSED.** The F2,
F3 and F4 edits each do what the drift audit claims. The anchored gate reports 18 files and 163 tests.
One new flag, **F7**: a fourth caller still carries F4's dead `?lockId=`, and the drift audit never ruled
on it. TC5 stays BLOCKED until the owner deploys.

## Method

Every check ran from a `git archive` export of `13942f9` in the scratchpad, never in the worktree, so a
parallel session could not change a result (skill `verify-from-archive-export`). The export carries its
own `.git`, an alternates pointer to `/home/yunix/learning-agentic/ideas/proj-astro/.git/objects` for
history, and symlinks to the worktree `node_modules`, `.env`, `.env.local` and `.env.test.local`. The
export's `origin` is the shared repository as a local path, because the blocklist script fetches it, so
this run needed no worktree command at all. `git status` read empty in the export and in the worktree
before and after the run.

`TEST_POSTGRES_URL` points at the `ep-winter-bonus` Neon branch, the non-pooled host. The production
host was never touched. No second vitest process ran, so no run contended on the test database.

## Criteria

Each command is the registry row from `docs/context/anchored-criteria.md`. Each reports
`1 passed | 6 skipped`, so each selects one test.

| AC | Criterion | Exit |
|----|-----------|:----:|
| AC-125 | System runs a job when no run holds its lease, and frees the lease when the run ends | 0 |
| AC-126 | System reports a skipped run and does no work while another run holds an unexpired lease | 0 |
| AC-127 | System takes over an expired lease and runs the job | 0 |
| AC-128 | System frees the lease when the job's work fails | 0 |
| AC-129 | System leaves another run's lease in place when a run frees its own | 0 |
| AC-130 | System builds every scheduled job route with a named lease, and no job route takes a session lock | 0 |
| AC-131 | Operator reads the job, holder and expiry of a held lease | 0 |

## Gates

| Gate | Expected | Result |
|------|----------|:------:|
| `pnpm check` | 0 errors | **0 errors, 2 warnings** — the same two `import/order` lines as `master`, in `settings/services/actions.ts:9` and `lib/messages.ts:14`. Neither file is in the wave. |
| `pnpm test:anchored` | 18 files, 163 tests | **18 files, 163 tests, all pass** |
| `BASE=7d86d30 pnpm blocklist` | pass | **pass (5 wave commits checked)** |

`pnpm vitest run` and `pnpm db:generate` were not re-run. The drift commit adds no migration, and its one
source edit is a doc comment in `src/lib/onboarding-drips.ts`; every test file it touches lives in
`tests/anchored`, which the anchored gate covers whole.

## Discrimination — mutation 7

**Mutation 7 — DISCRIMINATES. F1 is CLOSED.** `JOB_LEASE_TTL_MS = 60_000` turns AC-131 red:
`AssertionError: expected 60000 to be 900000`. Restoring `15 * 60_000` turns it green.

The verifier added **mutation 7b** to test the other half of the rule. `claimJobLease` writes
`now + 60_000` while the exported constant stays at fifteen minutes. AC-131 turns red:
`AssertionError: expected 60011 to be greater than 840000`. Restoring it turns it green.

So the test pins both halves of BR-8: the constant the module publishes, and the expiry the claim
actually stores. Neither can drift alone. The fix works because AC-131 now compares against a literal
fifteen minutes declared inside the test, not against the constant it measures.

## The drift audit's edits

**F2 — CLOSED.** `src/lib/onboarding-drips.ts:149` now reads "Called from the resolve-outcomes cron after
outcome resolution, inside that job's lease (#236 decision D3)." The code agrees:
`resolve-outcomes/route.ts:283-291` calls `processOnboardingDrips` in the body's own `finally`, and
`cron-route.ts:99-103` frees the lease in the factory's `finally`, after the body returns. Drips
therefore run inside the lease.

**F3 — CLOSED.** `tests/anchored/uc-2-cron-execution.test.ts` now names "AC-16 to AC-22 and AC-24", and
records that AC-23 is retired and that AC-125 to AC-131 live elsewhere. The file declares nine tests:
AC-16 to AC-22, AC-24 and one helper. No test claims AC-23. The header matches the file.

**F4 — CLOSED as it was written.** No file under `tests/anchored` carries `lockId` any more. Both edited
call sites now request `/api/jobs/resolve-outcomes` plain, and each carries a comment naming the one real
lease. The three e2e specs still carry theirs, which the drift audit parked as tech debt:
`outcome-resolution.spec.ts:22,29`, `tier-system-edge-cases.spec.ts:35,185` and
`tier-system-full-flow.spec.ts:48,55,86,234`.

## Flags

**F7 — a fourth caller still passes a dead `?lockId=`, and no ruling covers it.**
`src/app/api/jobs/resolve-outcomes/route.test.ts:18,68` builds a random `testLockId` and passes it to the
route. That file uses the real database through `requirePostgresUrl`, imports the real route, and mocks
neither `claimJobLease` nor `freeJobLease`, so it runs under the one real `resolve-outcomes` lease. It is
F4's defect exactly, with F4's staging exposure (#239): a real staging run holding that lease makes it
read `{"skipped":true,"reason":"locked"}`.

Three things hold it up today. Its `runResolveOutcomes` retries ten times with a 100 ms wait,
`fileParallelism: false` keeps one local run serial, and the parameter is inert. So the file passes, and
F7 is **not a FAIL**.

The reason it survives is that VERIFY's F4 listed five files by name — two anchored suites and three e2e
specs — and the drift audit fixed what F4 named. This file is neither an anchored suite nor an e2e spec,
so no ruling reached it. **DRIFT AUDIT owes a ruling**: fix it with the anchored suites, or park it with
the e2e specs under #239.

**F5 — still open, still RETRO's.** Seven context lines document advisory locks. Nothing in this commit
changes them. Rule 11 puts them in RETRO.

**F1, F2, F3, F4, F6 — CLOSED**, F1 by mutation 7 above, F2 to F4 by the section above it, F6 by the
spike correction in `docs/shaping/job-leases/spike.md`.

## Nothing else changed

`git diff 08b7dbf 13942f9` touches eleven files: five documents, one source file and four tests. The
source edit is a doc comment. The test edits add the fifteen-minute assertion, drop two dead `lockId`
builders and correct two header comments. No job's selection or work changed, and no runtime path
changed at all, so the VERIFY findings at `08b7dbf` still stand for everything this section does not
re-run.

## Human check

**TC5 — BLOCKED.** Seven nightly cycles with no `"reason":"locked"` in the cron log, and `job_leases`
empty between runs, needs production after deploy. The owner runs it.

## Evidence

Export: `/tmp/claude-1000/s/143215012348/scratchpad/exp-13942f9` at `13942f9`, with
`job-lease.ts.bak` beside it as the mutation backup. The scratchpad is session-scoped and will be
cleared.
