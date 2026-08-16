# Slice Plan: 01 — Prefill Enhancement

## Spec

`shaping/deferred-connect/01-prefill-enhancement.md`

## Acceptance Criteria

1. The `stripe.accounts.create()` call includes `business_type`, `individual.first_name`, `individual.last_name`, `individual.email`, and `business_profile.product_description`.
2. All 5 fields appear in the Stripe dashboard after account creation in test mode.
3. Existing flows (return URL, refresh URL, webhook) still work.

## Files to Modify

- `src/app/api/settings/stripe-connect/create-account/route.ts`

## Dependencies

None.
