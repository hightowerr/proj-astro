# Feature Loop Contract

## Goal
Implement all specs in resend-emails (1 code wave). Verify independently in a new session.
Audit drift with zero unresolved divergences. Log the retrospective.

## Current state
- Feature: resend-emails (auth emails — password reset + verification). Issue #100.
- Surface: backend
- Loop copy: v2.3 re-copied from the second-brain vault 2026-09-24 (jumps from v2). Check with `python3 scripts/loop-copies.py` in the vault.
- Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/` — RETRO copies friction with root cause LOOP there as `proj-astro--<topic>.md`.
- Wave: 1 of 1
- Phase: COMPLETE — merged to master 2026-09-14 (#107 via #108, `4ed6dc8`). Drift audit 2/6 shortcuts (33%); retro applied; PR review fixes 1–7 applied. Production smoke test (#106) PASS 2026-09-17. Loop closed.
- Specs in scope: docs/shaping/resend-emails/ (02, 03, 04, 05, 06, 07 as code; 01, 08 as VERIFY checks; 09 done)
- Build order: docs/shaping/resend-emails/BUILD-ORDER.md
- Shape: docs/shaping/resend-emails/shape/resend-emails-shape.md
- Slices: docs/shaping/resend-emails/shape/resend-emails-slices.md
- Plans: docs/shaping/resend-emails/shape/wave-1/
- Design prototypes: docs/shaping/resend-emails/design/
- Branch: merged (feat/auth-emails deleted)

## Wave plan
| Wave | Slices | Status |
|------|--------|--------|
| 1 | auth-emails (specs 02–06), stale-copy (spec 07) | COMPLETE — merged `4ed6dc8` |

## Backlog
- Waves remaining: 0
- Deferred: none — spec 08 production smoke test PASS 2026-09-17 (#106 closed)
- Follow-ups filed: #101 (sign-up confirmation + drip anchor). Sender display name done (`EMAIL_FROM_NAME`, #107 review).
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

## Dependency graph
```
02, 03 (templates) ─┐
04 (E2E guard) ─────┼─→ auth-emails slice
05, 06 (wiring) ────┘
07 (copy) ──────────→ stale-copy slice   (independent)
01, 08 ─────────────→ VERIFY checks
```

## Critical path
`auth-emails` → VERIFY (new session) → deploy → spec 08 smoke test.

## Architecture context updates needed (apply in RETRO)
~~1. § Key Flows: Auth Emails flow~~ — applied 2026-09-13 (§7 "Auth Emails").
~~2. § Environment & Config: Resend vars serve auth emails~~ — applied 2026-09-13 (§9 row).

## References
- Architecture: docs/context/architecture-context.md
- API context: docs/context/api-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md
