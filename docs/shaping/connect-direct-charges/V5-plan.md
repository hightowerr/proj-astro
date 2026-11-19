# V5 Plan — Shop Name on Card Statements

**Use case:** [UC-8](../../use-cases/UC-8-connect-direct-charges.md). **Criterion:** AC-72. **Rule:** BR-11.
**Issue:** #163. **Depends on:** V1. **Owner decision:** do it at cutover (2026-11-13). **Status:** approved by the owner 2026-11-13. Implemented 2026-11-13. VERIFY owed in a fresh session.

**Demo:** a shop that re-onboards at cutover takes a deposit, and the card statement shows the shop's name.

## Files to modify

- `src/app/api/settings/stripe-connect/create-account/route.ts`
- `tests/anchored/uc-8-connect-direct-charges.test.tsx`
- `docs/context/anchored-criteria.md`

## Structure

Add one field to the existing `business_profile` in `accounts.create`:

```ts
business_profile: {
  name: shop.name,            // new: Stripe derives the statement descriptor from it
  mcc: ...,                   // unchanged
  url: ...,                   // unchanged
  product_description: ...,   // unchanged
},
```

Do not set `settings.payments.statement_descriptor` directly. Stripe rejects raw values containing `'` or `"`, values under
5 or over 22 characters, and values with no Latin letter. From `business_profile.name`, Stripe derives a valid
descriptor itself.

### Evidence (Stripe sandbox, installed SDK 16.12, API 2024-06-20, 2026-11-13)

| `business_profile.name` | Derived `statement_descriptor` |
|---|---|
| (absent, current code) | `PROJ-ASTRO-GIT-STAGING` (from the URL) |
| `barbers0` | `BARBERS0` |
| `Bob's Barbers & Co` | `BOBS BARBERS & CO` |
| `The "Cut" Shop` | `THE CUT SHOP` |
| `Café Belle` | `CAFE BELLE` |
| 48-character name | first 22 characters |
| `Hi`, `1234` | URL fallback, as today |

The card prefix is the first 10 characters, derived automatically. Direct charges set no suffix, so the full descriptor
appears.

### Not in scope

- Existing connected accounts. Cutover resets them, and shops re-onboard through this path.
- Shop names Stripe cannot use (`Hi`, `1234`). These keep the URL fallback. Owner confirmed 2026-11-16 (F5 = A).
- A merchant editing the business name during Stripe onboarding. Stripe then uses their value.

## Test

| AC | Case |
|---|---|
| AC-72 | POST `create-account` with a shop named `Bob's Barbers`. Assert `accounts.create` receives `business_profile.name` equal to the shop name. |

The describe block carries no AC identifier (`criteria-isolation`).

## Human check

Fold into TC6 (live): after the first real deposit, the charge's `calculated_statement_descriptor` names the shop.
