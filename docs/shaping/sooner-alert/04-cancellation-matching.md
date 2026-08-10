# Spec 04: Cancellation Matching

**Wave:** 2 | **Depends on:** 01 (schema)

## What

When a cancellation creates a slot opening, check for active Sooner Alerts that match the same event type and would benefit from the earlier slot. If a match exists, set the alert to `matched` and create a priority offer before the general slot recovery loop.

## Why

G1: "Top-tier customers get seen sooner than their booked date when earlier capacity exists." This is the core matching engine — the moment a cancellation converts into a Sooner Alert opportunity.

## Matching rules

A Sooner Alert matches a slot opening when ALL conditions are true:

1. `soonerAlert.shopId === slotOpening.shopId`
2. `soonerAlert.eventTypeId === cancelledAppointment.eventTypeId` (same service)
3. `soonerAlert.status === 'active'`
4. `slotOpening.startsAt < alertHolderAppointment.startsAt` (the opening is EARLIER than their current booking)
5. `slotOpening.startsAt > now` (the opening is in the future)

### Multiple matches

If multiple Sooner Alerts match the same opening:
- Pick the one with the **latest** original appointment (the customer waiting longest benefits most)
- Only one alert is matched per opening
- Remaining alerts stay `active` for future openings

## Integration point

The cancellation handler (`/api/manage/[token]/cancel`) already creates a `slotOpenings` record and triggers the offer loop. Insert the Sooner Alert check **between** slot opening creation and offer loop trigger:

```
cancel appointment
  → create slot opening
  → [NEW] check for matching Sooner Alerts
  → if match: set alert to `matched`, create priority offer, set priority window
  → else: trigger general offer loop (unchanged)
```

## Files

| File | Change |
|------|--------|
| `src/lib/queries/sooner-alerts.ts` | Add `findMatchingSoonerAlert(slotOpeningId, eventTypeId, shopId)` |
| `src/app/api/manage/[token]/cancel/route.ts` | Insert matching check after slot opening creation |
| `src/lib/slot-recovery.ts` | Add `createPriorityOffer()` for Sooner Alert matches |

## Acceptance criteria

- [ ] Cancellation of appointment with matching Sooner Alert sets alert to `matched`
- [ ] Matching requires same shop, same event type, opening earlier than alert holder's booking
- [ ] Only one alert matched per opening (latest original appointment wins)
- [ ] Non-matching cancellations proceed to general offer loop unchanged
- [ ] Match stores `matchedSlotOpeningId` and `matchedAt` on the alert
