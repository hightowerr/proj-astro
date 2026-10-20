# BR-5 History Floor — Shaping

**Status:** shape:approved 2026-10-20 (owner). Shape A. V1 IMPLEMENTED 2026-10-20. VERIFIED PASS 2026-10-20 (independent). DRIFT AUDITED (SPEC 1/0, PLAN 1/0, 0% shortcuts) + RETRO applied. UC-4 anchors AC-29 to AC-31. On branch `feat/128-jobs-history-floor` (stacked on #127). Merge + set `JOBS_HISTORY_FLOOR` in production remain.
**Date:** 2026-10-20
**Issue:** #128 · **Related:** #118, UC-2 BR-5
**Decisions (owner, 2026-10-20):** (1) env `JOBS_HISTORY_FLOOR`, fail-closed; (2) resolve-outcomes daily 04:30 UTC, expire-confirmations hourly `0 * * * *`; (3) floor the backfill select too; (4) owner sets `JOBS_HISTORY_FLOOR` in production before scheduling.

---

## Frame

### Problem

- `resolve-outcomes` and `expire-confirmations` select appointments across **all history** with no lower bound.
- Scheduling them unbounded would process the entire backlog on the first run:
  - `resolve-outcomes` (`route.ts:92-98`) would mark attended-but-unresolved past appointments as **voided (no-show)**, corrupting customer no-show stats and tier scores.
  - `expire-confirmations` (`confirmation.ts:337`) would **cancel and refund** every stale pending-confirmation, including past appointments the customer may have attended — real money out.
- UC-2 BR-5 holds both off the schedule until the backlog is handled.

### Outcome

- Neither job ever acts on an appointment dated before a configured history floor.
- Appointments on or after the floor are processed exactly as today.
- A job cannot run unbounded by accident.
- Both jobs become safe to schedule; BR-5 clears for this pair.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Neither job acts on an appointment dated before the configured history floor. | Core goal |
| R1 | A job performs no work and reports a clear error when no floor is configured. | Must-have |
| R2 | An appointment on or after the floor is processed exactly as today. | Must-have |
| R3 | An operator sets the floor without a code change. | Must-have |
| R4 | Both jobs can then be scheduled, and the Scheduler reaches each. | Must-have |
| R5 | Each job floors on its own date field — `resolve-outcomes` on `endsAt`, `expire-confirmations` on `confirmationDeadline`. | Must-have |

---

## Shapes (S)

### A: Shared env floor, fail-closed

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | `getJobsHistoryFloor()` reads env `JOBS_HISTORY_FLOOR` (ISO date), returns a `Date` or `null` when absent or invalid. | |
| A2 | `resolve-outcomes`: if floor is null, return 500 `{ error: "JOBS_HISTORY_FLOOR not configured" }` and do no work; else add `endsAt >= floor` to the candidate select and `endsAt >= floor` to the orphaned-cancellation backfill select. | |
| A3 | `expire-confirmations`: if floor is null, return 500 and do no work; else add `confirmationDeadline >= floor` to `findExpiredConfirmationAppointments`. | |
| A4 | Schedule both in `vercel.json`; move both from Held to Scheduled; AC-24 eight → ten. | |

### B: Baked constant floor in code

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | A `JOBS_HISTORY_FLOOR` date constant in code; each job filters on it. | |

### C: Per-job env floors

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | Separate `RESOLVE_OUTCOMES_FLOOR` and `EXPIRE_CONFIRMATIONS_FLOOR` env vars, each fail-closed. | |

---

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | Neither job acts on an appointment dated before the configured history floor. | Core goal | ✅ | ✅ | ✅ |
| R1 | A job performs no work and reports a clear error when no floor is configured. | Must-have | ✅ | ✅ | ✅ |
| R2 | An appointment on or after the floor is processed exactly as today. | Must-have | ✅ | ✅ | ✅ |
| R3 | An operator sets the floor without a code change. | Must-have | ✅ | ❌ | ✅ |
| R4 | Both jobs can then be scheduled, and the Scheduler reaches each. | Must-have | ✅ | ✅ | ✅ |
| R5 | Each job floors on its own date field. | Must-have | ✅ | ✅ | ✅ |

**Notes:**
- B fails R3: adjusting the floor needs a code change and redeploy.
- B satisfies R1 trivially — a constant is always set, so it can never run unbounded — but loses operator control (R3).
- C passes all, but adds two config surfaces where one shared floor suffices; both jobs share one go-live cutoff.

---

## Recommendation

**Shape A** — one operator-set env var `JOBS_HISTORY_FLOOR`, fail-closed. One cutoff for both jobs, adjustable without a deploy, and a money job that does not know its floor refuses to run (guard by construction). Set the floor to the scheduler's go-live date.

---

## Slices

One vertical slice: the floor helper + both guards + scheduling + anchored tests.

| Slice | Contents | Demo |
|-------|----------|------|
| V1: History floor | A1–A4 + anchored tests | With the floor set, a pre-floor appointment is left untouched while a post-floor one resolves/expires; with the floor unset, each job returns 500 and does nothing. |

---

## Open questions (decisions owed)

1. **Floor source** — Shape A (env `JOBS_HISTORY_FLOOR`, fail-closed, set at deploy) as recommended? Or bake a constant (B)?
2. **Cadence** — proposed: `resolve-outcomes` daily (04:30 UTC, after the other derived-data jobs); `expire-confirmations` hourly (`0 * * * *`), so a passed confirmation deadline cancels within the hour rather than once a day. Adjust?
3. **Backfill scope** — `resolve-outcomes` also backfills already-cancelled appointments' outcomes (`route.ts:197-215`), which reconciles refund state but moves no money and marks no no-shows. Floor it too (proposed, for consistency), or leave it unbounded?
4. **Deploy note** — `JOBS_HISTORY_FLOOR` must be set in production before these jobs are scheduled, or they fail-closed (500 every run). Confirm you will set it.
