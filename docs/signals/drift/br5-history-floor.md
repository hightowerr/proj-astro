# Drift Audit — BR-5 history floor (UC-4, #128)

**Date**: 2026-10-20
**Feature**: history floor for resolve-outcomes + expire-confirmations, wave 1 (V1 single slice)
**Verdict under audit**: VERIFY PASS, 2026-10-20 (independent fresh session)
**Evolution/shortcut ratio**: SPEC 1/0, PLAN 1/0 (100% evolution). Shortcuts 0%.

---

## Divergences

### D1 — AC-24 changed from eight scheduled jobs to ten (SPEC)

- Date: 2026-10-20
- Artifact: `docs/use-cases/UC-2-scheduler-executes-a-job.md` AC-24, its anchored test, `docs/context/anchored-criteria.md`
- Layer: **SPEC**
- What diverged: AC-24 asserted the scheduled set. This slice schedules the two BR-5 jobs, so AC-24 now asserts ten.
- Classification: **EVOLUTION**
- Re-approval: the owner approved the lift and the cadences on 2026-10-20. BR-5's text made scheduling the consequence of clearing its backlog, which the floor does.
- Re-verification: independent VERIFY of AC-24 and the new UC-4 criteria returned PASS.

### D2 — AC-29/AC-30 seeding made isolation-safe beyond the shape's generic "anchored tests" (PLAN)

- Date: 2026-10-20
- Artifact: `tests/anchored/uc-4-jobs-history-floor.test.ts`
- Layer: **PLAN** (test strategy)
- What diverged: `resolve-outcomes` selects globally, so a first naive DB-backed test contaminated a parallel suite (a seeded no-show-eligible row inflated another suite's `noShowsDetected`). The seeding was reworked: pre-floor row dated below every suite's floor, post-floor rows paid (resolve to settled, never a no-show), and confirmation rows end in the future so resolve-outcomes ignores them.
- Classification: **EVOLUTION**
- Action: none owed — the behaviour under test is unchanged; the seeding was made robust to the shared test database.

---

## SPEC layer

Beyond the AC-24 count (D1), UC-4 is new spec written to match the shaped behaviour, not a divergence from it. The implementation matched shape A (env floor, fail-closed, floor on each job's date field, backlog select floored too). The independent verifier confirmed the fail-closed guard runs before any DB access, both selects are floored, and vercel.json / test / docs agree. Gate stays approved; no re-verification owed.

## Context files

Updated during IMPLEMENT: architecture §4 (Scheduled 10 / Held 1), invariant 35, `background-jobs.md`, `env-setup.md` (`JOBS_HISTORY_FLOOR`), UC-2 BR-5 cleared note. No further RETRO architecture update owed.
