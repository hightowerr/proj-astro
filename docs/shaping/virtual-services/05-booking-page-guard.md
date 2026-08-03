# Spec 05: Booking Page — OAuth Guard + Video Call Indicator

**Wave:** 1 | **Depends on:** 01 (schema)

## What

Hide `isVirtual` services from the public booking page when Calendar OAuth is disconnected. Show a "Video call" indicator on virtual service cards when they are visible.

## Why

D5: no graceful degradation for virtual bookings. Q2: customer must know a service is virtual before booking.

## Files

| File | Change |
|------|--------|
| `src/lib/queries/event-types.ts` (L3-20) | Extend `getEventTypesForShop()` to accept `excludeVirtualIfNoCalendar: boolean`. When true, join against `calendarConnections` — if no active connection exists, filter out `isVirtual = true` rows. |
| `src/app/book/[slug]/page.tsx` (L121) | Pass `excludeVirtualIfNoCalendar: true` when calling `getEventTypesForShop()`. |
| `src/components/booking/service-selector.tsx` (or equivalent) | Render "Video call" badge/icon on service cards where `isVirtual = true`. |

## Acceptance criteria

- [ ] Virtual services hidden from booking page when Calendar disconnected
- [ ] Virtual services visible when Calendar connected
- [ ] Physical services always visible regardless of Calendar state
- [ ] "Video call" indicator visible on virtual service cards
- [ ] Indicator not shown on physical service cards

## Design

**Design reference:** service list in [`design-files/Service Editor Virtual Toggle (standalone).html`](design-files/Service%20Editor%20Virtual%20Toggle%20(standalone).html) — the same chip pattern used on the settings page applies to the public booking page.

**Page:** `/book/[slug]` — public booking page, service selection step.

- Virtual service cards show a chip: `videocam` icon + **"Virtual"** label, same visual weight as the duration badge (e.g. "20 min · £0 deposit").
- Physical service cards are unchanged — no chip, no icon.
- When Calendar is disconnected, virtual services are filtered out server-side (not hidden client-side) — the customer never sees a card they can't book.
