# Feature Loop Contract

## Goal
Make the booking form's error banner tell the truth (#84) as one spec-anchored use case, UC-6.
A customer with a slot selected must never be told to select a slot. Verify independently. Audit drift. Log the retrospective.

## Current state
- Feature: booking-error-banner (#84 slot selection state not updating after date change).
- Rigor: spec-anchored. Reason: the slice sits on the customer booking path, and UC-1 set the precedent by
  anchoring the same class of defect (missing save feedback) on the availability form.
- Surface: frontend
- Loop copy: v2.3 re-copied from the second-brain vault 2026-09-24 (jumps from v2). Check with `python3 scripts/loop-copies.py` in the vault.
- Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/` — RETRO copies friction with root cause LOOP there as `proj-astro--<topic>.md`.
- Wave: 1 of 1
- Phase: **shape:approved 2026-10-22 (owner).** SHAPE complete. Shape C selected. D1, D2 and D3 answered. V1 IMPLEMENTED 2026-10-22. VERIFY owed in a fresh session (AC-39 to AC-44).
- Spike: no separate file. The investigation is recorded as findings S1 to S6 in the shaping doc, because it
  read one component and disproved the issue's stated cause rather than opening a new question.
- Shaping: docs/shaping/booking-error-banner/booking-error-banner-shape.md (CURRENT, shapes A, B, C; C selected)
- Use case: docs/use-cases/UC-6-booking-error-banner.md (AC-39 to AC-44)
- Plans: docs/shaping/booking-error-banner/V1-plan.md
- Verify prompt: docs/shaping/booking-error-banner/verify-prompt.md (fresh session; AC-39 to AC-44, six adversarial checks, TC1 to TC3 in a browser)
- Criteria registry: docs/context/anchored-criteria.md (UC-6 rows added; UC-1 backfill still owed)
- Branch: fix/84-booking-error-banner (cut from origin/master at 6e02f26)
- Previous loop: cron-execution (#118) and its four follow-on slices, LIVE on master and production 2026-10-21. History in the timeline below.

### Key SHAPE finding

The issue's stated cause is wrong. `booking-form.tsx:1241` derives the slot highlight from the same state the
submit guard reads (`selectedSlot === slot.startsAt`), so the visual and the form state cannot disagree. The
reported screen is a stale banner: the slot button (`:1244`) and the date input (`:1196`) clear no error, and
the banner hard-codes "Please select a different time slot and try again." outside `{error.message}` (`:1449`),
so all twelve `setError` sites inherit slot advice. `handleSubmit` clears the error before checking the slot
(`:777`), so a second confirmation always succeeds — which is why four Playwright variants could not reproduce it.

## Wave plan
| Wave | Slices | Status |
|------|--------|--------|
| 1 | booking-error-banner V1 (AC-39 to AC-44). One slice: every part touches the same component and the same banner, and no part demos alone. | IMPLEMENTED 2026-10-22. VERIFY owed. |
| 1 | cron-execution V1 transport (AC-16 to AC-23), then V2 schedule (AC-24). Sequential: V2 is pointless until V1 lands. | VERIFIED PASS WITH FLAGS + DRIFT AUDITED + RETRO applied. LIVE on production 2026-10-21. |
| 1 | V1 save outcome (AC-1 to AC-11), then V2 live row check (AC-12 to AC-15). Sequential: same files. | VERIFIED PASS + DRIFT AUDITED + RETRO applied. Merged as PR #117. Staging TC1–TC6 remain. |

## Backlog
- Waves remaining: 0. booking-error-banner V1 implemented 2026-10-22; VERIFY owed in a fresh session.
- **Cron effort LIVE on master and production as of 2026-10-21.**
- **LIVE** — all eleven background jobs scheduled (daily, 02:00–05:00 UTC) and deployed. Four slices, each independently VERIFIED, DRIFT AUDITED and RETRO'd (drift docs under `docs/signals/drift/`):
  - #120 offer-loop past-slot guard (UC-3, invariant 34) — PR #126.
  - #118/#120 BR-6 lift: `expire-offers`, `expire-pending-recoveries` — PR #127.
  - #128 BR-5 history floor: `resolve-outcomes`, `expire-confirmations` behind `JOBS_HISTORY_FLOOR` (fail-closed, invariant 35) — PR #129, landed on master via recovery PR #132.
  - #118 `connect-reengagement` scheduled (last held job) — PR #130, landed via #132.
- **Cadence**: all daily (Vercel plan caps cron frequency at once per day). Post-launch target `*/15` (offer-expiry) / hourly (`expire-confirmations`) once on a plan or external scheduler that allows it — a one-line `vercel.json` change. See [[vercel-cron-daily-only]], `docs/production/cron-rollout.md`.
- **Production verified 2026-10-21**: `JOBS_HISTORY_FLOOR` set + redeployed; manual authorised runs of all five new/lifted jobs returned HTTP 200 with zero candidates and no errors (floor guard armed, operator transport works). No held jobs remain.
- **Remaining (post-launch, owner)**: #122 TC2–TC4 over a real nightly cycle with live bookings — jobs log 200s on schedule, a reminder row appears, no stale refund/cancel. Re-check `expire-confirmations` counts once real data exists.
- Deferred: overnight hours (BR-4, out of scope)
- Blocked specs: none

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-10-22 | 1 | SHAPE | one session | booking-error-banner (#84). `/shaping` run. Investigation disproved the issue's stated cause: the highlight is derived from the state the submit guard reads, so the two cannot disagree. Findings S1 to S6. The real defect is a stale banner plus a hard-coded second line that gives slot advice for every error. R0 to R7, CURRENT, shapes A/B/C, binary fit check; A fails R3 (message stays stored state), B fails R4 (date change leaves the previous attempt's error). Owner answered D1 spec-anchored, D2 yes (R4 must-have, so C selected), D3 keep all diagnostics. UC-6 (BR-1 to BR-6, AC-39 to AC-44), V1 plan, registry rows. No approval yet. |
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
C1 submitAttempted ─┐
C2 typed hint       ─┼─→ C3 derived bannerError ─→ V1
C4 SLOT_REQUIRED    ─┘
C5 clear on date change / slot click ─→ V1
```

## Critical path
✅ `shape:approved` → ✅ V1 (AC-39 to AC-44) → VERIFY (fresh session) → DRIFT AUDIT → RETRO.

## Architecture context updates needed (apply in RETRO)
Queued by UC-6, not yet applied:
1. ⏳ `architecture-context.md` §10: a new invariant — a message shown to a user is derived from the condition it describes, never stored independently of that condition.
2. ⏳ `code-standards.md`: per-message guidance travels with the message, never hard-coded into the component that renders it.

Applied 2026-10-07 (RETRO):
3. ✅ `code-standards.md` §API Routes: Server Actions return expected errors as `ActionResult` values, and throw only for unexpected failures.
4. ✅ `architecture-context.md` §10 invariant 31: shared client-safe validation rules live in `src/lib/`.

## References
- Architecture: docs/context/architecture-context.md
- API context: docs/context/api-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md
