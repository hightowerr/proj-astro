# Spec 04: Service Settings UI — `isVirtual` Toggle + Guards

**Wave:** 1 | **Depends on:** 01 (schema)
**Design:** [`design-files/Service Editor Virtual Toggle (standalone).html`](design-files/Service%20Editor%20Virtual%20Toggle%20(standalone).html)

## What

Add an `isVirtual` toggle to the service editor. Gate it on active Calendar OAuth. Show a disconnection banner when virtual services exist but Calendar is disconnected.

## Why

D9: `isVirtual` is per service. Q4: toggle gated on Calendar to prevent dormant virtual services. Q5: disconnection banner prevents "why are my virtual services gone?" confusion.

## Files

| File | Change |
|------|--------|
| `src/app/app/settings/services/services-editor-shell.tsx` | Add `isVirtual` toggle to the service editor form. Disable toggle with inline message ("Connect Google Calendar to offer virtual services") when no `calendarConnection` exists. |
| `src/app/app/settings/services/page.tsx` | Pass `hasCalendarConnection: boolean` to the shell (query `calendarConnections` for the shop). |
| `src/app/app/settings/services/services-editor-shell.tsx` | Add contextual banner at top of service list when `hasCalendarConnection = false` AND any event type has `isVirtual = true`: "N virtual services are hidden from your booking page — reconnect Google Calendar to restore them." |
| `src/app/app/settings/services/actions.ts` (or equivalent) | Update create/edit service action to persist `isVirtual`. |

## Acceptance criteria

- [ ] Toggle visible in service editor
- [ ] Toggle disabled with message when Calendar not connected
- [ ] Toggle enabled and functional when Calendar connected
- [ ] Saving `isVirtual = true` persists to database
- [ ] Disconnection banner shows count of hidden virtual services
- [ ] Banner hidden when Calendar is connected or no virtual services exist

## Design

### Toggle — connected state (right pane, editor panel)

Location: inside **More options** accordion, directly below the **Operational buffer** row (10m / None / 5m / Default).

- **Checkbox toggle** (not a switch) with label **"Virtual service"** and subtitle **"Appointment via Google Meet instead of in-person."**
- When checked: info line appears below with `videocam` icon — **"A Meet link is generated per booking and sent with the confirmation."**
- Below the virtual toggle: existing **"Visible on booking page"** and **"Available for booking"** toggles (unchanged).
- Footer: **Reset** / **Save changes** buttons.

### Toggle — disconnected state (right pane, editor panel)

When `hasCalendarConnection === false`:

- Checkbox is **checked + disabled** (a service saved as virtual before a disconnect keeps its `isVirtual = true` value — toggle reads on but locked).
- Track goes tonal, eyebrow drops to muted, cursor is `not-allowed` — but the description stays legible so the owner can decide whether reconnecting is worth it.
- Info line changes to `link_off` icon: **"[Connect Google Calendar](/app/settings/calendar) to offer virtual services."** (helper text colour, not error — nothing has failed yet).
- Amber warning line with `warning` icon: **"This service stays virtual but is hidden from your booking page until Calendar is reconnected."**

### Service list — connected state (left pane)

- Virtual services show a chip: `videocam` icon + **"Virtual"** next to the service name.
- Physical services show no chip (unchanged).

### Service list — disconnected state (left pane)

- **Banner** above the service list (same weight as the soft-lock banner): amber tint, no border.
  - Heading: **"Calendar disconnected"** with `warning` icon.
  - Body: **"2 virtual services are hidden from your booking page — reconnect Google Calendar to restore them."**
  - CTA link: **"Reconnect Google Calendar"** → `/app/settings/calendar`.
- Banner renders only when `hasCalendarConnection === false` AND at least one row has `isVirtual = true`.
- Affected service rows drop to **72% opacity**; their chip flips from **"Virtual"** to **"Hidden"** so the count is traceable to specific services.

### Wiring notes

- Add `isVirtual: boolean` to `ServiceRow` and `ServiceEditorValues`.
- Carry it through `rowToValues` / `valuesToRow`.
- Add the comparison to `isDirtyValues` (otherwise flipping it never enables Save).
- Default it `false` in `getCreateDefaults`.
- Treat it as an advanced field in `hasAdvancedFieldErrors` so a server error force-opens the panel.
