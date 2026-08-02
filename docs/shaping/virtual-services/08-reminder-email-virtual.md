# Spec 08: Reminder Email — Virtual Variant

**Wave:** 2 | **Depends on:** 01 (schema), 03 (booking flow stores meetLink)
**Design:** [`design-files/Reminder Email Virtual.dc.html`](design-files/Reminder%20Email%20Virtual.dc.html)

## What

Add `isVirtual` conditional to 24h reminder email. Replace location with "Join call" link for virtual appointments.

## Why

D7: email handles clickable links better than SMS. The "Join call" CTA in the email is the most natural way for the customer to access the Meet link.

## Files

| File | Change |
|------|--------|
| `src/lib/messages.ts` (L372-496, `sendAppointmentReminderEmail`) | Query `meetLink` from appointment and `isVirtual` from event type. When virtual: branch on `eventType.isVirtual` per the design below. |

## Design

Template key: `appointment-reminder`. Branch on `eventType.isVirtual`. Sent T-24h.

### Subject

- **Virtual:** `Reminder: your video call tomorrow with {{ shopName }}`
- **In-person:** `Reminder: your appointment tomorrow at {{ shopName }}`

"With" not "at" for virtual — there is no place to be at; the shop name still earns its spot for inbox recognition.

### Body — intro paragraph

- **Virtual:** "Your video call is tomorrow. Nothing to travel to — join from wherever you are. The link below opens the call and works on phone or laptop."
- **In-person:** "Your appointment is tomorrow. Here are the details. If anything has changed, you can move or cancel from the link at the bottom."

### Details table

| Field | Virtual | In-person |
|-------|---------|-----------|
| Service | Pre-quote consultation · 20 min | (same) |
| When | Thu 6 Aug · 09:00 – 09:20 | (same) |
| Where | `videocam` **Video call · Google Meet** | `place` 14 Northgate Row, Chester CH1 2HT |

### CTA buttons

- **Virtual:** Primary CTA is **"Join call"** button with `videocam` icon, linking to `meetLink`. Raw Meet URL printed beneath the button (clients that strip buttons still show a joinable link; customer can paste it into a second device). Below: **"Move or cancel this booking"** link.
- **In-person:** Primary CTA is **"Get directions"** button with `place` icon. Below: **"Move or cancel this booking"** link.

### Fallback — no Meet link yet

Suppress the "Join call" CTA entirely. Lead with **"Move or cancel this booking"** as the primary link. The reminder still sends — don't hold it. Never render an empty button.

### Footer

- Sign-off: "— {{ shopName }}"
- Unsubscribe-style text: "You're receiving this because you have a booking with {{ shopName }} tomorrow. Reminders are part of your booking — they stop once the appointment is over."
- Branding: SHOWUP · "Sent for {{ shopName }}"

## Acceptance criteria

- [ ] Virtual reminder email subject says "video call tomorrow with" (not "appointment tomorrow at")
- [ ] WHERE row shows `videocam` "Video call · Google Meet" (not street address)
- [ ] "Join call" button is the primary CTA with raw Meet URL beneath it
- [ ] Physical reminder email unchanged ("Get directions" CTA, street address)
- [ ] Fallback: "Join call" CTA suppressed when `meetLink` is null — "Move or cancel" leads instead
- [ ] Meet link is a clickable HTML anchor in the email body
