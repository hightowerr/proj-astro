# Spec: Prefill Enhancement

## Summary

Add 5 fields to the `stripe.accounts.create()` call to shrink the Stripe KYC form from ~10 minutes to ~2 minutes.

## Prerequisites

None — standalone, zero risk.

## Changes

### `src/app/api/settings/stripe-connect/create-account/route.ts`

Add to the `stripe.accounts.create()` call:

```typescript
business_type: "individual",
individual: {
  first_name: session.user.name?.split(" ")[0] ?? "",
  last_name: session.user.name?.split(" ").slice(1).join(" ") ?? "",
  email: session.user.email,
  address: { country: "GB" },
},
business_profile: {
  mcc: getMccForBusinessType(shop.businessType),
  url: `${appUrl}/book/${shop.slug}`,
  product_description: `${shop.name} — appointment booking via ShowUp`,  // NEW
},
```

### Fields added

| Field | Source | Question removed |
|-------|--------|-----------------|
| `business_type: "individual"` | Hardcoded | "What type of business?" |
| `individual.first_name` | `session.user.name` | First name |
| `individual.last_name` | `session.user.name` | Last name |
| `individual.email` | `session.user.email` | Email |
| `business_profile.product_description` | `shop.name` + template | Product description |

## Remaining KYC after prefill

ID document upload, bank details (sort code + account number), ToS acceptance.

## Evidence

- Wayfinder #50: all fields accepted for GB Express, no PSD2/account-token requirement.
- Must prefill BEFORE creating the first Account Link (Stripe constraint).

## Test plan

- [ ] Create Express account in Stripe test mode → verify 5 fields appear in Stripe dashboard
- [ ] Generate Account Link → verify Stripe form skips prefilled questions
- [ ] Verify existing flows (return URL, refresh URL, webhook) still work
