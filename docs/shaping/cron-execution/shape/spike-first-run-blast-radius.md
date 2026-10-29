# Spike: First-Run Blast Radius

**Feature:** cron-execution (#118). **Date:** 2026-10-18. **Status:** complete.

## Context

No scheduled job has ever executed in production. Each job therefore faces a backlog of rows that
accumulated while the job was unreachable. The first successful execution processes that backlog.

## Goal

Describe what each job acts on at its first execution, and name the jobs that change money or bookings.

## Questions

| # | Question |
|---|----------|
| X1-Q1 | Does each job bound its selection by a forward time window, or does it scan all history? |
| X1-Q2 | Which jobs write payment state or cancel a booking? |
| X1-Q3 | Does any job issue a Stripe refund without a human step? |

## Findings

### X1-Q1 — two jobs scan all history

| Job | Selection | Backlog risk |
|-----|-----------|--------------|
| `send-reminders` | `startsAt` between `now + interval - 60m` and `now + interval + 60m`, per interval (`queries/appointments.ts:356`) | None. The window looks forward only. |
| `send-email-reminders` | Same forward window (`queries/appointments.ts:439`) | None. |
| `resolve-outcomes` | `endsAt <= now() - resolutionGraceMinutes`, no lower bound (`route.ts:109`) | **Every unresolved past appointment.** |
| `expire-confirmations` | `status = booked`, `confirmationStatus = pending`, `confirmationDeadline <= now()`, 25 per run (`confirmation.ts:337`) | **Every past-deadline pending confirmation, 25 per night.** |
| `expire-offers`, `recompute-scores`, `recompute-no-show-stats`, `scan-calendar-conflicts` | Not yet traced in detail. Scoring and conflict scanning recompute derived values. | Low. The work is idempotent and derived. |

### X1-Q2 — two jobs change money or bookings

- `resolve-outcomes` writes `financialOutcome` on an appointment and backfills orphaned cancellations.
- `expire-confirmations` cancels a booked appointment and refunds its deposit.

### X1-Q3 — yes

`issueRefundForExpiredConfirmation` (`confirmation.ts:357`) calls Stripe directly. No human step gates it.

## Consequence

The reminder jobs are safe to switch on. `resolve-outcomes` and `expire-confirmations` are not. On their
first night they would resolve months of appointments and refund deposits for bookings the merchant may
have already served. A customer would receive a refund for a haircut they attended.

This is a decision owed. The fix must not switch on the two history-scanning jobs without an answer.

## Open

The backlog size is unknown. A read-only count against production would quantify it. The owner decides
whether to run that count.

---

## Second pass — complete hazard matrix

The first pass traced four jobs. D2 put `expire-pending-recoveries` on the schedule, so the remaining jobs
needed the same tracing. Two more hazards appeared.

| Job | Selection | Writes | Hazard |
|-----|-----------|--------|--------|
| `send-reminders` | `now + interval ± 60m` | SMS | None. Forward window. |
| `send-email-reminders` | `now + interval ± 60m` | Email | None. Forward window. |
| `send-confirmations` | `now + 24h` to `now + 48h` (`confirmation.ts:302`) | SMS | None. Forward window. |
| `recompute-scores` | All customers per shop, 180-day window | Scores | None. Derived and idempotent. |
| `recompute-no-show-stats` | All appointments per shop | Aggregates | None. Derived and idempotent. |
| `scan-calendar-conflicts` | All live calendar connections | Conflict records | None. No message and no money. |
| `resolve-outcomes` | `endsAt <= now() - grace`, no lower bound | `financialOutcome` | **Money.** Resolves all history. |
| `expire-confirmations` | `confirmationDeadline <= now()`, 25 per run | Cancellation and Stripe refund | **Money and bookings.** |
| `expire-offers` | `status = sent`, `expiresAt <= now()`, opening `open` | Offer status, then calls the offer loop | **Stale SMS.** See below. |
| `expire-pending-recoveries` | `source = slot_recovery`, `status = pending`, `createdAt < now - 2h` | Cancellation, reopens the opening, then calls the offer loop | **Stale SMS.** See below. |

### The stale-SMS hazard

`expire-offers` (`route.ts:99`) and `expire-pending-recoveries` both call the offer loop after they release a
slot. The offer loop sends an SMS offer to the next eligible customer.

**The offer loop never checks whether the slot has already passed.** `getEligibleCustomers`
(`slot-recovery.ts:295`) reads `slotOpening.startsAt` only to test the slot against calendar events. No
comparison against the current time exists anywhere in that path. Neither does the offer loop itself
(`offer-loop/route.ts:62-112`), which checks the opening's status and its priority window, not its time.

A backlog of expired offers therefore produces SMS offers for slots in the past. A customer receives
"your slot is available" for a Tuesday that has gone.

### A latent defect, independent of #118

The missing past-slot guard is not a consequence of #118. It bites whenever an offer expires after its own
slot has passed, which normal operation produces on its own. #118 only makes the first exposure large.
This belongs in its own issue.

## Revised consequence

Six jobs are safe to schedule. Four are not: two change money, and two produce stale SMS through the
offer loop. `expire-offers` sits in the currently scheduled nine, so the transport fix must remove it from
the schedule rather than leave it there.
