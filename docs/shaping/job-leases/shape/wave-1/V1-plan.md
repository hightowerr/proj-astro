# V1 plan — jobs run under a lease

**Implements:** UC-2 flows main, 3a, 3b, 3c; BR-7 to BR-10. **Criteria:** AC-125 to AC-131.
**Branch:** `feat/236-job-leases`, worktree `../proj-astro-236`. **Wave base:** set at TRIGGER.

## Files to create

| File | Purpose |
|---|---|
| `drizzle/00NN_job_leases.sql` + snapshot + journal | C1. Check the prefix is one above the highest `drizzle/*.sql` (friction: drizzle-prefix-by-snapshot-count) and read the SQL for replayed statements |
| `src/lib/job-lease.ts` | C2, C3. `claimJobLease(job, ttlMs)` returns a holder id or null; `freeJobLease(job, holder)`; `JOB_LEASE_TTL_MS = 15 * 60_000` |
| `tests/anchored/uc-2-job-leases.test.ts` | AC-125 to AC-131 |

## Files to modify

| File | Change |
|---|---|
| `src/lib/schema.ts` | `jobLeases` table: `job` text primary key, `holder` uuid, `acquiredAt`, `expiresAt` timestamptz |
| `src/lib/cron-route.ts` | C4. `defineCronRoute(handler, { lease })`: after authorization, claim; on null answer `{ skipped: true, reason: "locked" }`; else run the handler and free in `finally` |
| 11 routes under `src/app/api/jobs/` | C5. Remove `pg_try_advisory_lock` / `pg_advisory_unlock` and `try/finally` lock blocks; pass `{ lease: "<route name>" }`. `resolve-outcomes` and `recompute-scores` drop `parseLockId` |
| Per-route tests that take a real advisory lock to simulate "held" (spike S4) | Hold a lease row instead |
| `tests/anchored/uc-2-cron-execution.test.ts` | Remove AC-23; keep AC-16 to AC-22, AC-24 |
| `docs/context/anchored-criteria.md` | Register AC-125 to AC-131; mark AC-23 retired |

## Claim statement

```sql
insert into job_leases (job, holder, acquired_at, expires_at)
values ($job, $holder, now(), now() + $ttl)
on conflict (job) do update
  set holder = excluded.holder, acquired_at = excluded.acquired_at, expires_at = excluded.expires_at
  where job_leases.expires_at < now()
returning holder;
```

One statement, so it is atomic on any connection and behind PgBouncer. A returned row means claimed.

## Discrimination (for VERIFY)

- Free without the holder check → AC-129 red.
- Claim without the `expires_at < now()` guard → AC-126 red.
- Claim that never takes over an expired row → AC-127 red.
- Free outside `finally` → AC-128 red.
- One route back to `pg_try_advisory_lock` → AC-130 red.

## Deviation table (IMPLEMENT fills)

| # | Planned | Built | Why | Pattern reused |
|---|---|---|---|---|
| 1 | Factory answers `{ skipped: true, reason: "locked" }` | Adds an optional `onSkipped(req)`; `recompute-scores` and `scan-calendar-conflicts` pass their old, fuller skipped answers | R5: those two routes answered with extra fields before #236 | — |
| 2 | `lease` is an option | `lease` is **required** in `CronRouteOptions` | A job route cannot be written without a lease; only the 11 jobs call the factory | guard-by-construction |
| 3 | `resolve-outcomes` and `recompute-scores` drop `lockId` | `scan-calendar-conflicts` drops its `lockId` parser too | D4 applies to every route; the spike's table listed it but the plan named two | — |
| 4 | Migration `00NN` | `drizzle-kit generate` wrote `0051_job_leases`, colliding with `0051_payment_stripe_account_id`; renamed SQL, snapshot and journal tag to `0053`, and a second `generate` reports no changes | Known snapshot-count prefix bug (friction `drizzle-prefix-by-snapshot-count`) | — |
| 5 | Remove AC-23 from the UC-2 transport test | The transport test also mocks `@/lib/job-lease` and passes `{ lease: "uc2-transport" }` | AC-16 to AC-22 test authorization; the lease has its own DB-backed criteria | — |
| 6 | Route tests hold a lease row | Five mocked route tests mock `claimJobLease`/`freeJobLease`; the two DB route tests insert a real lease row | The mocked tests never had a real database | — |
| 7 | — | `RESOLVE_OUTCOMES_LOCK_ID`, `RECOMPUTE_SCORES_LOCK_ID` and `SCAN_CALENDAR_CONFLICTS_LOCK_ID` are no longer read | The lock ids they overrode are gone; no doc names them | — |
