# Feature Loop Contract

## Goal
Fix #57 and #58 (availability save feedback) as one spec-anchored use case, UC-1, in 2 slices.
Verify independently in a new session. Audit drift. Log the retrospective.

## Current state
- Feature: availability-save-feedback (#57 close-before-open error, #58 save confirmation).
- Rigor: spec-anchored (availability).
- Surface: frontend + server action
- Loop copy: v2.3 re-copied from the second-brain vault 2026-09-24 (jumps from v2). Check with `python3 scripts/loop-copies.py` in the vault.
- Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/` — RETRO copies friction with root cause LOOP there as `proj-astro--<topic>.md`.
- Wave: 1 of 1
- Phase: RETRO done 2026-10-07. Wave 1 (V1 + V2, AC-1 to AC-15) IMPLEMENTED, VERIFIED PASS (2026-10-07), DRIFT AUDITED (2/0, 0% shortcuts), architecture updates applied. #57 and #58 closed on GitHub 2026-10-07 (owner request, ahead of staging). `fix/57-58-availability-feedback` merged 2026-10-07 as PR #117 (`753fe1d`). Remaining: A3 TC1–TC6 on staging.
- Use case: docs/use-cases/UC-1-save-availability-hours.md (AC-1 to AC-15)
- Problem report: docs/output/a3-availability-save-feedback.md
- Shaping: docs/shaping/availability-save-feedback/shaping.md (selected shape C)
- Plans: docs/shaping/availability-save-feedback/V1-plan.md, V2-plan.md
- Design brief: docs/shaping/availability-save-feedback/DESIGN-BRIEF.md
- Branch: fix/57-58-availability-feedback
- Previous loop: resend-emails (#100), COMPLETE 2026-09-17. History in the timeline below.

## Wave plan
| Wave | Slices | Status |
|------|--------|--------|
| 1 | V1 save outcome (AC-1 to AC-11), then V2 live row check (AC-12 to AC-15). Sequential: same files. | VERIFIED PASS + DRIFT AUDITED + RETRO applied. Merged as PR #117. Staging TC1–TC6 remain. |

## Backlog
- Waves remaining: 1
- Deferred: overnight hours (BR-4, out of scope)
- Blocked specs: none

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-07-06 | — | SHAPE | — | 9 specs + BUILD-ORDER written. Not implemented, not logged. |
| 2026-09-13 | — | SHAPE | — | Specs refreshed (ShowUp rebrand, billing-email template, line refs, 1 h expiry). 2 design prototypes added and checked. Shape doc, slices doc, 2 slice plans. Shape B: handlers move to `src/lib/auth-emails.ts` for testability. No spikes. |
| 2026-09-13 | 1 | IMPLEMENT | ~6 min agent time | 2 slices in parallel worktrees. auth-emails: `auth-emails.ts` + 9 tests, `auth.ts` +3/−10, 3 deviations, 3 friction signals. stale-copy: 2 files, 0 deviations. Merged to `feat/auth-emails`; typecheck + src lint clean. |
| 2026-09-13 | 1 | VERIFY | fresh session | 13/13 criteria PASS, 4/4 extra checks. 1 trajectory flag (unused renderer `text`). Verdict PASS WITH FLAGS. Human checks filed #102–#106; TC1 Preview smoke PASS, TC2 Resend domain PASS, TC3 env PASS (spec 08 corrected — bare address). TC4 production pending. |
| 2026-09-13 | 1 | DRIFT AUDIT | — | 5 divergences: 4 evolution (D1 extraction decided at SHAPE, D3 named interfaces, D4 escape all inputs, D5 spec 08 env value), 1 shortcut (D2 unused renderer text). Ratio 20%. Specs 05/06 and plan annotated. |
| 2026-09-13 | — | RETRO | — | 1 pattern (planned-divergence-in-slice-plan). Friction 5: 2 CODEBASE → refactoring issues (eslint ignores, typed mock helper), 2 SPEC → shaping heuristics, 1 AGENT → tech debt. Architecture context updated (§7 Auth Emails flow, §9 env row). Loop COMPLETE for code; #106 remains. |
| 2026-09-13 | 1 | VERIFY | ~15 min agent time | Fresh session. 13/13 criteria PASS, 1 trajectory flag (unused renderer `text`), 1 CODEBASE friction (lint scans gitignored `tests/#*`). Specs 01/08 BLOCKED for human. Report: shape/wave-1/wave-1-verify.md |
| 2026-09-24 | 1 | SHAPE | ~40 min | availability-save-feedback. A3 problem report, owner resolved Q1–Q7. Shaping doc with shapes A/B/C, C selected. UC-1 with BR-1 to BR-5 and AC-1 to AC-15. V1 and V2 plans. Design brief (4 states). Awaiting `shape:approved`. |
| 2026-10-06 | 1 | IMPLEMENT | one session | `shape:approved` by owner. V1 (AC-1–11) then V2 (AC-12–15). New `src/lib/availability-hours.ts` (shared `validateDayHours`); `actions.ts` returns `AvailabilityActionResult`; form gains `useTransition` + status/serverErrors + controlled `days` state. 2 anchored test files, `pnpm test:anchored`. 1 CODEBASE friction (textDecoration shorthand). Gates green. |
| 2026-10-07 | 1 | VERIFY | fresh session (owner) | 15/15 anchored PASS, AC-2 spot-check exit 0, check/blocklist clean. Manual browser checks: #57 live error + save block + persistence; #58 "Saved" + clears on edit. Verdict PASS. |
| 2026-10-07 | 1 | DRIFT AUDIT | — | 2 divergences, both EVOLUTION at the PLAN layer (record-shaped `days` state; call-site rebuild of `DayHours[]`). 0 shortcuts (0%). No decision owed, no re-verification. `docs/signals/drift/availability-save-feedback-wave-1.md`. |
| 2026-10-07 | 1 | RETRO | — | Applied both queued architecture updates (code-standards §API Routes ActionResult; architecture-context §10 invariant 31 shared client-safe validation). 0 new patterns. Friction already logged (root cause CODEBASE → no upstream copy). Staging TC1–TC6 + merge remain for owner. |

## Dependency graph
```
C1 shared day rule ─→ V1 (server result + save outcome) ─→ V2 (live row check)
```

## Critical path
`shape:approved` → V1 → V2 → VERIFY (new session, AC-1 to AC-15) → staging A3 TC1–TC6.

## Architecture context updates needed (apply in RETRO)
Both applied 2026-10-07 (RETRO):
1. ✅ `code-standards.md` §API Routes: Server Actions return expected errors as `ActionResult` values, and throw only for unexpected failures.
2. ✅ `architecture-context.md` §10 invariant 31: shared client-safe validation rules live in `src/lib/`.

## References
- Architecture: docs/context/architecture-context.md
- API context: docs/context/api-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md
