## Spike: Every reader of a void outcome (#230)

### Context

#230 proposes one fix: treat a free appointment as neutral in scoring. Heuristic H1 asks for every surface
the behaviour appears on, before the shape accepts the issue's own fix.

### Goal

Learn which code reads a void outcome, what each reader does with it, and which readers a free appointment
reaches.

### Questions

| # | Question |
|---|----------|
| **S1** | Which code writes a void outcome, and with which reason? |
| **S2** | Which code reads a void outcome to score or count a customer? |
| **S3** | Which surfaces display a figure that derives from those reads? |
| **S4** | How do existing scores get recomputed after a fix? |
| **S5** | Is there a precedent for a score-neutral appointment? |

### Findings

**S1 — writers (`src/`, tests excluded).**

| Reason | Where | Status of the appointment |
|---|---|---|
| no payment required | `src/lib/outcomes.ts:15` via `resolve-outcomes` | booked |
| payment not captured | `src/lib/outcomes.ts:30` via `resolve-outcomes` | booked |
| cancelled, no payment captured | `src/app/api/manage/[token]/cancel/route.ts:315`, `src/lib/outcomes.ts:55` | cancelled |
| confirmation expired | `src/lib/confirmation.ts:452` | cancelled |
| sooner swap vacated | `src/lib/sooner-swap.ts:70` | cancelled |

**S2 — readers that score or count.**

| Reader | What it does with a void | Reaches a free appointment? |
|---|---|---|
| `aggregateAppointmentCounts` (`src/lib/queries/scoring.ts:75`) | adds to the void bucket and `voidedLast90Days`, any reason | Yes — the defect |
| `assignTier` (`src/lib/scoring.ts:93`) | risk at 2 or more voids in 90 days | Yes, through the aggregate |
| `resolve-outcomes` (`route.ts:178`) | booked + void → `detectAndRecordNoShow`, counted in `noShowsDetected` | Yes — the defect |
| dashboard Connect query (`src/app/app/dashboard/page.tsx:101`) | counts every void in the shop as a no-show | Yes — found by this spike |
| `scanAppointmentsByOutcome` (`src/lib/queries/no-show-scoring.ts:71`) | counts booked + unresolved past as a no-show; ignores voids | Yes — corrected 2026-12-23: unresolved free appointments counted; resolved visits never counted (V2) |
| appointments page Connect nudge (`src/app/app/appointments/page.tsx:144`) | counts every void in the shop as a no-show for the inline prompt trigger | Yes — **missed by this spike**, found by VERIFY F1 |

`recompute-no-show-stats` rebuilds the stats table from `scanAppointmentsByOutcome`. That is why the stats
table read 0 in the #230 run while the job reported 2: `detectAndRecordNoShow` increments the table and the
nightly rebuild overwrites it.

**S3 — displays.**

- Connect card no-show line (`src/components/dashboard/connect-card.tsx:228`) — from the dashboard query.
- Customer history "No-show" label (`src/components/appointments/customer-history-card.tsx:40`) — every void, any reason. **Missed by this spike**, found by VERIFY F2.
- `voidedLast90Days` on the attention table, the all-appointments table and the customers page — from the
  stored score stats. A rescore fixes them.
- High-risk counts on the dashboard and in confirmation targeting — from stored tier and stats. A rescore
  fixes them.
- Tier-based deposit and payment mode (`src/lib/tier-pricing.ts:44`), offer exclusion
  (`src/lib/slot-recovery.ts:458`) — from stored tier. A rescore fixes them.

**S4 — recompute.** `recompute-scores` rescores every customer of every shop. It runs at 02:00 daily
(`vercel.json`) and accepts a manual call. No backfill code is needed.

**S5 — precedent.** Sooner swap (`docs/shaping/sooner-alert/09-score-exemption.md`) excludes an appointment
from scoring with a filter in the aggregate. The same place takes a reason filter.

### Acceptance

Complete. We can describe every reader a free appointment reaches, the displays that derive from them, and
how existing scores recompute. **Correction 2026-12-23 (DRIFT AUDIT):** the first count said four readers. It
was six, plus one label. The grep for `"voided"` was run, but its hits were sorted by eye. VERIFY reran it and
classified all seventeen hits.
