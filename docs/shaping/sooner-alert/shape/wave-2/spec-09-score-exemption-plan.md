# Wave 2 — Spec 09: Score Exemption Plan

## Slice: 2c

## Summary

Modify the reliability scoring pipeline to exclude Sooner Swap cancellations (`sooner_swap_vacated` event type) from negatively impacting a customer's reliability score.

## Acceptance Criteria

1. Sooner Swap cancellation does not reduce customer's reliability score.
2. Sooner Swap cancellation does not increment no-show count.
3. Customer retains top-tier status after accepting a Sooner Alert.
4. Regular customer-initiated cancellations still impact score normally.
5. Score recomputation is deterministic (same inputs, same output).

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/scoring.ts` | Add exclusion filter for `sooner_swap_vacated` appointments |
| `src/app/api/jobs/resolve-outcomes/route.ts` | Verify outcome resolver skips sooner-swap-cancelled appointments |

## Dependencies

- Spec 01 (schema — `sooner_swap_vacated` event type must be recognizable)

## Implementation Notes

- The `sooner_swap_vacated` event type is the canonical signal. Add a WHERE NOT EXISTS subquery to the scoring aggregation.
- Verify the resolve-outcomes cron does not count sooner-swap-vacated as a void. If it filters by `status = 'booked'` (invariant #1), vacated appointments (status = cancelled) are already excluded.
- This is a leaf node — no other specs depend on it.
