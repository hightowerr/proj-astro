# Wave 4 — Spec 07: Accept Sooner Alert Plan

## Slice: 4a

## Summary

Extend the inbound SMS handler to recognise YES replies to Sooner Alert offers. Create new appointment for the earlier slot with source `sooner_swap`. Trigger Sooner Swap execution (spec 08).

## Acceptance Criteria

1. YES reply to Sooner Alert offer creates new appointment with `source: sooner_swap`.
2. Redis lock prevents concurrent acceptance (same safety as general recovery).
3. Confirmation SMS references both new and cancelled dates.
4. Slot opening marked `filled`.
5. Sooner Alert status set to `accepted` with `acceptedAt` timestamp.
6. Triggers spec 08 (Sooner Swap execution) after new appointment created.
7. Lock failure returns "Sorry, this slot has just been taken" (same as general).

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/app/api/twilio/inbound/route.ts` | Branch on offer source — `sooner_alert` triggers swap flow |
| `src/lib/slot-recovery.ts` | Add `acceptSoonerAlert()` function (extends `acceptOffer()` pattern) |
| `src/lib/messages.ts` | Add `buildSoonerSwapConfirmationSms()` template |

## Dependencies

- Spec 06 (Sooner Alert SMS — offers must exist)

## Implementation Notes

- Inbound handler looks up latest open offer for phone number (existing pattern).
- Branch: if `offer.source === 'sooner_alert'`, call `acceptSoonerAlert()` instead of `acceptOffer()`.
- `acceptSoonerAlert()` creates appointment with `source: sooner_swap`, marks alert `accepted`.
- Confirmation SMS: "Swapped! You're now booked for {date} at {time}. Your {originalDate} booking has been cancelled."
- Spec 08 (swap execution) is called AFTER new appointment creation.
