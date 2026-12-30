# Feature brief — a paid booking no longer depends on one webhook (#241)

**Issue:** hightowerr/proj-astro#241 (bug). **Date:** 2026-12-29.

## Source

> Booking page says 'deposit paid' before ShowUp has recorded the payment. — #241, found 2026-12-23 on
> staging when the Connect webhook secret had drifted: the page said "£10.00 deposit paid"; ShowUp recorded
> `requires_payment_method`.

> B + C, with a bounded wait, one pull module and `processing` never shown as paid. Daily cron + on
> dashboard. — Owner, 2026-12-29, after a mental-models run (Redundancy, Inversion, Resilience Engineering).

## Goal

Every payment Stripe takes becomes one booked appointment with one confirmation, whether or not the webhook
arrives, and the customer is told only what ShowUp has recorded.

## Actors

- **Customer**: pays a deposit on the booking page.
- **Merchant**: reads the dashboard; can press Reconcile Payments.
- **Stripe**: holds the payment; sends webhooks; answers PaymentIntent lookups.
- **System**: ShowUp.

## Flows (feature level)

1. Customer pays. The page asks ShowUp to check the payment with Stripe. ShowUp books and confirms. The page says "confirmed, deposit paid".
2. The webhook arrives later. ShowUp does nothing more.
3. The webhook never arrives and the customer closed the tab. The next sweep, on the merchant's dashboard or the daily job, books and confirms.
4. Stripe reports the payment still processing. The page says "payment processing", not "paid".
5. ShowUp cannot confirm within the wait. The page says the payment was received and a text will follow.

## Non-goals

- **A 15-minute sweep.** Vercel Hobby runs cron once a day (owner, 2026-12-29).
- **Alerting on the repair count.** The sweep logs it; wiring it to email or Sentry is a later issue.
- **Changing the payment form or Stripe Elements.**

## Evidence

- `spike.md`.
- Mental-models analysis: `Mental Models/WorkSpace/26-12-29_13-41-12_showup_deposit_paid_before_recorded_webhook_lost/analysis_report.md`.
