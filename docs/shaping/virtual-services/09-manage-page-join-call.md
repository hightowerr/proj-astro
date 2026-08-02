# Spec 09: Manage Page — "Join Call" Link

**Wave:** 2 | **Depends on:** 01 (schema), 03 (booking flow stores meetLink)
**Design:** [`design-files/Manage Booking Join Call (standalone).html`](design-files/Manage%20Booking%20Join%20Call%20(standalone).html)

## What

Show a "Join call" link on the manage page for virtual appointments, replacing the location section. Chosen layout: **option 1C — promoted to the action row**.

## Why

D7: manage page is one of the five surfaces that need virtual-aware rendering. The link is always visible (Q8 — no time-gating, consistent with SMS).

## Files

| File | Change |
|------|--------|
| `src/app/manage/[token]/page.tsx` (L30-70) | Add `meetLink: appointments.meetLink` and `isVirtual: eventTypes.isVirtual` to the query select (the query already joins `eventTypes` for `eventTypeName`). Pass both to `ManageBookingView`. |
| `src/components/manage/manage-booking-view.tsx` | When `isVirtual`: WHERE collapses to a one-line fact and "Join call" becomes the primary action above Reschedule/Cancel. Branch once at the location section — nothing else on the page changes. |

## Design — option 1C (chosen): promoted to the action row

WHERE collapses to a one-line **"Video call · Google Meet"** fact (with `videocam` icon) and **"Join call"** becomes the page's primary action button, above Reschedule / Cancel. Keeps every button in one place.

### Layout (both desktop and mobile)

- Header: shop branding (`dashboard_customize` icon + shop name)
- Label: **"Manage your booking"**
- Service name heading (e.g. "Pre-quote consultation")
- Greeting: "Hi {{ firstName }} — here's everything for {{ dayName }}."
- Details table:
  - **When:** Thu 6 Aug · 09:00 – 09:20
  - **Where:** `videocam` Video call · Google Meet (one-line fact, replaces street address)
  - **Deposit:** £0 · none held
- Action stack:
  1. **"Join call"** button (primary, `videocam` icon) — state-dependent, see below
  2. **Reschedule** / **Cancel booking** buttons (secondary)
- Footer: "Need something else? Call the shop on {{ phone }}." (mobile shortens to "Call {{ phone }}.")

Desktop centres a 560px sheet on the canvas. Mobile is the same sheet edge-to-edge at 390px — buttons are already full-width, nothing reflows except page padding. Mobile stacks Reschedule and Cancel vertically (both stay at 44px+ touch targets).

### Four states of the join block

| State | WHERE text | Button | Subtitle | Notes |
|-------|-----------|--------|----------|-------|
| **Early** (>10 min out) | Video call · Google Meet | `videocam` **Join call** (disabled) | "Opens at 08:50." | Button present but inert — disabled, not hidden. A missing control reads as a broken page. |
| **Open** (within join window) | Video call · Google Meet | `videocam` **Join call** (active, navy CTA) | "Starts in 6 minutes." (green tint) | Only state with the active navy CTA. Countdown replaces instruction line. |
| **Link pending** (no meetLink) | Video call (no "· Google Meet") | `schedule` **Link on its way** (disabled) | "We'll email it as soon as it's ready." | Calendar hasn't returned a URL yet. Honest label, no dead link, no address fallback. |
| **Past / cancelled** | Video call · ended | `videocam` **Join call** (greyed out) | "This appointment has ended." | Whole block greys out. Join button stays visible but inert so the record reads as a video appointment. Reschedule/Cancel replaced by **"Book again"**. |

### In-person reference (unchanged)

WHERE shows street address with a **"Get directions"** link (`near_me` icon). No "Join call" button. Reschedule / Cancel booking as before.

## Acceptance criteria

- [ ] Virtual appointment manage page shows "Join call" as primary action above Reschedule/Cancel
- [ ] WHERE row shows `videocam` "Video call · Google Meet" (not street address)
- [ ] Early state: button visible but disabled, shows "Opens at {{ joinTime }}."
- [ ] Open state: button active (navy CTA), shows countdown "Starts in N minutes."
- [ ] Link pending state: shows "Link on its way" with `schedule` icon and "We'll email it as soon as it's ready."
- [ ] Past state: greyed out, "This appointment has ended.", "Book again" replaces Reschedule/Cancel
- [ ] Physical appointment manage page unchanged (street address, "Get directions")
- [ ] Mobile: Reschedule and Cancel stack vertically at 44px+ touch targets
