# Spec 07: Reminder SMS — Virtual Variant

**Wave:** 2 | **Depends on:** 01 (schema), 03 (booking flow stores meetLink)
**Design:** [`design-files/Confirmation SMS Virtual.dc.html`](design-files/Confirmation%20SMS%20Virtual.dc.html) — section **2a** (2 of 4)

## What

Add `isVirtual` conditional to 24h reminder SMS. Replace "at {{shop_name}}" with Meet link for virtual appointments.

## Why

D7: reminder is the most important touchpoint — it's when the customer decides whether to show up. A reminder without the Meet link for a virtual booking forces them to dig through old messages.

## Files

| File | Change |
|------|--------|
| `src/lib/messages.ts` (L498-619, `sendAppointmentReminderSMS`) | Query `meetLink` from appointment and `isVirtual` from event type. When virtual: swap template to the virtual variant below. |

## Templates

**In-person (unchanged):**
```
{{ tFirst }}, reminder: {{ tService }} tomorrow at {{ tTime }} at {{ tShop }}. Manage: {{ tManage }}
```
> Priya, reminder: Pre-quote consultation tomorrow at 09:00 at Northgate Services. Manage: showup.uk/b/7Q2F

**Virtual (new):**
```
{{ tFirst }}, reminder: your {{ tService }} video call is tomorrow at {{ tTime }}. Join: {{ tMeet }}. Manage: {{ tManage }}
```
> Priya, reminder: your Pre-quote consultation video call is tomorrow at 09:00. Join: meet.google.com/abc-defg-hij. Manage: showup.uk/b/7Q2F

Two changes: **"video call"** names the format, and the **Join clause** replaces `at {{ tShop }}`.

## Rules

1. **Say "video call", never "virtual", "online" or "Meet".** One phrase across SMS, email and the booking page — it tells the customer they don't need to travel, which is the whole job of this message.
2. **Join link before manage link.** Many phones truncate the notification after ~100 characters; the join URL has to survive that cut.
3. **Re-read the Meet link at send time.** It can be reissued after booking — the reminder uses the current link, not the one stored with the confirmation.

## Acceptance criteria

- [ ] Virtual reminder SMS includes Meet link
- [ ] Virtual reminder SMS says "video call" not "appointment at"
- [ ] Join link appears before manage link in the message
- [ ] Meet link is re-read from the appointment row at send time (not cached from booking)
- [ ] Physical reminder SMS unchanged
