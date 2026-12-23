# Shaping — job leases replace session advisory locks (#236)

**Status:** SHAPE complete 2026-12-23. **Shape C selected by the owner.** Gate `shape:pending`.
**Rigor:** spec-anchored. Reason: the jobs resolve payments, refunds, offers and scores; UC-2 is spec-anchored.
**Surface:** backend. **Brief:** [feature-brief.md](../feature-brief.md) · **Spike:** [spike.md](../spike.md) ·
**Use case:** [UC-2](../../../use-cases/UC-2-scheduler-executes-a-job.md) (edited, not replaced)

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A run that ends, fails or crashes never blocks a later run of the same job past a fixed time | Core goal |
| R1 | Two runs of one job never work at the same time | Must-have |
| R2 | It holds behind transaction pooling and behind the client's own connection pool | Must-have |
| R3 | Every scheduled job gets it from one place, with no lock code in a job | Must-have |
| R4 | The Operator can read which job holds the lock, and until when | Must-have |
| R5 | A skipped run answers as it does today | Must-have |
| R6 | A run never frees a lock that another run holds | Must-have |

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | Each of 11 job routes calls `pg_try_advisory_lock` with one `db.execute` and `pg_advisory_unlock` with another |
| CUR2 | `defineCronRoute` authorizes the request, then calls the job; it knows nothing of locks |
| CUR3 | AC-23 mocks the lock answer |

## A: Transaction-scoped advisory lock

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | The factory wraps each job in `db.transaction` and calls `pg_try_advisory_xact_lock` first | |
| A2 | The lock ends with the transaction; the job holds one transaction for its whole run, SMS and email sends included | |

## B: Reserved connection

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | `client.reserve()`, then lock, work and unlock on that one connection | |

## C: Lease row

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **C1** | **Lease table** — `job_leases(job text primary key, holder uuid, acquired_at, expires_at)`, one migration | |
| **C2** | **Claim** — one statement: insert the row, or take it over only when `expires_at < now()`; a returned row means claimed | |
| **C3** | **Free** — delete the row where `job` and `holder` both match | |
| **C4** | **Factory** — `defineCronRoute(run, { lease: "<job>" })` claims before `run`, frees in `finally`, answers `{ skipped: true, reason: "locked" }` when the claim fails | |
| **C5** | **Adoption** — the 11 routes drop their lock code and name their lease; `resolve-outcomes` drops `lockId` | |

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | A run that ends, fails or crashes never blocks a later run of the same job past a fixed time | Core goal | ✅ | ❌ | ✅ |
| R1 | Two runs of one job never work at the same time | Must-have | ✅ | ✅ | ✅ |
| R2 | It holds behind transaction pooling and behind the client's own connection pool | Must-have | ✅ | ❌ | ✅ |
| R3 | Every scheduled job gets it from one place, with no lock code in a job | Must-have | ✅ | ✅ | ✅ |
| R4 | The Operator can read which job holds the lock, and until when | Must-have | ❌ | ❌ | ✅ |
| R5 | A skipped run answers as it does today | Must-have | ✅ | ✅ | ✅ |
| R6 | A run never frees a lock that another run holds | Must-have | ✅ | ✅ | ✅ |

**Notes:**
- A fails R4: a transaction lock is invisible except through `pg_locks`. It also holds a transaction open across external SMS and email calls.
- B fails R0 and R2: under PgBouncer transaction pooling the session state does not survive between transactions, and a crashed run strands the lock on the connection.

**Selected: C** (owner, 2026-12-23).

## Decisions

| ID | Decision | Answer | By |
|----|----------|--------|----|
| D1 | Lease shape | C, lease row | Owner, 2026-12-23 |
| D2 | Lease length | **15 minutes for every job**, longer than the platform's default function limit, so a live run never loses its lease. One value, not one per job: no route sets its own `maxDuration`. | Shape, for Owner approval at the gate |
| D3 | `resolve-outcomes` onboarding drips | Run inside the lease. Today they run after the unlock; under the factory the lease covers the whole handler. The drips have their own dedup, so the only effect is a longer lease. | Shape, for Owner approval at the gate |
| D4 | Lease name | The job's route name. `resolve-outcomes` and `recompute-scores` drop the `lockId` query parameter; tests use a fresh shop and the real name, with files run in series. | Shape, for Owner approval at the gate |

## Heuristic checks

- **H1 (every surface):** 11 routes, all through the factory (C4, C5). AC-130 pins universal adoption.
- **H2 (environment half):** the migration runs on deploy, because `build` runs `db:migrate`. No variable or secret changes. **Owner action: none.**
- **H6 (classify every hit):** spike S1 lists all 12 grep hits with a class.
- **H7 (state a job leaves):** a lease row exists only while a run holds it; a crash leaves an expired row, which the next claim takes over.
- **Grill from the outcome:** the Operator's outcome is "jobs keep running" — TC5 reads the platform cron log for a week with no `locked` skip.

## Architecture Context Updates Needed (RETRO applies)

- `architecture-context.md` invariants: a job runs only under its lease; name `job_leases` and the factory option.
- `env-setup.md:70`: the direct-endpoint note for tests stays true for other reasons only if any remain; re-check it.
