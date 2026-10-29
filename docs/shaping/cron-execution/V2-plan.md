# V2 Plan — Schedule

**Use case:** [UC-2](../../use-cases/UC-2-scheduler-executes-a-job.md). **Criterion:** AC-24.
**Shape parts:** C2, C3. **Depends on:** V1. Scheduling a job is pointless while the platform receives 405.

## Structure

### `vercel.json`

Remove three entries from `crons`. Six remain.

| Path | Action | Reason |
|------|--------|--------|
| `/api/jobs/send-reminders` | keep, `0 3 * * *` | Forward window only. |
| `/api/jobs/send-email-reminders` | keep, `0 2 * * *` | Forward window only. |
| `/api/jobs/send-confirmations` | keep, `5 3 * * *` | Window is 24 to 48 hours ahead. |
| `/api/jobs/recompute-scores` | keep, `0 2 * * *` | Derived and idempotent. |
| `/api/jobs/recompute-no-show-stats` | keep, `0 2 * * *` | Derived and idempotent. |
| `/api/jobs/scan-calendar-conflicts` | keep, `0 4 * * *` | No message and no money. |
| `/api/jobs/resolve-outcomes` | **remove** | Resolves all history and writes `financialOutcome` (BR-5). |
| `/api/jobs/expire-confirmations` | **remove** | Cancels a booking and refunds its deposit (BR-5). |
| `/api/jobs/expire-offers` | **remove** | Calls the offer loop, which can re-offer a past slot (BR-6). |

`connect-reengagement` and `expire-pending-recoveries` are not added. Both stay unscheduled.

### Tests

AC-24 reads `vercel.json` and asserts that `crons` holds exactly the six paths above. The assertion names
the six, so adding a tenth schedule by hand fails the criterion until someone revisits BR-5 and BR-6.

### Documentation

Add `docs/production/background-jobs.md`, naming the scheduled jobs, the five held jobs, why each is held,
the condition that clears it, and the command that runs one by hand. The owner needs that to clear a
backlog. (Drift D3, EVOLUTION: the plan first said to add a section to an existing file there, but the only
one covers email reminder deployment.)

## Gates

- `pnpm check` exits 0.
- `pnpm blocklist` passes.
- `pnpm test:anchored` passes.
- A deployment preview builds, so the schedule parses.

## Out of scope

- Clearing any backlog. The owner inspects and decides per job.
- Re-scheduling a held job. That follows its own decision once its backlog is clear.
