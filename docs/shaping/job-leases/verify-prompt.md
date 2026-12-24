# VERIFY prompt — job-leases (#236), UC-2

Run this in a **fresh session**, not as a subagent of the implementing session (rule 1).

**RE-VERIFY (2026-12-24, after DRIFT AUDIT):** test the head of `feat/236-job-leases`. Scope: AC-125 to AC-131, mutation 7 (`JOB_LEASE_TTL_MS = 60_000` must now turn AC-131 red), the F2 to F4 edits, and `pnpm test:anchored`. Append a RE-VERIFY section to `verify.md`.

You are the independent verifier. Branch `feat/236-job-leases` at `08b7dbf`, worktree `../proj-astro-236`.
Wave base `7d86d30`. Spec: `docs/use-cases/UC-2-scheduler-executes-a-job.md` (flows 3a to 3c, BR-7 to
BR-10, AC-125 to AC-131; AC-23 retired). Plan: `docs/shaping/job-leases/shape/wave-1/V1-plan.md`. Read
its 7-row deviation table first. Write the report to `docs/shaping/job-leases/verify.md`.

Change no source file permanently. Restore every mutation, and leave `git status` empty. Use skill
`verify-from-archive-export` if another session may touch the worktree. DB criteria need `TEST_POSTGRES_URL`
(the `ep-winter-bonus` branch, which also serves staging, #239). Never touch the production database.

## Criteria

Run each command in `docs/context/anchored-criteria.md` for AC-125 to AC-131. Each must report
`1 passed | 6 skipped`.

## Gates

- `pnpm check`: 0 errors. The 2 `import/order` warnings exist on `master`.
- `pnpm test:anchored`: expect 18 files, 163 tests.
- `pnpm vitest run`: expect 896/898. `appointments/route` and `email-template-rendering` fail on `master` too.
- `BASE=7d86d30 pnpm blocklist`: pass.
- `pnpm db:generate`: "No schema changes". `drizzle/0053_job_leases.sql` is the highest prefix and creates one table only.

## Discrimination

Each mutation must turn the named criterion red, and restoring it must turn it green.

1. `freeJobLease` deletes by `job` alone (drop the holder clause) → AC-129.
2. Drop `setWhere` from the claim → AC-126.
3. Claim with `onConflictDoNothing`, so it never takes over → AC-127.
4. Move `freeJobLease` out of `finally`, to after `await handler` → AC-128.
5. Put `pg_try_advisory_lock` back into one route → AC-130.
6. Rename one route's lease to a name other than its directory → AC-130.
7. Set `JOB_LEASE_TTL_MS` to 60 000 → AC-131.

## Adversarial checks

1. **Behind PgBouncer.** Run AC-125 to AC-129 once with `TEST_POSTGRES_URL` pointed at the `-pooler` host of
   the same test branch. They must pass, because the claim and the free are single statements.
2. **Concurrency.** Fire two `claimJobLease("x")` calls with `Promise.all`. Exactly one gets a holder.
3. **Nothing else changed.** `git diff -w 7d86d30 08b7dbf -- src/app/api/jobs` contains only lock removal,
   imports, the factory call and two comments. No job's selection or work changed (UC-2 BR-4).
4. **R5.** `recompute-scores` and `scan-calendar-conflicts` answer a held lease with their pre-#236 bodies.
5. **The migration.** Confirm `build` runs `db:migrate`, so production gets the table on deploy, and that
   the SQL is additive.

## Human check (owner, production, after deploy)

TC5: 7 nightly cycles with no `"reason":"locked"` in the cron log, and `job_leases` empty between runs.
