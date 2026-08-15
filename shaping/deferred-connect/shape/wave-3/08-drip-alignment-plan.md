# Slice Plan: 08 — Drip Alignment

## Spec

`shaping/deferred-connect/08-drip-alignment.md`

## Acceptance Criteria

1. Day 3 of trial sends value check-in email (not Connect push).
2. Merchant who completed Connect before day 3 gets email skipped.
3. Email CTA links to dashboard (not Stripe Account Link).

## Files to Modify

- `src/lib/onboarding-drips.ts`

## Dependencies

- 03 — Connect card visibility gate (must know trigger logic)
