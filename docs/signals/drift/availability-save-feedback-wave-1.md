# Drift: availability-save-feedback (Wave 1 — V1 + V2)

**Date**: 2026-10-07. **Use case**: [UC-1](../../use-cases/UC-1-save-availability-hours.md) (AC-1 to AC-15).
**Audited**: V1-plan, V2-plan, UC-1 spec and the DESIGN-BRIEF against the implementation
(`src/lib/availability-hours.ts`, `settings/availability/actions.ts`, `availability-settings-form.tsx`).
**Evidence**: anchored 15/15 pass, blocklist pass, `pnpm check` 0 errors (2 pre-existing warnings), typecheck clean.

## Deviation 1

- **Plan**: V2-plan, C3 ("`days` state: `{ openTime, closeTime, isClosed }` per day").
- **What diverged**: The plan left the container shape open. The implementation keys `days` state as a
  `Record<number, DayState>` (by `dayOfWeek`), not an array.
- **Layer**: PLAN. **Classification**: EVOLUTION.
- **Why**: Rows are addressed by `dayOfWeek` for ids (`day-N-open`), server-error merging and the submit
  focus guard. A record keyed by `dayOfWeek` makes those lookups direct. No behaviour change.

## Deviation 2

- **Plan**: V2-plan, C3 ("`rowErrors = { ...validateDayHours(days), ...serverErrors }`").
- **What diverged**: `validateDayHours` is not called on the state object directly. The form rebuilds a
  `DayHours[]` by iterating `initial.days` for the stable `dayOfWeek` keys and spreading the current
  `days[dayOfWeek]` state, then merges server errors.
- **Layer**: PLAN. **Classification**: EVOLUTION.
- **Why**: Consequence of Deviation 1 — the record-shaped state carries no `dayOfWeek` field, so the call
  site supplies it. Functionally identical to the plan; `validateDayHours` receives the same values.

## CODEBASE fix (not a spec/plan divergence)

- Making the time inputs controlled (V2) surfaced a pre-existing React warning: the inputs mixed
  `textDecoration` (shorthand) with `textDecorationColor` (longhand). Switched to `textDecorationLine`;
  visual identical. Logged at `docs/signals/friction/availability-form-textdecoration-shorthand.md`.

## Summary

- Evolution/shortcut ratio: **2/0** (0% shortcuts) — well below the 50% drift threshold.
- No behaviour deviation on the spec-anchored slice. No decision owed. No re-verification required.
- The spec (UC-1), both plans and the design brief are already accurate — no EVOLUTION re-approval needed.
- 1 CODEBASE friction logged. 0 spec changes.
