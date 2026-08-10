# Spec 07: Accept Sooner Alert (Inbound SMS)

**Wave:** 4 | **Depends on:** 06 (Sooner Alert SMS)

## What

Extend the existing inbound SMS handler to recognise YES replies to Sooner Alert offers and create a new appointment for the earlier slot.

## Why

B2: "capture confirmation." This closes the loop — the customer's YES triggers the swap. Uses existing inbound SMS infrastructure (`/api/twilio/inbound`).

## Flow

1. Customer replies YES to Sooner Alert SMS
2. Inbound handler looks up latest open offer for this phone number
3. Detects offer source is `sooner_alert` (vs general `slot_recovery`)
4. Acquires Redis slot lock (same pattern as general recovery)
5. Checks slot opening still `open`
6. Creates new appointment for the earlier slot:
   - `source: 'sooner_swap'`
   - Same event type, same customer
   - Payment required per tier pricing (top-tier rules apply)
7. Marks offer `accepted`, alert `accepted`
8. **Triggers Sooner Swap execution** (spec 08) — auto-cancel original appointment
9. Sends confirmation SMS

### Differences from general slot recovery acceptance

| Aspect | General recovery | Sooner Alert |
|--------|-----------------|-------------|
| Source tag | `slot_recovery` | `sooner_swap` |
| Post-accept | Done | Triggers original appointment cancellation (spec 08) |
| Confirmation SMS | "You're booked for {time}" | "Swapped! You're now booked for {date} at {time}. Your {originalDate} booking has been cancelled." |

## Files

| File | Change |
|------|--------|
| `src/app/api/twilio/inbound/route.ts` | Branch on offer source — `sooner_alert` triggers swap flow |
| `src/lib/slot-recovery.ts` | Add `acceptSoonerAlert()` function (extends `acceptOffer()` pattern) |
| `src/lib/messages.ts` | Add `buildSoonerSwapConfirmationSms()` template |

## Acceptance criteria

- [ ] YES reply to Sooner Alert offer creates new appointment with `source: sooner_swap`
- [ ] Redis lock prevents concurrent acceptance (same safety as general recovery)
- [ ] Confirmation SMS references both new and cancelled dates
- [ ] Slot opening marked `filled`
- [ ] Sooner Alert status set to `accepted` with `acceptedAt` timestamp
- [ ] Triggers spec 08 (Sooner Swap execution) after new appointment created
- [ ] Lock failure returns "Sorry, this slot has just been taken" (same as general)
