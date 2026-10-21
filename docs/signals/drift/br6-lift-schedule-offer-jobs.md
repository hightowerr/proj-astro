# Drift Audit — BR-6 lift: schedule expire-offers + expire-pending-recoveries (UC-2, #118 #120)

**Date**: 2026-10-20
**Feature**: UC-2 V2 completion — schedule the two released-slot jobs once BR-6 cleared
**Verdict under audit**: VERIFY PASS, 2026-10-20 (independent fresh session, AC-24)
**Evolution/shortcut ratio**: SPEC 1/0, PLAN 1/0 (100% evolution). Shortcuts 0%.

---

## Divergences

### D1 — AC-24 changed from six scheduled jobs to eight (SPEC)

- Date: 2026-10-20
- Artifact: `docs/use-cases/UC-2-scheduler-executes-a-job.md` AC-24, its anchored test, `docs/context/anchored-criteria.md`
- Layer: **SPEC**
- What diverged: UC-2 V2 fixed the scheduled set at six and wrote AC-24 to fail if a seventh appeared "until someone revisits BR-5 and BR-6" (`V2-plan.md:29`). This slice revisits BR-6 and schedules the two jobs it held, so AC-24 now asserts eight.
- Classification: **EVOLUTION**
- Re-approval: the owner approved the lift and chose the cadence (every 15 min) on 2026-10-20. BR-6's own text made this the defined consequence of clearing its condition.
- Re-verification: independent fresh-session VERIFY of AC-24 returned PASS, with vercel.json ↔ test ↔ docs cross-checked.

### D2 — UC-2 V2 plan said expire-pending-recoveries is "not added" (PLAN)

- Date: 2026-10-20
- Artifact: `docs/shaping/cron-execution/V2-plan.md:24`
- Layer: **PLAN**
- What diverged: the V2 plan left both jobs off and stated they stay unscheduled. They are now scheduled.
- Classification: **EVOLUTION**
- Action: superseded by this slice; the condition the plan named (BR-6, fix #120) is met and verified.

---

## Precondition for safety

The lift is safe only because UC-3 (#120) is on master: the offer loop refuses a passed slot (invariant 34), so a first run over any backlog expires past-slot openings silently (no SMS) and each job batches at 25. The only first-run SMS are legitimate offers for genuinely future slots. The verifier confirmed `slotHasPassed` is present and called on master.

## Context files

Already updated during IMPLEMENT: architecture §4 (Scheduled 8 / Held 3), `background-jobs.md` (both moved to Scheduled). No further RETRO architecture update owed.
