# Wave 2 — Spec 04: Cancellation Matching Plan

## Slice: 2b

## Summary

Insert Sooner Alert matching check between slot opening creation and offer loop trigger in the cancellation handler. When a match exists, set the alert to `matched` and create a priority offer.

## Acceptance Criteria

1. Cancellation of appointment with matching Sooner Alert sets alert to `matched`.
2. Matching requires same shop, same event type, opening earlier than alert holder's booking.
3. Only one alert matched per opening (latest original appointment wins).
4. Non-matching cancellations proceed to general offer loop unchanged.
5. Match stores `matchedSlotOpeningId` and `matchedAt` on the alert.

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/queries/sooner-alerts.ts` | Add `findMatchingSoonerAlert(slotOpeningId, eventTypeId, shopId)` |
| `src/app/api/manage/[token]/cancel/route.ts` | Insert matching check after slot opening creation |
| `src/lib/slot-recovery.ts` | Add `createPriorityOffer()` for Sooner Alert matches |

## Dependencies

- Spec 01 (schema)
- Coordinate with slice 2a on `queries/sooner-alerts.ts`

## Implementation Notes

- The matching query must join `soonerAlerts` with `appointments` to compare `slotOpening.startsAt < alertHolderAppointment.startsAt`.
- When multiple alerts match, pick the one with the latest original `appointment.startsAt`.
- `createPriorityOffer()` creates a `slotOffers` record with `offerSource: 'sooner_alert'` and sets `priorityExpiresAt` on the slot opening.
- The call to the general offer loop is conditional: skip if a Sooner Alert match was found.
