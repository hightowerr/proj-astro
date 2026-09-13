# Feature Loop Contract

## Goal
Implement all specs in resend-emails (1 code wave). Verify independently in a new session.
Audit drift with zero unresolved divergences. Log the retrospective.

## Current state
- Feature: resend-emails (auth emails — password reset + verification). Issue #100.
- Surface: backend
- Wave: 1 of 1
- Phase: VERIFY COMPLETE (PASS WITH FLAGS, report in shape/wave-1/wave-1-verify.md) — awaiting DRIFT AUDIT
- Specs in scope: docs/shaping/resend-emails/ (02, 03, 04, 05, 06, 07 as code; 01, 08 as VERIFY checks; 09 done)
- Build order: docs/shaping/resend-emails/BUILD-ORDER.md
- Shape: docs/shaping/resend-emails/shape/resend-emails-shape.md
- Slices: docs/shaping/resend-emails/shape/resend-emails-slices.md
- Plans: docs/shaping/resend-emails/shape/wave-1/
- Design prototypes: docs/shaping/resend-emails/design/
- Branch: feat/auth-emails

## Wave plan
| Wave | Slices | Status |
|------|--------|--------|
| 1 | auth-emails (specs 02–06), stale-copy (spec 07) | Verified PASS WITH FLAGS (13/13), awaiting DRIFT AUDIT |

## Backlog
- Waves remaining: 0 after wave 1
- Deferred specs: 01 (Resend domain check), 08 (prod env check + smoke test) — VERIFY / human
- Blocked specs: none

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-07-06 | — | SHAPE | — | 9 specs + BUILD-ORDER written. Not implemented, not logged. |
| 2026-09-13 | — | SHAPE | — | Specs refreshed (ShowUp rebrand, billing-email template, line refs, 1 h expiry). 2 design prototypes added and checked. Shape doc, slices doc, 2 slice plans. Shape B: handlers move to `src/lib/auth-emails.ts` for testability. No spikes. |
| 2026-09-13 | 1 | IMPLEMENT | ~6 min agent time | 2 slices in parallel worktrees. auth-emails: `auth-emails.ts` + 9 tests, `auth.ts` +3/−10, 3 deviations, 3 friction signals. stale-copy: 2 files, 0 deviations. Merged to `feat/auth-emails`; typecheck + src lint clean. |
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
1. architecture-context.md § Key Flows: password reset and signup now send email via `src/lib/auth-emails.ts`; verification is best-effort, not gated.
2. architecture-context.md § Environment & Config: `RESEND_API_KEY` / `EMAIL_FROM_ADDRESS` now also serve auth emails.

## References
- Architecture: docs/context/architecture-context.md
- API context: docs/context/api-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md
