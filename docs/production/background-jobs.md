# Background Jobs — Schedule and Held Jobs

Related: [UC-2](../use-cases/UC-2-scheduler-executes-a-job.md), #118, #120.

Vercel Cron requests a job path with `GET` and presents `CRON_SECRET` as a bearer token. An operator
runs the same job with `POST` and the `x-cron-secret` header. Both transports carry the same authority.

## Scheduled jobs

| Path | Schedule (UTC) | Why it is safe to schedule |
|------|----------------|----------------------------|
| `/api/jobs/send-email-reminders` | `0 2 * * *` | Selects a forward window only. |
| `/api/jobs/recompute-scores` | `0 2 * * *` | Recomputes derived scores. Idempotent. |
| `/api/jobs/recompute-no-show-stats` | `0 2 * * *` | Recomputes derived aggregates. Idempotent. |
| `/api/jobs/send-reminders` | `0 3 * * *` | Selects a forward window only. |
| `/api/jobs/send-confirmations` | `5 3 * * *` | Selects 24 to 48 hours ahead. |
| `/api/jobs/scan-calendar-conflicts` | `0 4 * * *` | Writes conflict records. Sends nothing. |
| `/api/jobs/expire-offers` | `10 4 * * *` | Offer loop refuses a passed slot (#120, invariant 34); 25 per run caps each burst. Only future-slot openings produce an SMS. |
| `/api/jobs/expire-pending-recoveries` | `20 4 * * *` | Same guard; acts only on recoveries abandoned past the 2 h TTL, 25 per run. |
| `/api/jobs/resolve-outcomes` | `30 4 * * *` | Bounded by `JOBS_HISTORY_FLOOR` (#128, invariant 35): acts on no appointment dated before the floor, so no pre-floor history is resolved or voided. |
| `/api/jobs/expire-confirmations` | `40 4 * * *` | Bounded by `JOBS_HISTORY_FLOOR` (#128): cancels/refunds no confirmation whose deadline precedes the floor. 25 per run. |
| `/api/jobs/connect-reengagement` | `0 5 * * *` | One reminder email to a merchant who began Stripe onboarding 24–48 h ago and has not finished. Window-bounded and deduped (`connectReengagementSentAt`), so the first run reaches only shops in that window. |

**`JOBS_HISTORY_FLOOR` must be set in production before `resolve-outcomes` and `expire-confirmations` run, or each fails closed with 500.** Set it to the go-live date.

**Cadence note.** Every job runs daily at launch, because the current Vercel plan limits cron
frequency to once per day. Post-launch, on a plan or external scheduler that allows it, restore the
responsive targets: `*/15 * * * *` for `expire-offers` and `expire-pending-recoveries`, hourly for
`expire-confirmations`. Cadence is a one-line `vercel.json` edit; defer until real volume makes
latency a felt problem.

## Held jobs

None. Every background job now carries a schedule. `connect-reengagement` was the last held job;
it was scheduled on 2026-10-20 after the owner decided the campaign should run.

## Running one job by hand

```bash
curl -X POST "https://www.showup.dev/api/jobs/<job>" \
  -H "x-cron-secret: $CRON_SECRET"
```

Inspect a held job's backlog before the first run. The job reports what it changed in its response body.

## Not scheduled jobs that are not held

- `/api/jobs/offer-loop` — called in process by `slot-recovery.ts` and `sooner-swap.ts`. It keeps its own
  `x-internal-secret` guard.
- `/api/jobs/resend-booking-confirmation` — a verification helper for TC5.
