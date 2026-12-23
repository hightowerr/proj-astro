# V2 plan — resolved visits count

**Implements:** UC-11 flows A1, A4; BR-9, BR-10. **Criteria:** AC-120 to AC-123. **Wave base:** `43a44ee`
(the V1 commit). **Branch:** `feat/230-free-booking-scoring`.

## Why this slice exists

V1 IMPLEMENT found that `resolve-outcomes` sets a resolved appointment to status `ended`
(`route.ts:138`), but two aggregates still test `status === "booked"`:

- `src/lib/queries/scoring.ts:74` — a settled visit adds credit only while `booked`, so no resolved visit ever
  earns its +10. A probe stored 50 with `settled: 0` for a paid, captured visit.
- `src/lib/queries/no-show-scoring.ts:71-80` — completed and no-show counts read `booked` only, so a resolved
  visit counts as neither. Its unresolved-past branch counts a free appointment as a no-show until the outcome
  job resolves it, and the stats job runs at 02:00, before the outcome job at 04:30.

Both feed live decisions: the tier sets deposits; the stats table's `noShowCount < 2` gates slot offers
(`slot-recovery.ts:462`) and `completedCount` orders them (`:478`).

## Files to modify

| File | Change |
|---|---|
| `src/lib/scoring-evidence.ts` | Export `isKeptStatus(status)` (booked or ended) and `isCompletedVisit(status, outcome)` (kept and settled) |
| `src/lib/queries/scoring.ts` | Settled branch → `isCompletedVisit(row.status, row.financialOutcome)` |
| `src/lib/queries/no-show-scoring.ts` | Select `paymentRequired`. Completed → `isCompletedVisit`. No-show → `isNoShow(...)` or (kept, unresolved, ended in the past, `paymentRequired`) |
| `src/lib/__tests__/scoring-evidence.test.ts` | Cases for the two new predicates |
| `tests/anchored/uc-11-free-booking-scoring.test.tsx` | AC-120 to AC-123 |
| `docs/context/anchored-criteria.md` | Register AC-120 to AC-123 |
| Loop bookkeeping | contract, work log, progress tracker, current-issues (close the settled-credit entry) |

## Expected effects (behaviour change the owner should know)

- A customer gains +10 per paid visit (doubled in the last 30 days, capped at +50), so the top tier becomes
  reachable. Tier pricing then applies any top-tier deposit setting a shop has made.
- A customer with 2 or more resolved no-shows is now excluded from slot offers, as `slot-recovery.ts:462`
  intends. Until now no resolved no-show reached that count.
- Free appointments never count as no-shows in the stats table, resolved or not.

## Test fixtures

- AC-120: one paid appointment with a `succeeded` payment row, resolved by the job (status `ended`, settled),
  then `computeScoreAndTier`: score 70 (+10 × 2 in the last 30 days), neutral, `settled` 1.
- AC-121: the same visit, then `computeNoShowStatsForCustomer`: `completedCount` 1, `noShowCount` 0.
- AC-122: one paid appointment, no payment, resolved (ended, voided, payment not captured), then the stats
  function: `noShowCount` 1.
- AC-123: one free appointment left unresolved and one resolved, both in the past, then the stats function:
  `noShowCount` 0.

## Discrimination (for VERIFY)

- Revert the scoring settled branch to `status === "booked"` → AC-120 goes red.
- Revert the stats completed branch to `status === "booked"` → AC-121 goes red.
- Drop the `isNoShow` arm from the stats aggregate → AC-122 goes red.
- Drop the `paymentRequired` check from the unresolved arm → AC-123 goes red.

## Deviation table (IMPLEMENT fills)

| # | Planned | Built | Why | Pattern reused |
|---|---|---|---|---|
| — | No deviation. Built as planned. | — | — | guard-by-construction (one rule module for every reader) |
