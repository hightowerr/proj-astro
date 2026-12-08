# Spike — how the Polar subscription is wired, and what Stripe Billing replaces

Run 2026-12-02 against `master` at `c96de0e`, by reading the code. No code ran.

## Context

Polar refused ShowUp. The subscription must move to another provider. Stripe already serves the platform
for Connect deposits. We must learn where Polar touches the app before we choose a shape.

## Goal

Describe every Polar touch point, the subscription state machine it drives, and the Stripe mechanisms that
replace each one.

## Questions

| # | Question |
|---|----------|
| S-Q1 | Which files import or name Polar? |
| S-Q2 | How does a merchant start checkout, and where does the browser land after it? |
| S-Q3 | Which events change `shops.subscription_status`, and how? |
| S-Q4 | What reads the subscription state to gate the merchant and the booking page? |
| S-Q5 | How does the app stop duplicate and out-of-order events? |
| S-Q6 | Where does a past-due merchant update the card? |
| S-Q7 | Which env vars does Polar make hard-required at boot? |
| S-Q8 | Can the existing platform Stripe webhook receive subscription events? |
| S-Q9 | Can Stripe Checkout start billing at the end of the app trial? |

## Findings

| # | Finding |
|---|---------|
| S1 | Seven source files name Polar: `src/lib/polar.ts`, `auth.ts`, `auth-client.ts`, `env.ts`, `schema.ts`, `auth-emails.ts` (comment only) and `billing/subscribe/page.tsx`. Two more call Polar plugin methods through `authClient`: `billing/subscribe/checkout-button.tsx` and `components/past-due-banner.tsx`. Two migrations (`0041`, `0042`) and two env test files name it too. |
| S2 | `CheckoutButton` calls `authClient.checkout({ slug })` with `showup-pro-monthly` or `showup-pro-annual` (`pricing-card.tsx:78`). The Better Auth Polar plugin maps each slug to a product id (`auth.ts:276-288`). Success lands on `/app/billing/processing`, which polls `getSubscriptionStatus` until the webhook writes `active`. |
| S3 | Three webhook handlers write state (`auth.ts:292-476`). `onSubscriptionActive` sets `active` and stores `polarCustomerId`. `onSubscriptionUpdated` maps `active` and `past_due` only, and logs any other status as unmapped (`:361`). `onSubscriptionRevoked` sets `canceled`. `onSubscriptionCreated`, `Canceled` and `Uncanceled` only log. Each handler sends a billing email after commit. |
| S4 | State enum: `trialing`, `active`, `past_due`, `canceled` (`schema.ts:193`). A new shop starts `trialing` with `trial_ends_at` = now + 14 days (`queries/shops.ts:98`). Trial expiry is computed, never written. |
| S5 | Two gates read the state. `requireShopAuth` (`session.ts:70-95`) passes `active` and `past_due`, passes `trialing` before `trial_ends_at`, and redirects the rest to `/app/billing/subscribe`. `isBookingBlocked` (`subscription.ts:16`) blocks `canceled` and an expired trial. Neither gate names Polar. |
| S6 | Polar events dedup through `processed_polar_events` by event id. `last_webhook_event_at` on the shop drops an event older than the last applied one (`auth.ts:223`). Stripe events already dedup through `processed_stripe_events` (`api/stripe/webhook/route.ts:36`). |
| S7 | `PastDueBanner` calls `authClient.customer.portal()`, the Polar customer portal (`past-due-banner.tsx:25`). No other card-update path exists. |
| S8 | `checkEnv` throws without `POLAR_ACCESS_TOKEN` in every environment, and without `POLAR_WEBHOOK_SECRET` in production (`env.ts:312-318`). The Zod schema requires both product ids (`env.ts:31-34`). Polar removal must change both places and the env tests. |
| S9 | The platform webhook `/api/stripe/webhook` handles payment-intent events only. It logs any other type as unexpected (`route.ts:50`). Since the UC-8 cutover, deposits report on the Connect endpoint, so the platform endpoint is nearly idle. Subscription events on the platform account arrive here, verified with the existing `STRIPE_WEBHOOK_SECRET`. |
| S10 | The subscribe page heals state on load. It asks Polar for an active subscription when `polarCustomerId` is set (`page.tsx:65`). It also picks the copy: "trial has ended" for a shop with no customer id, "welcome back" otherwise. A trialing merchant sees "Your 14-day trial has ended", which is false. |
| S11 | Stripe SDK is `stripe@16.12.0`. It supports Checkout in subscription mode, the Billing customer portal, and `customer.subscription.*` and `invoice.*` events. No new dependency is needed. |
| S12 | Stripe Checkout accepts `subscription_data.trial_end`, which defers the first charge to a set time. Stripe requires that time to be at least 48 hours ahead. A merchant who subscribes in the last 48 hours of the app trial cannot defer, and pays at once. **Confirm against current Stripe docs at IMPLEMENT.** |
| S13 | Stripe reports eight subscription statuses: `incomplete`, `incomplete_expired`, `trialing`, `active`, `past_due`, `canceled`, `unpaid`, `paused`. The app has four. A mapping table is owed (Shape A part A3). |
| S14 | Production holds one Polar-linked shop, `kicksnare`, the owner's test shop, subscribed with a 100% discount. **Owner to confirm no other shop has a `polar_customer_id`.** If so, no subscriber migration is needed. |

## Acceptance

Complete. We can describe every Polar touch point, the state machine it drives, the two gates, and the
Stripe mechanism that replaces each touch point.
