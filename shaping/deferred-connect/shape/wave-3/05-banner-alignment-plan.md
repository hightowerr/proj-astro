# Slice Plan: 05 — Appointments Banner Alignment

## Spec

`shaping/deferred-connect/05-appointments-banner-alignment.md`

## Acceptance Criteria

1. Appointments page with unprotected bookings but no trigger shows no banner.
2. Appointments page after no-show shows banner.
3. Appointments page on trial day 7 shows banner.

## Files to Modify

- `src/app/app/appointments/page.tsx`

## Dependencies

- 03 — Connect card visibility gate (same trigger condition)
