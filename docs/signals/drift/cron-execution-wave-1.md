# Drift Audit — cron-execution (UC-2, #118)

**Date**: 2026-10-18
**Feature**: cron-execution, wave 1 (V1 transport, V2 schedule)
**Verdict under audit**: VERIFY PASS WITH FLAGS, 2026-10-18
**Evolution/shortcut ratio**: PLAN 3/0 (100% evolution). SPEC 0/0. Shortcuts 0% of all divergences.

---

## Divergences

### D1 — Anchored tests exercise the shared transport, not eleven route modules

- Date: 2026-10-18
- Artifact: `docs/shaping/cron-execution/V1-plan.md`, Tests section
- Layer: **PLAN**
- What diverged: The plan said to drive the route modules directly for every criterion. The tests
  exercise `defineCronRoute` directly for AC-16 to AC-21, and route modules only for AC-22 and AC-23.
- Classification: **EVOLUTION**
- Action: plan edit
- Why: The factory is the authorization for every route, so one test of it plus AC-22 proving universal
  adoption covers all eleven without importing eleven dependency trees per criterion.

### D2 — The lint ignore changed, which no plan predicted

- Date: 2026-10-18
- Artifact: `docs/shaping/cron-execution/V1-plan.md`, Gates section
- Layer: **PLAN**
- What diverged: `eslint.config.mjs` gained `tests/*/**/assets/**`. No plan named that file.
- Classification: **EVOLUTION**
- Action: plan edit
- Why: Recorder assets already in the tree failed `pnpm check` with 56 errors, so rule 7's gate carried
  no signal until the ignore matched the invariant part of the path.

### D3 — Held-job documentation became its own file

- Date: 2026-10-18
- Artifact: `docs/shaping/cron-execution/V2-plan.md`, Documentation section
- Layer: **PLAN**
- What diverged: The plan said to add a section to `docs/production/`. The slice added
  `docs/production/background-jobs.md`.
- Classification: **EVOLUTION**
- Action: plan edit
- Why: The only existing file there covers email reminder deployment, so a schedule-and-held-jobs
  reference belongs in its own discoverable file.

---

## SPEC layer

No divergence. The verifier confirmed every criterion from AC-16 to AC-24 and checked BR-4 line by line
across all eleven routes. UC-2's flows, rules and postconditions hold as written, so no criterion needs an
edit and the gate stays approved.

---

## Not drift

- **Preview POST is unobservable.** Vercel attack-challenge mode answers POST with a verification page, so
  the operator transport is proven at the module level only. This is an environment constraint, not a
  divergence from any plan or spec.
- **TC2 to TC4 remain BLOCKED.** They need one nightly cycle in production. The use case already states
  that.

---

## Quality ratchet

Shortcuts are 0% of divergences, well under the 50% flag. Every divergence sits at the PLAN layer, which
the loop expects, because plans adapt to code. The SPEC layer did not move, so the spec-anchored gate
needs no re-approval.

---

## Findings raised during this wave

- **#120** — the offer loop re-offers a slot whose time has passed. Found by the shaping spike, not by
  implementation. It blocks scheduling `expire-offers` and `expire-pending-recoveries`, and it blocks #43.
