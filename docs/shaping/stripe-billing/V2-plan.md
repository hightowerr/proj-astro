# V2 plan — failed payments and self-serve billing (#167)

**Implements:** UC-10 flows 1b, 4e, 4f, 4g. **Shape:** A. **Depends on:** V1. **Parallel with:** V3.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Decisions carried in

| # | Decision | Answer (owner, 2026-12-02) |
|---|----------|----------------------------|
| D4 | After retries fail | Stripe Billing owns a two-week window, then cancels. The owner sets this in the Stripe dashboard. The payment-failed email names the pause date (grill Q4) |

## Files to create

| File | Content |
|------|---------|
| `src/lib/billing-emails.ts` | `sendBillingEmail` and its HTML, moved unchanged from `auth.ts`. Dedup keys change prefix from `polar-billing:` to `stripe-billing:` |
| `src/app/app/billing/portal-actions.ts` | `openBillingPortal()` server action: `requireAuth`, find the shop, create a Billing Portal session for `stripe_customer_id` with `return_url` = `/app/dashboard`, redirect |

## Files to modify

| File | Change |
|------|--------|
| `src/lib/stripe-subscription-events.ts` | No change: V1 already returns the previous and new status that the emails need |
| `src/app/api/stripe/webhook/route.ts` | After commit, send the email for the transition: to `past_due` payment-failed; `past_due` to `active` payment-recovered; to `canceled` subscription-ended. Copy as the Polar handlers use now, with "Polar will retry automatically over the next few days" replaced by "We will retry over the next two weeks. Your booking page stays live until <date>." The date is the event time plus `BILLING_RETRY_WINDOW_DAYS` (14), a display-only constant in `billing-emails.ts` whose comment names the Stripe dashboard setting it mirrors |
| `src/components/past-due-banner.tsx` | Call `openBillingPortal()` in place of `authClient.customer.portal()` |
| `src/app/app/settings/billing/page.tsx` | A "ShowUp Pro subscription" row with a "Manage subscription" button, shown when the shop has a `stripe_customer_id` |
| `src/lib/auth.ts` | Import `sendBillingEmail` from `billing-emails.ts`. The Polar handlers keep working until V4 |
| `tests/anchored/uc-10-subscription.test.ts` | AC-99 to AC-102 |
| `docs/context/anchored-criteria.md` | AC-99 to AC-102 rows |

## Owner inputs before the demo

- Test-mode Billing portal configured per the shape doc's owner setup (grill Q9): cancel at period end with reasons, upgrade immediate, downgrade at renewal.
- Smart Retries on, with "cancel the subscription" after the final retry, in test and live mode.

## IMPLEMENT deviations (2026-12-03)

Structural only. No behaviour deviation.

| # | Plan said | Code does | Why |
|---|-----------|-----------|-----|
| 1 | `stripe-subscription-events.ts` returns previous and new status | Also returns `subscriptionId` | The dedup key names the subscription, so a repeated sync sends nothing (BR-8) |
| 2 | Email copy in the webhook route | `subscriptionTransitionEmail` and `sendSubscriptionTransitionEmail` in `billing-emails.ts`; the route calls one function after commit | One place owns the transition table |
| 3 | — | `src/components/billing/manage-subscription-button.tsx` | The settings row needs a client button for the server action |
| 4 | — | `auth.ts` drops four imports that only `sendBillingEmail` used | The function moved |

## IMPLEMENT gates (2026-12-03)

- AC-99 to AC-102 pass. `pnpm check` 0 errors, 2 pre-existing warnings.
