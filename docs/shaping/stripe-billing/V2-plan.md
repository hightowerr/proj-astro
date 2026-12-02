# V2 plan — failed payments and self-serve billing (#167)

**Implements:** UC-10 flows 1b, 4e, 4f, 4g. **Shape:** A. **Depends on:** V1. **Parallel with:** V3.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Decisions carried in

| # | Decision | Answer (owner, 2026-12-02) |
|---|----------|----------------------------|
| D4 | After retries fail | Stripe cancels the subscription after about two weeks of retries. The owner sets this in the Stripe dashboard |

## Files to create

| File | Content |
|------|---------|
| `src/lib/billing-emails.ts` | `sendBillingEmail` and its HTML, moved unchanged from `auth.ts`. Dedup keys change prefix from `polar-billing:` to `stripe-billing:` |
| `src/app/app/billing/portal-actions.ts` | `openBillingPortal()` server action: `requireAuth`, find the shop, create a Billing Portal session for `stripe_customer_id` with `return_url` = `/app/dashboard`, redirect |

## Files to modify

| File | Change |
|------|--------|
| `src/lib/stripe-subscription-events.ts` | Return the previous and new status in the outcome |
| `src/app/api/stripe/webhook/route.ts` | After commit, send the email for the transition: to `past_due` payment-failed; `past_due` to `active` payment-recovered; to `canceled` subscription-ended. Copy as the Polar handlers use now, with "Polar will retry" replaced by "we will retry" |
| `src/components/past-due-banner.tsx` | Call `openBillingPortal()` in place of `authClient.customer.portal()` |
| `src/app/app/settings/billing/page.tsx` | A "ShowUp Pro subscription" row with a "Manage subscription" button, shown when the shop has a `stripe_customer_id` |
| `src/lib/auth.ts` | Import `sendBillingEmail` from `billing-emails.ts`. The Polar handlers keep working until V4 |
| `tests/anchored/uc-10-subscription.test.ts` | AC-99 to AC-102 |
| `docs/context/anchored-criteria.md` | AC-99 to AC-102 rows |

## Owner inputs before the demo

- Test-mode Billing portal configured: card update on, cancel on.
- Smart Retries on, with "cancel the subscription" after the final retry, in test and live mode.
