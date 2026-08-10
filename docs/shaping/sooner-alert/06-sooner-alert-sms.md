# Spec 06: Sooner Alert SMS

**Wave:** 3 | **Depends on:** 04 (cancellation matching)

## What

Send a priority offer SMS to the Sooner Alert holder when their alert is matched to a slot opening.

## Why

B2: "No opt-in/notification workflow exists to offer short-notice backfill slots and capture confirmation." This is the notification half of the barrier. The SMS is distinct from general slot recovery offers — it's personalised and references the customer's existing booking.

## Template

```
{{ tFirst }}, a {{ tTime }} {{ tService }} slot just opened on {{ tDate }} — {{ tDaysBefore }} days earlier than your {{ tOriginalDate }} booking. Reply YES within 30 min to swap.
```

> Priya, a 14:00 Colour & Cut slot just opened on Tue 5 Aug — 4 days earlier than your Sat 9 Aug booking. Reply YES within 30 min to swap.

### Virtual variant

```
{{ tFirst }}, a {{ tTime }} {{ tService }} video call just opened on {{ tDate }} — {{ tDaysBefore }} days earlier than your {{ tOriginalDate }} booking. Reply YES within 30 min to swap. Join link follows.
```

### Key differences from general slot recovery SMS

| Aspect | General recovery | Sooner Alert |
|--------|-----------------|-------------|
| Audience | Any eligible customer | Specific alert holder |
| Framing | "A slot opened" | "A slot opened — X days earlier than your booking" |
| Action | "Reply YES to claim" | "Reply YES to swap" |
| Context | No prior booking mentioned | References existing booking date |

## Implementation

Reuse the existing `sendSms()` infrastructure from `messages.ts`. Create the offer via `slot-recovery.ts` with a new `offerSource: 'sooner_alert'` to distinguish from general offers in `slotOffers`.

## Files

| File | Change |
|------|--------|
| `src/lib/messages.ts` | Add `buildSoonerAlertOfferSms()` template function |
| `src/lib/slot-recovery.ts` | Call SMS from `createPriorityOffer()` (spec 04) |
| `src/lib/schema.ts` | Add `sooner_alert` to `slotOfferSource` (if not using existing enum) |

## Acceptance criteria

- [ ] SMS sent immediately when Sooner Alert is matched
- [ ] SMS mentions days-earlier benefit and original booking date
- [ ] SMS says "swap" not "claim" (different from general recovery)
- [ ] Virtual variant uses "video call" copy (same pattern as spec 10 virtual services)
- [ ] SMS under 160 chars (segment check — may need two templates: short/long service names)
- [ ] Slot offer record created with source distinguishing it from general offers
- [ ] Message dedup prevents duplicate sends
