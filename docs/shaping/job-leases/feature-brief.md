# Feature brief — job leases replace session advisory locks (#236)

**Issue:** hightowerr/proj-astro#236 (labels: bug, go-live). **Date:** 2026-12-23.

## Source

> On staging on 2026-12-23, `recompute-scores` returned `{"skipped":true,"reason":"locked"}` and did nothing.
> `pg_locks` showed advisory lock `482175` held by an idle `postgres.js` connection. Every later run skipped
> until the connection was killed. — #236

> C: Lease row. — Owner, 2026-12-23, choosing the shape.

## Goal

A scheduled job never skips because an earlier run left its lock behind. Two runs of one job still never
work at the same time.

## Actors

- **Scheduler**: the platform cron, which requests each job on its schedule.
- **Operator**: the owner, who runs a job by hand and reads which job holds a lease.
- **System**: the job endpoints and the lease they claim.

## Flows (feature level)

1. A job starts, claims its lease, does its work and frees the lease.
2. A second run starts while the first holds the lease. It reports a skipped run and does nothing.
3. A run crashes and never frees its lease. The next run after the lease expires claims it and works.
4. The Operator reads which job holds a lease and until when.

## Non-goals

- **Changing what any job does.** UC-2 BR-4 still holds.
- **Schedules.** `vercel.json` does not change.
- **Alerting on skipped runs.** Worth doing; a separate issue.

## Evidence

- `spike.md` — the eleven jobs, the pooler, and why the existing criterion never saw the defect.
- `docs/context/env-setup.md:70` — session advisory locks break under transaction pooling.
- Production (`ep-jolly-sun`) offers the pooled host by default; no advisory lock was held on 2026-12-23.
