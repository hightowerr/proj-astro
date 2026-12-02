# V1 plan — subscribe with a card (#167)

**Implements:** UC-10 flows main, 2a, 3a, 4a, 4b, 4c, 4d. **Shape:** A. **Depends on:** V0.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Decisions carried in

| # | Decision | Answer (owner, 2026-12-02) |
|---|----------|----------------------------|
| D1 | VAT | No VAT line. Prices are tax-exclusive, with no tax rate |
| D2 | Early subscriber | Charge at checkout. No `trial_end`, no Stripe trial |
| D3 | Polar | V1 adds Stripe beside Polar. V4 removes Polar |

## Files to create

| File | Content |
|------|---------|
| `drizzle/<NNNN>_shop_stripe_billing.sql` | Generated. Adds nullable `stripe_customer_id` and `stripe_subscription_id` to `shops`, each with a partial unique index where not null |
| `src/lib/stripe-billing.ts` | `mapStripeSubscriptionStatus(status)`: the BR-3 table, returning an app status or `null` for `incomplete`. `getOrCreateStripeCustomer(shop)`: reads `stripe_customer_id`, else creates a customer with `metadata.shopId` and stores the id |
| `src/lib/stripe-subscription-events.ts` | `isSubscriptionEvent(event)` and `applySubscriptionEvent(tx, event)`: find the shop by `stripe_customer_id`, drop the event when `event.created` is not after `last_webhook_event_at`, map the status, write status, `stripe_subscription_id` and `last_webhook_event_at`. Return an outcome for after-commit side effects (V2 uses it) |
| `src/app/app/billing/subscribe/actions.ts` | `startSubscriptionCheckout(plan)` server action: `requireAuth`, find the shop, get or create the customer, create a Checkout Session (`mode: "subscription"`, the plan's Price, `client_reference_id` = shop id, `success_url` = `/app/billing/processing`, `cancel_url` = `/app/billing/subscribe`), redirect to its URL |
| `tests/anchored/uc-10-subscription.test.ts` | AC-90 to AC-98. Each test name starts with its AC ID; describe blocks carry none |

## Files to modify

| File | Change |
|------|--------|
| `src/lib/schema.ts` | The two columns and indexes on `shops` |
| `src/app/api/stripe/webhook/route.ts` | Inside the existing transaction, after the dedup insert, route `isSubscriptionEvent` to `applySubscriptionEvent`. Payment-intent handling does not change |
| `src/app/app/billing/subscribe/checkout-button.tsx` | Call `startSubscriptionCheckout(plan)` in place of `authClient.checkout({ slug })`. Pass `monthly` or `annual` |
| `src/app/app/billing/subscribe/pricing-card.tsx` | Pass the plan, not a Polar slug |
| `src/lib/env.ts` | Add `STRIPE_PRICE_ID_MONTHLY` and `STRIPE_PRICE_ID_ANNUAL` to the schema; `checkEnv` requires both |
| `env.example` | The two Price ids |
| `docs/context/anchored-criteria.md` | AC-90 to AC-98 rows |

## Owner inputs before the demo

- Test-mode Product with monthly and annual Prices; ids set on Preview and Development.
- `customer.subscription.created`, `.updated` and `.deleted` added to the test-mode platform endpoint.
