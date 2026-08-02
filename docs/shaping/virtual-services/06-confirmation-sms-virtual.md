# Spec 06: Confirmation SMS — Virtual Variant

**Wave:** 2 | **Depends on:** 01 (schema), 03 (booking flow stores meetLink)
**Design:** [`design-files/Confirmation SMS Virtual.dc.html`](design-files/Confirmation%20SMS%20Virtual.dc.html) — section **1a** (1 of 4)

## What

Add `isVirtual` conditional to booking confirmation SMS. Replace location context with Meet link for virtual appointments.

## Why

D7: Meet link replaces location in all four messaging touchpoints. Confirmation SMS is the first message after booking.

## Files

| File | Change |
|------|--------|
| `src/lib/messages.ts` (L237-363, `sendBookingConfirmationSMS`) | Query the appointment's `meetLink` and the event type's `isVirtual`. When virtual: swap the `at {{ tShop }}` span for `. Video call: {{ tMeet }}`. |

## Templates

**In-person (unchanged):**
```
{{ tFirst }}, you're booked for {{ tService }} on {{ tDate }} at {{ tTime }} at {{ tShop }}. Manage: {{ tManage }}
```
> Priya, you're booked for Pre-quote consultation on Thu 6 Aug at 09:00 at Northgate Services. Manage: showup.uk/b/7Q2F

**Virtual (new):**
```
{{ tFirst }}, you're booked for {{ tService }} on {{ tDate }} at {{ tTime }}. Video call: {{ tMeet }}. Manage: {{ tManage }}
```
> Priya, you're booked for Pre-quote consultation on Thu 6 Aug at 09:00. Video call: meet.google.com/abc-defg-hij. Manage: showup.uk/b/7Q2F

The highlighted span `. Video call: {{ tMeet }}` replaces `at {{ tShop }}` — nothing else moves.

**Fallback (virtual, link not yet issued):**
```
{{ tFirst }}, you're booked for {{ tService }} on {{ tDate }} at {{ tTime }}. Video call. Link: {{ tManage }}
```
If Calendar hasn't returned a Meet link by send time, point at the manage page instead of holding the message. The Manage clause is dropped so the URL is never repeated.

## Rules

1. **Shop name never appears alongside the Meet link.** For a virtual booking the shop isn't the place; the sender ID already carries the name.
2. **Send the raw Meet URL, unshortened.** A recognisable `meet.google.com` host is what makes the message trustworthy; a shortener reads as spam and can break click-to-join.
3. **One segment, GSM-7 only.** The link costs ~28 characters, so long service names are the risk — truncate service name at 40 chars. No em dashes, curly quotes or emoji: each one forces UCS-2 and halves the segment to 70.
4. **Time is local to the customer's booking, not the shop.** Virtual bookings cross time zones; render time with the zone suffix when it differs from the shop's.

## Acceptance criteria

- [ ] Virtual booking confirmation SMS includes Meet link
- [ ] Virtual booking confirmation SMS does not include physical location
- [ ] Physical booking confirmation SMS unchanged
- [ ] Meet link is the raw `meet.google.com` URL (unshortened)
- [ ] Fallback to manage page URL when Meet link is not yet available
- [ ] Message stays within 1 SMS segment (GSM-7)
