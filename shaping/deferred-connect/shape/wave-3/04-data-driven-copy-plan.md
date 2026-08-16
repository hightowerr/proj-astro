# Slice Plan: 04 — Data-Driven Copy

## Spec

`shaping/deferred-connect/04-data-driven-copy.md`

## Acceptance Criteria

1. No-show variant shows correct counts from actual appointment data.
2. Day-7 variant omits no-show line.
3. Zero-booking edge case renders fallback copy.
4. Pluralization correct for all data points.

## Files to Modify

- `src/components/dashboard/connect-card.tsx`

## Dependencies

- 02 — Trigger data queries
- 03 — Connect card visibility gate
