# Spec 10: Vacancy Guard

**Wave:** 6 | **Depends on:** 08 (Sooner Swap execution)

## What

After a Sooner Swap, the customer's vacated original slot enters general slot recovery — but the system must guard against offering it back to the same customer who just swapped out of it.

## Why

CONTEXT.md: "The vacated slot enters general slot recovery as a normal `slotOpening`, but the system guards against offering it back to the same end-customer."

Without this guard, the customer could receive an offer for their own vacated slot — a confusing and broken experience.

## Mechanism

### Slot opening creation

When the Sooner Swap vacates the original appointment:
1. Create a `slotOpenings` record (same pattern as regular cancellation)
2. Store `excludeCustomerId` on the slot opening (the customer who swapped out)
3. Trigger general offer loop for this opening

### Eligibility filter

In `getEligibleCustomers()` (slot-recovery.ts):
- Add filter: `WHERE customer.id != slotOpening.excludeCustomerId`
- This is additive to existing filters (cooldown, opt-in, overlap, etc.)

### Schema

Add `excludeCustomerId` (nullable UUID FK) to `slotOpenings` table. Null for regular cancellations (no exclusion needed).

## Files

| File | Change |
|------|--------|
| `src/lib/schema.ts` | Add `excludeCustomerId` nullable UUID FK to `slotOpenings` |
| `drizzle/XXXX_sooner_alerts.sql` | Include in migration (or separate) |
| `src/lib/sooner-swap.ts` | Set `excludeCustomerId` when creating vacancy slot opening |
| `src/lib/slot-recovery.ts` | Add customer exclusion filter to eligibility query |

## Acceptance criteria

- [ ] Vacated slot creates a `slotOpening` with `excludeCustomerId` set
- [ ] General offer loop does not offer the vacated slot to the excluded customer
- [ ] Other eligible customers receive the offer normally
- [ ] `excludeCustomerId` is null for regular (non-swap) cancellations
- [ ] Excluded customer can still receive offers for OTHER slot openings
