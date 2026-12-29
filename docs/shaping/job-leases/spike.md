## Spike: who takes a job lock, and how (#236)

### Questions

| # | Question |
|---|----------|
| **S1** | Which code takes a session advisory lock, and where does it release it? |
| **S2** | Which connection does each call run on? |
| **S3** | Does production run behind transaction pooling? |
| **S4** | Why did no criterion catch a stuck lock? |
| **S5** | How long can a run last? |

### Findings

**S1 — every hit, classified (heuristic H6).** `grep -rn advisory src --include=*.ts` outside tests: 12 files.

| File | Class | Lock / unlock |
|---|---|---|
| `jobs/send-confirmations/route.ts` | job lock | `:15` / `:46` |
| `jobs/send-reminders/route.ts` | job lock | `:12` / `:64` |
| `jobs/send-email-reminders/route.ts` | job lock | `:15` / `:69` |
| `jobs/expire-confirmations/route.ts` | job lock | `:26` / `:73` |
| `jobs/expire-offers/route.ts` | job lock | `:21` / `:141` |
| `jobs/expire-pending-recoveries/route.ts` | job lock | `:34` / `:157` |
| `jobs/recompute-no-show-stats/route.ts` | job lock | `:14` / `:57` |
| `jobs/recompute-scores/route.ts` | job lock | `:44` / `:97` |
| `jobs/resolve-outcomes/route.ts` | job lock | `:80` / `:315` |
| `jobs/scan-calendar-conflicts/route.ts` | job lock | `:60` / `:179` |
| `jobs/connect-reengagement/route.ts` | job lock | `:16` / `:149` |
| `lib/onboarding-drips.ts:149` | comment only | — |

**S2 — connections.** `src/lib/db.ts` builds one `postgres()` client, which pools up to ten connections.
Each `db.execute` may take any of them, so the unlock can reach a connection that never held the lock.
`pg_advisory_unlock` there returns false and frees nothing.

**S3 — pooling.** The local copy of the production URL (`.env.local`, `ep-little-dream-abj7u49o-pooler`) uses
the `-pooler` host, and Neon offers the pooled host by default. **Resolved 2026-12-24 by the owner:** production is the
`main` branch, `ep-jolly-sun-ab0x2lpf` (the only branch with a ShowUp Pro subscription); `ep-little-dream` is
`dev`, which `.env.local` points at. VERIFY F6 read `.env.local` as production and was itself wrong. `env-setup.md:70` already records that transaction pooling breaks
session advisory locks. Treat production as pooled. A reserved client connection does not help there,
because PgBouncer still moves each transaction to any server connection.

**S4 — the criterion.** AC-23 (`tests/anchored/uc-2-cron-execution.test.ts:188`) mocks `db.execute` to answer
`locked: false`. It never takes a real lock, so a lock that outlives its run cannot fail it. Per-route
tests take a real lock on the direct endpoint, one connection, where the defect cannot occur.

**S5 — duration.** No job route sets `maxDuration`, so every run is bounded by the platform's default
function limit. A lease longer than that limit can never expire under a live run.

### Acceptance

Complete. We can describe every lock site, why the lock sticks, why the tests missed it, and the bound on a
run's length.
