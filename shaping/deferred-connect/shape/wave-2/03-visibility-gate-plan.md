# Slice Plan: 03 — Connect Card Visibility Gate

## Spec

`shaping/deferred-connect/03-connect-card-visibility-gate.md`

## Acceptance Criteria

1. New shop with 0 bookings shows no Connect card on dashboard.
2. Shop with 3 bookings, 0 no-shows, trial day 3 shows no Connect card.
3. Shop with 1 no-show on trial day 2 shows Connect card (amber, Tier 2).
4. Shop on trial day 7 with 0 no-shows shows Connect card (navy, Tier 1).
5. Shop with `complete` status shows no Connect card (existing behaviour).
6. Nav dot remains visible when card is hidden.

## Files to Modify

- `src/components/dashboard/connect-card.tsx`
- `src/app/app/dashboard/page.tsx` (pass new props)

## Dependencies

- 02 — Trigger data queries (needs `noShowCount`, `trialDay` props)
