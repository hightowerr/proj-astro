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

**Cadence note.** These run daily at launch. The current Vercel plan limits cron frequency to once
per day. The post-launch target, once on a plan or external scheduler that allows it, is `*/15 * * * *`
for `expire-offers` and `expire-pending-recoveries` (responsive slot recovery). Changing the cadence is
a one-line `vercel.json` edit; no code change. Defer until real cancellation volume makes latency a felt problem.

## Held jobs

Each job below works and answers both transports. None carries a schedule. Do not add one without
clearing the stated condition first.

| Path | Held because | Condition to clear |
|------|--------------|--------------------|
| `/api/jobs/resolve-outcomes` | Selects every past appointment with no lower bound, and writes `financialOutcome`. | Clear or accept the backlog of unresolved past appointments. |
| `/api/jobs/expire-confirmations` | Cancels a booked appointment and refunds its deposit. 25 per run. | Clear the backlog of past-deadline pending confirmations. |
| `/api/jobs/connect-reengagement` | Emails merchants who have not connected Stripe. | Decide whether the campaign should run at all. |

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
