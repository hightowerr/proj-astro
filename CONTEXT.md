# ShowUp

A B2B SaaS platform that protects service businesses from no-show revenue loss through automated scoring, tier-based deposit policies, and slot recovery. Two distinct customer lifecycles: the merchant (SaaS subscriber) and the end-customer (appointment booker).

## Merchant Lifecycle

**Merchant**:
The salon owner, barber, PT, or service provider who subscribes to ShowUp Pro. The paying user of the SaaS.
_Avoid_: User (ambiguous with end-customer), client, provider

**Trial**:
A 14-day period of full access beginning at shop creation, no credit card required. ShowUp-managed — no Polar involvement during the trial. Tracked via `trialEndsAt` on the shop (set at shop creation as `createdAt + 14 days`). Polar only enters the picture when the merchant clicks "Subscribe" on the paywall.
_Avoid_: Free tier, freemium, Polar trial (Polar has native trials but ShowUp doesn't use them)

**Soft Lock**:
The state a shop is in when it is Canceled or Trial Expired. `past_due` does not trigger soft lock. New bookings are blocked (booking page shows "temporarily unavailable"). Config changes blocked. Existing appointments complete their full lifecycle — reminders, confirmations, outcomes, deposits, refunds, and scoring all continue. Dashboard redirects to paywall via `requireShopAuth()`. All background jobs run uninterrupted for in-flight appointments.
_Avoid_: Hard lock, account freeze, deactivation

**Subscription Status**:
The merchant's billing state, stored on the `shops` table. One of: `trialing`, `active`, `past_due`, `canceled`. Mirrors Polar's state machine exactly. `trialing` is ShowUp-managed (no Polar involvement); the other three are Polar-driven via webhooks. Gated by `requireShopAuth()` on all dashboard routes.
_Avoid_: Plan status, account status, `expired` (not a Polar state — use `canceled`), `cancelled` (British spelling — Polar uses American)

**Past Due**:
A subscription state after a renewal payment fails. Stripe Billing owns the retry window: two weeks, then it cancels the subscription and the shop becomes Canceled. Full dashboard access with a banner; the booking page stays live. ShowUp runs no grace period of its own.
_Avoid_: Payment failed (that is the event, not the state), grace period (Stripe Billing owns it)

**Reactivation**:
When a soft-locked merchant subscribes (or resubscribes). Merchant goes through Polar checkout again — no special reactivation flow. Polar fires `onSubscriptionActive`, webhook sets `subscriptionStatus = 'active'`, booking page goes live immediately. All data preserved: customers, scores, history, policies, Stripe Connect, calendar connection. No re-onboarding required. Polar reuses the existing customer record (matched via `externalId` = Better Auth user ID).
_Avoid_: Resubscribe (the action), restore

**Canceled**:
A paid subscription that has ended, by the merchant cancelling or by failed renewal retries. Only a merchant who has paid at least once can be Canceled.
_Avoid_: Expired (that is Trial Expired), deactivated

**Trial Expired**:
A derived condition, not a Subscription Status: the shop is still `trialing` and its trial end has passed. Never stored. Puts the shop in Soft Lock exactly as Canceled does.
_Avoid_: Canceled (reserved for an ended paid subscription), lapsed

## End-Customer Lifecycle

**End-Customer**:
The person who books an appointment at a merchant's shop. Identified by phone number and email, scoped to a single shop in the current model. No login, no account — managed via one-time manage link tokens.
_Avoid_: Customer (ambiguous without qualifier when discussing both lifecycles), user, client

**Platform Identity**:
A platform-wide customer record keyed on phone number, independent of any shop. Silently created on first booking (day one). Not exposed to end-customers until cross-vertical scoring is activated. Shop-level `customers` rows link to it via `platformCustomerId` FK. Legal basis: legitimate interest (fraud prevention, service quality) for Phase 1; explicit consent for Phase 2 (score portability).
_Avoid_: Customer account, user account, profile

**Reliability Score**:
A 0-100 integer measuring an end-customer's attendance reliability. Currently shop-scoped (180-day rolling window). Long-term: aggregated cross-shop via platform identity. Drives tier assignment and deposit amounts.
_Avoid_: Trust score, reputation score, credit score

## Billing & Payments

**Stripe Billing**:
The engine for merchant subscriptions to ShowUp Pro, run on ShowUp's own Stripe account. Replaced Polar on 2026-12-02 after Polar refused ShowUp.
_Avoid_: Polar (removed), "Stripe" on its own

**Billing Customer**:
The merchant's customer record on ShowUp's own Stripe account. A subscription charges it. One per shop.
_Avoid_: Stripe customer, Stripe ID

**Subscription Receipt**:
The receipt or invoice for each ShowUp Pro payment, sent by Stripe Billing and listed in the Billing portal. Shows the trading name and contact address, and no VAT number while ShowUp is unregistered.
_Avoid_: Renewal receipt, renewal email (ShowUp sends neither)

**Money-Back Guarantee**:
A full refund of an annual subscription requested within 14 days of payment. Applies to annual only; monthly cancels at period end with no refund.
_Avoid_: Cooling-off period (a consumer-law term), trial

**Live Subscription**:
A subscription that is active, past due or not yet complete. A shop holds at most one; a second is refused, not created.
_Avoid_: Current subscription, open subscription

**Connected Account**:
The merchant's own Stripe account, which receives deposits through Stripe Connect. Unrelated to the Billing Customer.
_Avoid_: Stripe account, Express account

**Stripe Connect**:
Handles appointment deposit payments between end-customers and merchants, through each merchant's Connected Account. GBP, card payments + transfers. Stays active even when merchant is soft-locked — existing deposits settle normally, refunds still work. New payment intents blocked by soft lock (no new bookings).
_Avoid_: "Stripe" on its own (Stripe also runs Stripe Billing)

## Service Delivery

**Virtual Service**:
An event type with `isVirtual = true`. Delivered via Google Meet instead of at the merchant's physical location. Requires active Google Calendar OAuth — without it, the service is hidden from the booking page, the settings toggle is disabled, and slot recovery skips it. A Meet link is generated per appointment at booking time and stored on the appointment row. Existing virtual appointments are unaffected by Calendar disconnection (links are denormalized). Not a separate market — a value-add for existing physical-service merchants who also offer virtual consultations.
_Avoid_: Online appointment, video call (those describe the medium, not the service type), consultation (implies a business vertical, not a delivery mode)

## Scheduling

**Sooner Alert**:
A top-tier end-customer's registered preference to be notified if an earlier appointment slot for the same service opens before their existing booking date. When a cancellation creates a matching opening, the Sooner Alert holder receives a priority offer before the general slot recovery pool. Upon acceptance, the original future appointment is cancelled and the end-customer takes the earlier slot. Not a waitlist (the end-customer already has a booking). Not targeted at a specific person's appointment — any cancellation for the matching service qualifies.
_Avoid_: Backfill, priority rebooking, upgrade, waitlist, bump-up, earlier slot preference

**Sooner Swap**:
The system-initiated cancellation of a Sooner Alert holder's original appointment after they accept an earlier slot. Not a customer-initiated cancellation — does not impact Reliability Score, does not count as a late cancel or void. The vacated slot enters general slot recovery as a normal `slotOpening`, but the system guards against offering it back to the same end-customer. A Sooner Swap creates two Stripe operations: refund on the original deposit (if any) and a new charge for the earlier slot.
_Avoid_: Cancellation (implies customer-initiated), auto-cancel

## Messaging

**Onboarding Drip**:
A 7-email sequence sent during the 14-day trial, guiding merchants through setup. Hybrid trigger: time-driven schedule (day 1, 3, 5, 7, 10, 12, 14) with completion gates (skip if step already done). Piggybacked on the existing `resolve-outcomes` cron job. Email only, via Resend.
_Avoid_: Marketing emails, nurture sequence, campaign

**Merchant Transactional Message**:
Email-only messages ShowUp sends to merchants about their SaaS subscription state: welcome, trial warning (day 12), trial expired (day 14), payment failed, payment recovered, subscription ended. Sent via Resend. Not SMS. Receipts and invoices are not among them: Stripe Billing sends those.
_Avoid_: Notification (too vague), alert
