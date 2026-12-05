# Feature brief — ShowUp Pro subscriptions on Stripe Billing (#167)

**Source:** Polar denied payment access on 2026-12-02 and rejected the appeal the same day. See
`docs/context/current-issues.md`, entry "Polar denied payment access".

**Rigor:** spec-anchored. Subscription state decides whether a shop can take bookings, and the Project
Profile lists payment state as a spec-anchored domain.

## Source

> Payment access denied. Your organization does not meet our acceptable use policy.
>
> ShowUp's deposit-collection features facilitate payments for third-party service providers, a category
> Polar does not currently support. Please appeal with additional details about these features and how
> payments are handled.

> APPEAL REJECTED — owner, 2026-12-02

## Problem

No merchant can pay for ShowUp Pro. The live Polar checkout shows "test mode" and refuses payment.
When a trial ends, `requireShopAuth` sends the merchant to the paywall, and `isBookingBlocked` closes
the booking page. The merchant has no way back in. Launch is blocked.

Polar also adds a second 14-day trial after the app trial. The webhooks ignore the Polar `trialing`
status, so an early subscriber stays blocked for 14 more days.

## Outcome

- A merchant pays for ShowUp Pro, monthly or annual, with a real card.
- The app records the subscription state that the provider reports, with one trial only.
- A merchant updates the card or cancels without help from the owner.
- No part of the app depends on Polar.

## Not in this feature

- Deposits. They stay on Stripe Connect direct charges (UC-8), unchanged.
- Price changes. The owner sets the price in Stripe. The app does not set it.
- Coupons and promotion codes, beyond what Stripe Checkout offers by default.
- Usage-based billing. The token-pricing risk is a separate planning question.

## References

- Spike: [spike.md](./spike.md)
- Shape: [stripe-billing-shape.md](./stripe-billing-shape.md)
- Use case: UC-10 (SHAPE step 5 writes it)
- Superseded test map: #47 (subscription lifecycle, written for Polar)
