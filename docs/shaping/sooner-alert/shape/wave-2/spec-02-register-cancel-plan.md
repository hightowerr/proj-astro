# Wave 2 — Spec 02: Register/Cancel API Plan

## Slice: 2a

## Summary

Two manage-token-authenticated endpoints: POST (create alert) and DELETE (cancel alert). Tier-gated. New query module for Sooner Alert CRUD.

## Acceptance Criteria

1. POST creates alert for top-tier customer with valid booked appointment.
2. POST returns 403 for non-top-tier customers.
3. POST returns 400 for cancelled or past appointments.
4. POST returns 409 if active alert already exists.
5. DELETE sets status to `cancelled`.
6. DELETE returns 404 if no active alert.
7. Both endpoints validate manage token (same pattern as cancel route).

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/app/api/manage/[token]/sooner-alert/route.ts` | New file — POST + DELETE handlers |
| `src/lib/queries/sooner-alerts.ts` | New file — `createSoonerAlert()`, `cancelSoonerAlert()`, `getActiveSoonerAlert()` |

## Dependencies

- Spec 01 (schema — `soonerAlerts` table must exist)

## Implementation Notes

- Follow the manage token validation pattern from `manage/[token]/cancel/route.ts`.
- Load customer tier via existing scoring/tier query for the shop.
- `eventTypeId` is looked up from the appointment record.
- Coordinate with slice 2b: both write to `queries/sooner-alerts.ts`. Functions are distinct.
