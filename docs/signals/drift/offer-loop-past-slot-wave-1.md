# Drift Audit — offer-loop past-slot guard (UC-3, #120)

**Date**: 2026-10-20
**Feature**: offer-loop past-slot guard, wave 1 (V1 single slice)
**Verdict under audit**: VERIFY PASS, 2026-10-20 (independent fresh session)
**Evolution/shortcut ratio**: PLAN 2/0 (100% evolution). SPEC 0/0. Shortcuts 0% of all divergences.

---

## Divergences

### D1 — A shared `slotHasPassed` predicate, extracted rather than inlined twice

- Date: 2026-10-19
- Artifact: shape doc `offer-loop-past-slot-shape.md`, shape D parts
- Layer: **PLAN**
- What diverged: Shape D described the guard inline in the route (A) plus a `[]` return in `getEligibleCustomers` (B1). The implementation extracts the comparison into one exported `slotHasPassed(startsAt, now)` that both places call.
- Classification: **EVOLUTION**
- Action: none owed — the breadboard already named `slotHasPassed` as the mechanism (node N3), so this realises the shape rather than departing from it.
- Why: one predicate keeps the route guard and the defensive check in exact agreement, and makes the inclusive boundary testable without a database (AC-25, AC-26).

### D2 — A DB-backed integration case added beyond the anchored tests

- Date: 2026-10-19
- Artifact: `src/app/api/jobs/offer-loop/route.test.ts`
- Layer: **PLAN** (test strategy)
- What diverged: The slice planned four DB-free anchored criteria. The implementation also added one Postgres-backed case driving the real route + DB through the past-slot path.
- Classification: **EVOLUTION**
- Action: none owed.
- Why: a local Postgres was available, so the real route + schema path was exercised at no cost, stronger evidence than the mocked AC-28. The anchored four remain the always-run evidence.

---

## SPEC layer

No SPEC divergence. UC-3's BR-1 to BR-5 and AC-25 to AC-28 describe behaviour only; the implementation matched them, and the independent verifier confirmed guard ordering, no-bypass across all seven triggers, and no hallucinated dependency. The gate stays approved; no re-verification is owed.

## Note (process, not drift)

The bug was filed twice — #125 (this session) duplicated the pre-existing #120. Folded onto #120 and #125 closed. Not an implementation-vs-spec divergence; recorded here only so the trail is complete. Root cause and prevention in the work-log and a saved memory.
