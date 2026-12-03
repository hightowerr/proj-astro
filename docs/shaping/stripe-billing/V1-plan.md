# V1 plan — subscribe with a card (#167)

**Implements:** UC-10 flows main, 1c, 2a, 2b, 3a, 4a, 4b, 4c, 4d, 4h, 4i. **Shape:** A. **Depends on:** V0.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Decisions carried in

| # | Decision | Answer (owner, 2026-12-02) |
|---|----------|----------------------------|
| D1 | VAT | No VAT line. Prices are tax-exclusive, with no tax rate |
| D2 | Early subscriber | Charge at checkout. No `trial_end`, no Stripe trial |
| D3 | Polar | V1 adds Stripe beside Polar. V4 removes Polar |
| Q9 | Portal and refunds | Cancel at period end; upgrade now, downgrade at renewal; 14-day annual money-back by hand; reason prompt, no retention offer (grill 2026-12-03) |
| Q8 | Price | £49 monthly, £468 annual. Stripe Prices are the only source; the subscribe card and landing page read them (grill 2026-12-03) |
| Q5 | Event order | Read current state from Stripe; sync on return from Checkout; outcome checks AC-110, AC-111 (grill 2026-12-03) |
| Q3 | Double subscription | All three guards: page redirect, checkout refusal, webhook ignore (grill 2026-12-02) |

## Files to create

| File | Content |
|------|---------|
| `drizzle/<NNNN>_shop_stripe_billing.sql` | Generated. Adds nullable `stripe_customer_id` and `stripe_subscription_id` to `shops`, each with a partial unique index where not null |
| `src/lib/stripe-billing.ts` | `mapStripeSubscriptionStatus(status)`: the BR-3 table, returning an app status or `null` for `incomplete`. `getOrCreateStripeCustomer(shop)`: reads `stripe_customer_id`, else creates a customer with `metadata.shopId` and stores the id |
| `src/lib/stripe-subscription-events.ts` | `isSubscriptionEvent(event)`. `syncShopSubscription(shop, subscriptionId)`: retrieve the subscription from Stripe, apply the BR-11 second-subscription guard, map the status, write status and `stripe_subscription_id`, set `last_webhook_event_at` for logging only. Return the previous and new status for after-commit side effects (V2 uses them). The webhook calls it with the event's subscription id; event contents are never written (BR-5) |
| `src/app/app/billing/subscribe/actions.ts` | `startSubscriptionCheckout(plan)` server action: `requireAuth`, find the shop, get or create the customer, create a Checkout Session (`mode: "subscription"`, the plan's Price, `client_reference_id` = shop id, `success_url` = `/app/billing/processing?session_id={CHECKOUT_SESSION_ID}`, `cancel_url` = `/app/billing/subscribe`), redirect to its URL. Before creating the session, list the customer's subscriptions; when one is `active`, `past_due` or `incomplete`, create a Billing Portal session and redirect there instead (BR-11) |
| `src/lib/stripe-prices.ts` | `getProPrices()`: retrieve both Prices, return amount in pounds, currency symbol, and the annual per-month figure. Cached for one hour with `unstable_cache` or `fetch` revalidation |
| `tests/anchored/uc-10-subscription.test.ts` | AC-90 to AC-98, AC-107 to AC-110. AC-111 and AC-112 go in `tests/anchored/uc-10-subscription-ui.test.tsx`, rendered with no webhook delivered. Each test name starts with its AC ID; describe blocks carry none |

## Files to modify

| File | Change |
|------|--------|
| `src/lib/schema.ts` | The two columns and indexes on `shops` |
| `src/app/api/stripe/webhook/route.ts` | Inside the existing transaction, after the dedup insert, route `isSubscriptionEvent` to `syncShopSubscription` with the event's subscription id. Payment-intent handling does not change |
| `src/app/app/billing/subscribe/checkout-button.tsx` | Call `startSubscriptionCheckout(plan)` in place of `authClient.checkout({ slug })`. Pass `monthly` or `annual` |
| `src/app/app/billing/subscribe/pricing-card.tsx` | Pass the plan, not a Polar slug. Remove the four price constants and the `$` symbol; render amount and currency from `getProPrices()` props. Under the annual price, show the yearly saving computed from the two Prices and "14-day money-back guarantee" (BR-14) |
| `src/components/landing/pricing-section.tsx` | Remove `MONTHLY_PRICE` and the 0.8 arithmetic; render from `getProPrices()` through its server parent. On a Stripe error, hide the amount and keep the section |
| `src/app/app/billing/processing/page.tsx`, `actions.ts` | On load with `session_id`, a server action retrieves the session, checks it belongs to the shop, calls `syncShopSubscription`, and returns the status and next charge date. When `active`, show "You're live. Your booking page is taking bookings. Next charge on <date>." with a dashboard button. Keep the poll as the fallback |
| `src/app/app/billing/subscribe/page.tsx` | Before the heal block, redirect a shop whose status is `active` or `past_due` to `/app/dashboard` (BR-11). V3 and V4 edit other blocks of this file |
| `src/lib/env.ts` | Add `STRIPE_PRICE_ID_MONTHLY` and `STRIPE_PRICE_ID_ANNUAL` to the schema; `checkEnv` requires both |
| `env.example` | The two Price ids |
| `docs/context/anchored-criteria.md` | AC-90 to AC-98 and AC-107 to AC-112 rows |

## Owner inputs before the demo

- Test-mode Product with monthly and annual Prices; ids set on Preview and Development.
- `customer.subscription.created`, `.updated` and `.deleted` added to the test-mode platform endpoint.

## Release check — stranded trials (grill Q7)

Before the release, run this query on production. If it returns a real shop, apply the cutover rule in the
shape doc: set `trial_ends_at` to release time plus 7 days and send one apology email. Exclude test shops.
On 2026-12-03 the owner confirmed zero real merchants.

```sql
select id, name, created_at, trial_ends_at from shops
where subscription_status = 'trialing' and trial_ends_at < now();
```
