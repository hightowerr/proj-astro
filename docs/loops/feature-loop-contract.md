# Feature Loop Contract

## Goal
Make Vercel's scheduler execute every cron job (#118) as one spec-anchored use case, UC-2.
Switch the jobs on without refunding or cancelling a stale booking. Verify independently. Audit drift. Log the retrospective.

## Current state
- Feature: cron-execution (#118 no scheduled job has ever executed in production).
- Rigor: spec-anchored. Reason: the slice rewrites route authorization, and it switches on jobs that write payment state and reopen availability.
- Surface: backend
- Loop copy: v2.3 re-copied from the second-brain vault 2026-09-24 (jumps from v2). Check with `python3 scripts/loop-copies.py` in the vault.
- Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/` — RETRO copies friction with root cause LOOP there as `proj-astro--<topic>.md`.
- Wave: 1 of 1
- Phase: SHAPE complete 2026-10-18. Spike complete (two passes). Shape C selected. D1 and D2 answered by the owner. The owner accepted the correction to D2 on 2026-10-18, so `expire-offers` and `expire-pending-recoveries` stay off the schedule. **shape:approved 2026-10-18 (owner).** V1 and V2 IMPLEMENTED 2026-10-18. VERIFIED PASS WITH FLAGS 2026-10-18 (fresh session; 12/12 criteria, 2 trajectory flags, preview GET returns 401 not 405 on three job paths). DRIFT AUDITED (3/0, 0% shortcuts). RETRO applied 2026-10-18. **Loop is code-complete. Remaining for the owner: merge PR #119 then PR #121, deploy, and run TC2 to TC4 after one nightly cycle.**
- Shaping: docs/shaping/cron-execution/shape/cron-execution-shape.md (shapes A, B, C; C selected)
- Verify report: docs/shaping/cron-execution/shape/wave-1/wave-1-verify.md
- Drift: docs/signals/drift/cron-execution-wave-1.md
- Spike: docs/shaping/cron-execution/shape/spike-first-run-blast-radius.md
- Use case: docs/use-cases/UC-2-scheduler-executes-a-job.md (AC-16 to AC-24)
- Plans: docs/shaping/cron-execution/V1-plan.md, V2-plan.md
- Criteria registry: docs/context/anchored-criteria.md (created by UC-2; UC-1 backfill owed)
- Branch: shape/118-cron-execution (stacked on docs/context-hygiene, PR #119)
- Previous loop: availability-save-feedback (#57, #58), code-complete 2026-10-07, merged as PR #117. A3 TC1–TC6 on staging remain for the owner. History in the timeline below.

## Wave plan
| Wave | Slices | Status |
|------|--------|--------|
| 1 | cron-execution V1 transport (AC-16 to AC-23), then V2 schedule (AC-24). Sequential: V2 is pointless until V1 lands. | VERIFIED PASS WITH FLAGS + DRIFT AUDITED + RETRO applied. Merge and production checks remain. |
| 1 | V1 save outcome (AC-1 to AC-11), then V2 live row check (AC-12 to AC-15). Sequential: same files. | VERIFIED PASS + DRIFT AUDITED + RETRO applied. Merged as PR #117. Staging TC1–TC6 remain. |

## Backlog
- Waves remaining: 1
- **DONE pending merge** — offer loop past-slot guard (#120, UC-3, shape D). SHAPED + approved + V1 IMPLEMENTED 2026-10-19; **VERIFIED PASS 2026-10-20** (independent fresh session: AC-25 to AC-28 exit 0, gates clean, TC1/TC2 ran on local Postgres and passed, no-bypass confirmed across all 7 triggers). **Re-verified PASS 2026-10-20** by a second independent fresh session; all evidence reproduced (ACs exit 0, check clean, blocklist 4 commits, route test 8/8 on Neon). DRIFT AUDITED (PLAN 2/0, 0% shortcuts; `docs/signals/drift/offer-loop-past-slot-wave-1.md`) + RETRO applied (invariant 34, held-job notes, §4 schedule). `slotHasPassed` in `slot-recovery.ts`, route guard in `offer-loop/route.ts`, defensive `[]` in `getEligibleCustomers`. **MERGED to master 2026-10-20 (PR #126).**
- **DONE pending merge** — UC-2 BR-6 lift: schedule `expire-offers` + `expire-pending-recoveries` (#118 #120). The #120 guard cleared BR-6, so both jobs are scheduled at `*/15 * * * *`. AC-24 updated six→eight; **VERIFIED PASS 2026-10-20** (independent fresh session: AC-24 exit 0, UC-2 10/10, gates clean, vercel.json ↔ test ↔ docs cross-checked, #120 guard confirmed on master). DRIFT AUDITED (SPEC 1/0, PLAN 1/0, 0% shortcuts; `docs/signals/drift/br6-lift-schedule-offer-jobs.md`). Context files updated (architecture §4 Scheduled 8 / Held 3, background-jobs.md). On branch `feat/120-schedule-offer-expiry`. **Remaining: merge the PR, then watch the first production cron cycle (#122 TC2).**
- **DONE pending merge** — UC-2 BR-5 lift: schedule `resolve-outcomes` + `expire-confirmations` behind a history floor (#128, UC-4). `JOBS_HISTORY_FLOOR` (env, fail-closed) bounds both so pre-floor history is never resolved/refunded; scheduled resolve-outcomes `30 4 * * *`, expire-confirmations `40 4 * * *` (daily; hourly is the post-launch target — the current Vercel plan caps cron frequency at daily). AC-24 eight→ten; UC-4 AC-29 to AC-31. **VERIFIED PASS 2026-10-20** (independent fresh session: ACs exit 0, DB-backed AC-29/30 ran on Neon, 11/11 route regression, gates clean, fail-closed-before-lock confirmed, zero vercel/test/doc drift). DRIFT AUDITED (SPEC 1/0, PLAN 1/0, 0% shortcuts; `docs/signals/drift/br5-history-floor.md`) + RETRO applied (invariant 35, §4 Scheduled 10 / Held 1, env-setup). On branch `feat/128-jobs-history-floor` (stacked on #127). **Remaining: merge (after #127), and set `JOBS_HISTORY_FLOOR` in production before the first run, or both fail-closed.**
- **DONE pending merge** — schedule `connect-reengagement` (#118, last held job). Owner decided the campaign runs; the job is self-bounded (24–48h window on `stripeAccountCreatedAt`, deduped via `connectReengagementSentAt`), so no floor needed — just a schedule (daily 05:00 UTC). AC-24 ten→eleven. **VERIFIED PASS 2026-10-20** (independent fresh session: AC-24 exit 0, UC-2 10/10, gates clean, vercel.json ↔ test ↔ docs zero drift, route confirmed window-bounded + deduped). DRIFT AUDITED (SPEC 1/0, DOC 1/0, 0% shortcuts; `docs/signals/drift/connect-reengagement-schedule.md`) + RETRO applied (§4 Scheduled 11 / Held 0; corrected stale §7 flow prose for expire-offers and resolve-outcomes). On branch `feat/connect-reengagement-schedule` (stacked on #129). **All eleven background jobs are now scheduled. No held jobs remain.**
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
| 2026-10-18 | 1 | SHAPE | one session | cron-execution (#118). Spike pass 1: `resolve-outcomes` and `expire-confirmations` scan all history and change money, so a first run would refund served appointments. Pass 2: `expire-offers` and `expire-pending-recoveries` call the offer loop, which never checks whether a slot has passed, so a backlog sends stale SMS offers. R0–R8 set, shapes A/B/C, C selected for R7. D1 and D2 answered; D2's schedule half needs a correction. UC-2 (AC-16 to AC-24), V1 and V2 plans, criteria registry created. No approval yet. |
| 2026-10-18 | 1 | IMPLEMENT | one session | `shape:approved` by the owner. V1: new `src/lib/cron-route.ts` (`authorizeCronRequest`, `defineCronRoute`), applied to all 11 job routes. Each `POST` body became a local `run`, the inline secret block went to the factory, and both `GET` and `POST` now export through it. No job's selection or work changed. V2: `vercel.json` 9 schedules to 6. `tests/anchored/uc-2-cron-execution.test.ts` covers AC-16 to AC-24. 1 CODEBASE friction (recorder assets escaped the lint ignore). Gates green. VERIFY owed. |
| 2026-10-18 | 1 | VERIFY | fresh session | PASS WITH FLAGS. 12/12 criteria at exit 0, 3 gates green. Decisive evidence: `vercel curl` on the PR #121 preview returned 401, not 405, for GET on three job paths, which unit tests cannot prove. BR-4 confirmed line by line across all 11 routes. 2 flags: `eslint.config.mjs` changed outside any plan (CODEBASE friction already logged), and the AC-22 template-literal import prints a Vite warning (AGENT friction logged). 1 BLOCKED: Vercel attack-challenge mode intercepts preview POST. TC2 to TC4 await production. |
| 2026-10-18 | 1 | DRIFT AUDIT | — | 3 divergences, all EVOLUTION at the PLAN layer: test strategy exercises the factory rather than eleven route modules; the lint ignore changed unplanned; held-job docs became their own file. 0 shortcuts (0%). SPEC layer did not move, so the gate stays approved and no re-verification is owed. `docs/signals/drift/cron-execution-wave-1.md`. |
| 2026-10-18 | 1 | RETRO | — | Applied the queued architecture updates: §4 Cron Schedule rewritten as 6 scheduled plus 5 held (the old table listed `connect-reengagement` at 05:00, a schedule that never existed), §7 Outcome Resolution and Slot Recovery Loop marked held, invariants 32 and 33 added, the authorization row corrected, and a code-standards rule for job routes. 1 new pattern (guard-by-construction); reuse recorded on 3 existing patterns. 2 friction signals, neither root cause LOOP, so no vault copy. |

## Dependency graph
```
C1 shared day rule ─→ V1 (server result + save outcome) ─→ V2 (live row check)
```

## Critical path
`shape:approved` → V1 → V2 → VERIFY (new session, AC-16 to AC-24) → production TC1–TC4 after one nightly cycle.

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
