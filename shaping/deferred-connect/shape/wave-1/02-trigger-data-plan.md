# Slice Plan: 02 — Trigger Data Queries

## Spec

`shaping/deferred-connect/02-trigger-data-queries.md`

## Acceptance Criteria

1. The dashboard page loader returns `noShowCount` (voided appointments for the shop).
2. The dashboard page loader returns `bookingCount` (total appointments for the shop).
3. The dashboard page loader returns `customerCount` (distinct customers for the shop).
4. The dashboard page loader returns `trialDay` (days since trial start, 0-indexed).
5. All 4 new values are passed as props to the ConnectCard component.

## Files to Modify

- `src/app/app/dashboard/page.tsx`

## Dependencies

None.
