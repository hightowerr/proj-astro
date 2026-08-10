# Wave 3 — Spec 06: Sooner Alert SMS Plan

## Slice: 3c

## Summary

Send a priority offer SMS to the Sooner Alert holder when matched. Template uses "swap" framing and references the days-earlier benefit. Create slot offer with source `sooner_alert`.

## Acceptance Criteria

1. SMS sent immediately when Sooner Alert is matched.
2. SMS mentions days-earlier benefit and original booking date.
3. SMS says "swap" not "claim" (different from general recovery).
4. Virtual variant uses "video call" copy.
5. SMS under 160 chars (segment check).
6. Slot offer record created with source distinguishing it from general offers.
7. Message dedup prevents duplicate sends.

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/messages.ts` | Add `buildSoonerAlertOfferSms()` template function |
| `src/lib/slot-recovery.ts` | Call SMS from `createPriorityOffer()` (spec 04) |
| `src/lib/schema.ts` | Add `sooner_alert` to `slotOfferSource` if not using existing enum |

## Dependencies

- Spec 04 (cancellation matching — triggers the SMS)

## Implementation Notes

- Template: `{{ tFirst }}, a {{ tTime }} {{ tService }} slot just opened on {{ tDate }} — {{ tDaysBefore }} days earlier than your {{ tOriginalDate }} booking. Reply YES within 30 min to swap.`
- Virtual variant: replace "slot" with "video call" and append "Join link follows."
- Character count is critical — may need short/long templates for different service name lengths.
- Use existing `sendSms()` from messages.ts.
- Offer source: `sooner_alert` (distinct from `slot_recovery`).
