# Wave 1 — Spec 01: Schema Migration Plan

## Slice: 1a

## Summary

Create `soonerAlerts` table, `soonerAlertStatus` pgEnum, add `sooner_swap` to appointment source values, add `priorityExpiresAt` to `slotOpenings`, add `excludeCustomerId` to `slotOpenings`. Single migration file.

## Acceptance Criteria

1. Create `soonerAlerts` table with all columns and constraints per spec 01.
2. Create `soonerAlertStatus` enum with 5 values: `active`, `matched`, `accepted`, `expired`, `cancelled`.
3. Add `sooner_swap` as a valid appointment source value.
4. Add unique constraint on `appointmentId` to prevent duplicate alerts.
5. Add `priorityExpiresAt` nullable timestamp to `slotOpenings` table (spec 05 prerequisite).
6. Add `excludeCustomerId` nullable UUID FK to `slotOpenings` table (spec 10 prerequisite).

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/schema.ts` | Add `soonerAlertStatus` pgEnum. Add `soonerAlerts` table. Add `sooner_swap` to `appointmentSource` enum (or create if needed). Add `priorityExpiresAt` and `excludeCustomerId` to `slotOpenings`. |
| `drizzle/XXXX_sooner_alerts.sql` | Migration file for all schema changes. |

## Dependencies

None — this is the foundation slice.

## Implementation Notes

- Follow existing Drizzle table definition patterns (see `appointments`, `slotOpenings` in schema.ts).
- Use `uuid` for all ID columns. Use `pgEnum` for status.
- Foreign keys: `shopId → shops`, `appointmentId → appointments`, `eventTypeId → eventTypes`, `customerId → customers`, `matchedSlotOpeningId → slotOpenings`.
- The `priorityExpiresAt` and `excludeCustomerId` columns on `slotOpenings` are additive — they do not change existing behavior until waves 3 and 6 use them.
- Generate migration number by checking the latest migration file in `drizzle/`.
