@AGENTS.md

## Application Building Context

Read these files **in order** before implementing or making any architectural decision:

1. `docs/context/project-overview.md` — product definition, goals, features, and scope
2. `docs/context/architecture-context.md` — system structure, boundaries, storage model, and invariants
3. `docs/context/ui-context.md` — theme, colors, typography, canvas design, and component conventions
4. `docs/context/code-standards.md` — implementation rules and conventions
5. `docs/context/ai-workflow-rules.md` — development workflow, scoping rules, and delivery approach
6. `docs/context/progress-tracker.md` — current phase, completed work, open questions, and next steps

Update `docs/context/progress-tracker.md` after each meaningful implementation change. If implementation changes the architecture, scope, or standards in the context files, update the relevant file before continuing.

The design system (CSS tokens, component previews, JSX examples) lives in `docs/design-system`.

## Environment

- **Platform:** WSL2 / Ubuntu on Windows — use bash/Unix commands only
- **Package manager:** `pnpm` (never `npm`)
- **Paths:** forward slashes; never Windows-style paths

## Feature Engineering Loop

Follow `AI engineering feature loop.md` (v2.2) for all feature builds. It defines a 5-phase cycle:
SHAPE → IMPLEMENT → VERIFY → DRIFT AUDIT → RETRO.

**Rigor**: set per feature at SHAPE, not per project. Spec-anchored covers payment state, payouts,
tenancy, availability and auth — which is most of what ShowUp does. A spec-anchored slice is written
as a use case in `docs/use-cases/`, carries stable `AC-` criterion IDs, a verification command per
criterion, a persisted test under `tests/anchored/`, and a human gate before IMPLEMENT.

**Session start** — read these before doing anything:
1. `docs/loops/feature-loop-contract.md` — current wave, phase, and backlog
2. `docs/loops/work-log.md` (last 10 entries) — what happened in recent sessions
3. `docs/signals/` — drift, friction, and patterns from prior runs

**Non-negotiable rules**:
1. **NEVER self-verify.** Implementing agents do not test their own work. Verification is Phase 3, run by a separate agent in a fresh session.
2. **Spec = behaviour, plan = structure.** Never write files, props, or data shapes into a spec. [spec-anchored] the spec is a `UC-<n>` use case with Failure Postconditions and `BR-<n>` rules.
3. **Acceptance criteria name the actor as the first word** — *System*, *User*, or a named external actor. Present tense, max 20 words.
4. **A spec-anchored slice without `shape:approved` in the loop contract is not implemented.** Presence of a plan is not approval.
5. **A behaviour deviation on a spec-anchored slice is a decision owed.** Stop, log it to `docs/context/current-issues.md`, count it as an ambiguity stop, and ask.
6. **The verifier runs each criterion's verification command.** The exit code is the evidence. Trajectory flags are friction signals, not blockers — unless they are hallucinated dependencies, which are FAILs.
7. **Run `pnpm check` (lint + typecheck) plus the blocklist grep after EVERY slice**, not after the whole wave. Fast feedback catches errors before they compound.
8. **Classify drift by layer and label in Phase 4.** Plans adapt to code. A spec changes only through EVOLUTION with re-approval, or sends a SHORTCUT back to IMPLEMENT. If shortcuts > 50% of divergences, flag it — the system is drifting.
9. **Log friction to `docs/signals/friction/`** when implementation hits unexpected walls. Never silently accept a shortcut.
10. **Phase 1 (SHAPE) MUST invoke the `/shaping` skill.** All shaping work follows its methodology — R/S notation, fit checks, breadboarding, multi-level document consistency.
11. **Phase 5 (RETRO) MUST apply queued architecture updates.** Check the build order / specs for "Architecture Context Updates Needed" sections (new invariants, flow changes, env vars, routes) and apply them to the relevant context files. Do not defer — the loop is not complete until context files reflect the implementation.
12. **Append a structured entry to `docs/loops/work-log.md`** when your session ends: what you picked up, what you did, what you could not resolve, shaping minutes, and ambiguity stops.
13. **STE for all documentation output** — max 20 words per instruction, 25 per explanation, active voice, no contractions, controlled vocabulary. Acceptance criteria and flow steps are the one exception (rule 3).
14. **Every base commit a Verify line names is the wave base.** TRIGGER asserts it against the contract. A guard anchored on an older commit reports other sessions' work. A guard that diffs a base against `HEAD` widens with every later commit, so scope it to the wave's own commits.
15. **A wave commit stages only the paths its plans name.** List the staged paths against the union of the slice plans' Files-to-modify and stop on anything outside it. On a shared working tree a path-scoped `git add` still takes another session's edits to the same file.

**Hub budget**: this file stays under 150 lines. RETRO prunes it — would removing this line cause
the agent to make mistakes?

---

### WHEN IT GETS LONG - SPLIT IT:

Create these files as needed

CLAUDE.md (the hub)
├── "See docs/context/product-rules.md for customer lifecycles and business logic"
├── "See docs/context/backend-architecture.md for automated jobs and database rules"
├── "See docs/context/env-setup.md for required services and environment variables"
├── "See docs/design-system/design-system.md for UI components and tone of voice"
├── "See docs/design-system/DESIGN.md for brand guidelines"
├── "See AI engineering feature loop.md for the full build workflow"
└── "See docs/loops/feature-loop-contract.md for current build state"
