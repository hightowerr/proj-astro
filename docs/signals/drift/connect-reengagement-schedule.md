# Drift Audit — schedule connect-reengagement (UC-2, #118)

**Date**: 2026-10-20
**Feature**: schedule the last held job, connect-reengagement
**Verdict under audit**: VERIFY PASS, 2026-10-20 (independent fresh session)
**Evolution/shortcut ratio**: SPEC 1/0, DOC 1/0. Shortcuts 0%.

---

## Divergences

### D1 — AC-24 changed from ten scheduled jobs to eleven (SPEC)

- Layer: **SPEC**
- What diverged: AC-24 asserts the scheduled set. Scheduling connect-reengagement makes it eleven.
- Classification: **EVOLUTION**
- Re-approval: the owner decided the campaign should run (2026-10-20), after seeing what it sends.
- Re-verification: independent VERIFY of AC-24 returned PASS; vercel.json / test / docs cross-checked, no drift.

### D2 — Stale flow-narrative prose corrected (DOC)

- Layer: **DOC** (RETRO consistency)
- What diverged: `architecture-context.md` §7 still said `expire-offers` was "held" and `resolve-outcomes` "carries no schedule" — stale after the #127 (BR-6) and #128 (BR-5) slices, whose RETROs updated the §4 tables and invariants but missed the §7 prose. The independent verifier flagged it.
- Classification: **EVOLUTION** (documentation catch-up)
- Action: corrected both passages to match §4 and `vercel.json`. Not a divergence of this slice's code; folded in as RETRO hygiene.

---

## Precondition for safety

connect-reengagement is self-bounded (24–48h window on `stripeAccountCreatedAt`) and deduped (`connectReengagementSentAt IS NULL`), so scheduling it has no unbounded first-run blast radius. The verifier confirmed the selection. No floor needed, unlike the BR-5 jobs.

## Context files

`background-jobs.md` Held section now empty; architecture §4 Scheduled (11) / Held (0); §7 prose corrected. No further RETRO architecture update owed. Every background job now carries a schedule.
