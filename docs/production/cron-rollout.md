# Cron Rollout Runbook

How to turn the background jobs on in production safely, in waves. Related: [UC-2](../use-cases/UC-2-scheduler-executes-a-job.md), [background-jobs.md](./background-jobs.md), #118, #120, #128, #122.

Enable the jobs in waves. Observe each wave before starting the next. The reversible jobs are already
live. The jobs that send a message, cancel a booking or move money get a human-observed first run.

**Cadence.** Every job runs **daily** at launch. The current Vercel plan caps cron frequency at once
per day, so the responsive targets (`*/15` for the offer-expiry jobs, hourly for `expire-confirmations`)
are the post-launch goal, not the launch config. This does not change the steps below — each wave's
manual run and its PASS/STOP criteria are the same whatever the cadence. Revisit frequency once real
volume makes latency a felt problem (upgrade the plan or add an external scheduler).

## Prerequisites

- Hold the production `CRON_SECRET`. Run `vercel env pull --environment=production`, then read it from `.env.production`.
- Set environment variables below in **production** scope, then redeploy so the running app reads them.

```bash
export BASE=https://www.showup.dev
export CRON_SECRET='<production value>'
```

## There is no dry-run

Running a job by hand executes it for real. Each new job is bounded, so one run is safe to observe:

- `expire-offers`, `expire-pending-recoveries`, `expire-confirmations`: 25 rows per run.
- `resolve-outcomes`: 200 rows per run.
- `connect-reengagement`: only shops whose onboarding began 24 to 48 hours ago, each emailed once.

Read the JSON response after each manual run. The counts are the evidence.

## Never hand-run these for a test

`send-reminders`, `send-email-reminders` and `send-confirmations` message real customers. They are
already scheduled. Do not `POST` them with a valid secret to "check" them. Use `recompute-no-show-stats`
for an authorisation smoke test — it sends nothing.

---

## Wave 0 — already live

Six jobs ship with the #118 transport fix and already carry a schedule: `recompute-scores`,
`recompute-no-show-stats`, `send-email-reminders`, `send-reminders`, `send-confirmations`,
`scan-calendar-conflicts`. No action. Confirm each logs a 200 in the Vercel cron log.

---

## Wave 1 — offer-expiry jobs (PR #127)

Jobs: `expire-offers`, `expire-pending-recoveries`. These send SMS through the offer loop. The #120
guard makes a stale offer impossible, because the loop refuses a slot that has passed.

1. Merge PR #127. Confirm the production deployment finishes and is promoted.
2. Run each once and read the counts:

```bash
curl -s -w '\n%{http_code}\n' -X POST "$BASE/api/jobs/expire-offers" -H "x-cron-secret: $CRON_SECRET"
curl -s -w '\n%{http_code}\n' -X POST "$BASE/api/jobs/expire-pending-recoveries" -H "x-cron-secret: $CRON_SECRET"
```

- **PASS**: HTTP 200. `errors` is empty. `triggered` is at or below `expired`. No customer reports an offer for a past slot.
- **STOP**: any `errors` entry, or a customer receives an offer for a slot that has passed. Reopen #120.

---

## Wave 2 — history-floor jobs (PR #129)

Jobs: `resolve-outcomes`, `expire-confirmations`. `expire-confirmations` **refunds deposits**, so it
carries the most risk.

1. **Set `JOBS_HISTORY_FLOOR` first.** Use the go-live date, so no pre-floor history is touched.

```bash
vercel env add JOBS_HISTORY_FLOOR production   # value: an ISO date, e.g. 2026-10-20
```

2. Merge PR #129. Confirm the deployment finishes and is promoted. Without the variable each job
   returns 500 and does nothing.
3. Verify the fail-closed guard, then run each once:

```bash
# resolve-outcomes: resolves outcomes, records no-shows. No refunds.
curl -s -w '\n%{http_code}\n' -X POST "$BASE/api/jobs/resolve-outcomes" -H "x-cron-secret: $CRON_SECRET"

# expire-confirmations: cancels and REFUNDS up to 25 past-deadline confirmations. Read carefully.
curl -s -w '\n%{http_code}\n' -X POST "$BASE/api/jobs/expire-confirmations" -H "x-cron-secret: $CRON_SECRET"
```

- **PASS**: HTTP 200. `resolve-outcomes` `errors` empty and `noShowsDetected` matches the number of genuine recent no-shows. `expire-confirmations` `refunded` and `cancelled` match the number of genuinely unconfirmed recent bookings, and `failed` is 0.
- **STOP**: `expire-confirmations` refunds or cancels an appointment that predates the floor, or one the customer attended. Remove both jobs from the schedule and widen or correct `JOBS_HISTORY_FLOOR`.

---

## Wave 3 — Connect re-engagement (PR #130)

Job: `connect-reengagement`. Sends one reminder email to a merchant who began Stripe onboarding 24 to
48 hours ago and did not finish. Deduped, so a merchant receives it once.

1. Merge PR #130. Confirm the deployment finishes and is promoted.
2. Run once and read the counts:

```bash
curl -s -w '\n%{http_code}\n' -X POST "$BASE/api/jobs/connect-reengagement" -H "x-cron-secret: $CRON_SECRET"
```

- **PASS**: HTTP 200. `sent` matches the number of merchants currently in the 24 to 48 hour window. `errors` is 0.
- **STOP**: a merchant who already finished onboarding receives the email, or `sent` is far larger than the recent sign-up rate. Remove it from the schedule.

---

## After all waves

Watch the first full nightly cycle (#122 TC2 to TC4):

- The Vercel cron log shows a 200 for each scheduled job.
- A reminder row appears in the message log for an appointment inside a reminder window.
- **No refund and no cancellation appears for any appointment that predates `JOBS_HISTORY_FLOOR`.**

Roll back one job by removing its entry from `vercel.json` and redeploying. The route and its manual
transport stay available.
