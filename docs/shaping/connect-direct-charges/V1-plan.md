# V1 Plan — Onboarding Under Managed Risk

**Use case:** [UC-8](../../use-cases/UC-8-connect-direct-charges.md). **Criteria:** AC-56 to AC-58.
**Shape parts:** A1 (A1-A), A2, A10. **Depends on:** nothing. Probe P0 passed 2026-11-05.

**Demo:** a new merchant onboards on staging and reaches complete. V1 to V3 merge together (R8).

## Files to modify

- `src/app/api/settings/stripe-connect/create-account/route.ts`
- `src/app/api/settings/stripe-connect/dashboard/route.ts`
- `src/lib/stripe.ts`
- `src/components/settings/stripe-connect-card.tsx`
- `src/components/appointments/payment-card.tsx`
- `tests/anchored/uc-8-connect-direct-charges.test.tsx` (new)
- `docs/context/anchored-criteria.md`

## Structure

### Account creation (A1-A)

```ts
stripe.accounts.create({
  controller: {
    losses: { payments: "stripe" },
    fees: { payer: "account" },
    stripe_dashboard: { type: "full" },
    requirement_collection: "stripe",
  },
  // country, default_currency, metadata, business_type, individual, business_profile: unchanged
  capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
});
```

`transfers` stays: the API rejects `card_payments` without it (P2).

### Dashboard access (A2)

Add `STRIPE_DASHBOARD_URL = "https://dashboard.stripe.com"` to `src/lib/stripe.ts`. The `create-account`
already-complete branch and the `dashboard` route return it. `createLoginLink` fails on a full dashboard (P10).
`refresh` keeps `account_onboarding`, the only link type accepted (P8, P9).

### Fee honesty (A10)

- `FeeBreakdown`: keep "Deposit" and "Platform fee". The total row reads "Your payout before Stripe's fee".
- `stripe-connect-card.tsx`, both fee lines: state the 50p and that Stripe's processing fee also applies.
- Do not calculate Stripe's fee: the rate belongs to the merchant's Stripe account.
- Final wording goes through the owner at D5. Atelier Light tokens only.

## Tests

| AC | Case |
|----|------|
| AC-56 | Mock Stripe. POST `create-account`. Assert `controller` values, and that `type` is absent. |
| AC-57 | Complete shop. Both routes return the dashboard address, and `createLoginLink` is not called. |
| AC-58 | Render `FeeBreakdown` and the fee note. Assert that both name Stripe's fee. |

Describe blocks carry no AC identifier (`criteria-isolation`).
