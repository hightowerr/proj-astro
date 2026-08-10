# Wave 6 — Spec 10: Vacancy Guard Plan

## Slice: 6a

## Summary

After a Sooner Swap, create a slot opening for the vacated slot with `excludeCustomerId` set to the swap originator. The general offer loop must not offer this slot back to the customer who just swapped out.

## Acceptance Criteria

1. Vacated slot creates a `slotOpening` with `excludeCustomerId` set.
2. General offer loop does not offer the vacated slot to the excluded customer.
3. Other eligible customers receive the offer normally.
4. `excludeCustomerId` is null for regular (non-swap) cancellations.
5. Excluded customer can still receive offers for OTHER slot openings.

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/sooner-swap.ts` | Set `excludeCustomerId` when creating vacancy slot opening |
| `src/lib/slot-recovery.ts` | Add customer exclusion filter to eligibility query |

## Dependencies

- Spec 08 (swap execution — must complete before vacancy is created)

## Implementation Notes

- The `excludeCustomerId` column is already added by wave 1 (spec 01).
- After swap execution, create a `slotOpenings` record with `excludeCustomerId = customerId`.
- In `getEligibleCustomers()`, add filter: `WHERE customer.id != slotOpening.excludeCustomerId`.
- This is the last spec in the critical path.
