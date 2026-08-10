# Wave 3 — Spec 05: Priority Window Plan

## Slice: 3b

## Summary

When a Sooner Alert is matched, the general slot recovery offer loop skips the opening for 30 minutes. `priorityExpiresAt` column on `slotOpenings` (added in wave 1).

## Acceptance Criteria

1. Matched Sooner Alert sets `priorityExpiresAt` on the slot opening.
2. General offer loop skips openings with active priority window.
3. General offer loop includes openings with expired priority window.
4. Cancelling a Sooner Alert during priority window clears `priorityExpiresAt`.
5. Priority window is 30 minutes (configurable constant).

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/slot-recovery.ts` | Add priority window filter to opening eligibility query |

## Dependencies

- Spec 04 (cancellation matching — sets `priorityExpiresAt`)

## Implementation Notes

- The `priorityExpiresAt` column is already added by wave 1 (spec 01).
- The filter is additive: `WHERE priorityExpiresAt IS NULL OR priorityExpiresAt <= now()`.
- Export a constant `SOONER_ALERT_PRIORITY_WINDOW_MS = 30 * 60 * 1000` or equivalent.
- When alert is cancelled, update the slot opening: `SET priorityExpiresAt = NULL`.
