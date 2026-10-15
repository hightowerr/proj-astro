# V2: Live Row Check — Plan

**Use case:** [UC-1](../../use-cases/UC-1-save-availability-hours.md), AC-12 to AC-15. **Shape parts:** C3, C4.2. **Depends on:** V1.
**Design:** [DESIGN-BRIEF.md](./DESIGN-BRIEF.md) sets copy, tokens, placement and ARIA. Follow it exactly.
**Demo:** type 17:00–09:00 → the error appears at once. Save → no request, and focus moves to that day.

## Files

| File | Change |
|------|--------|
| `src/components/settings/availability-settings-form.tsx` | C3. Replace `closedDays` with `days` state: `{ openTime, closeTime, isClosed }` per day. Inputs become controlled (`value` and `onChange`). `rowErrors = { ...validateDayHours(days), ...serverErrors }`, recomputed each render. An edit to a day removes that day's `serverErrors` entry. `durationLabel` reads `days` state. An invalid row shows "Invalid hours" in `var(--al-error)` in the summary, not "open". C4.2: in the submit handler, if `rowErrors` is not empty, focus `#day-N-close` for the lowest-index invalid day and return. |
| `tests/anchored/uc-1-availability-form.test.tsx` | AC-12 to AC-15. AC-15 asserts the stub `action` is not called and `document.activeElement` is the first invalid close input. |

## Order

1. Controlled state with no behaviour change. V1 tests still pass.
2. Live errors and summary (AC-12, AC-13, AC-14).
3. Submit guard and focus (AC-15).
4. `pnpm check`, `pnpm blocklist`, `pnpm test:anchored`.

## Risks

- Disabled inputs are not in `FormData`. The server already skips closed days first, so this does not change.
- Sunday is `dayOfWeek` 0 and renders first. "First invalid day" means the first row on screen, which is the lowest index.
