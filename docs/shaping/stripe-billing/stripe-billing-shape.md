# Shaping — ShowUp Pro subscriptions on Stripe Billing (#167)

**Status:** SHAPE complete 2026-12-02. **Shape A selected (owner, "keep it lean").** D1 to D5 answered.
Slices V0 to V4 are in [stripe-billing-slices.md](./stripe-billing-slices.md). Use case: UC-10. Gates read `shape:pending`.
**Rigor:** spec-anchored. Subscription state gates bookings, which is payment state.

## Source

See [feature-brief.md](./feature-brief.md) § Source. Polar denied payment access and rejected the appeal
on 2026-12-02.

## Frame

### Problem

- No merchant can pay for ShowUp Pro, so every expired trial is a closed shop.
- Polar adds a second trial, and the app ignores its `trialing` status.
- A trialing merchant cannot find the subscribe page, and the page says the trial has ended.

### Outcome

- A merchant pays for ShowUp Pro with a real card, monthly or annual.
- The app records the provider's subscription state, with one trial only.
- A merchant updates the card or cancels alone.
- No part of the app depends on Polar.

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A merchant pays for ShowUp Pro, monthly or annual, with a real card | Core goal |
| R1 | The payment provider accepts a business that also runs Connect deposits | Must-have |
| R2 | **The shop's subscription state follows the provider's lifecycle** | Must-have |
| R2.1 | Each provider status maps to one app status, with no status left unmapped | Must-have |
| R2.2 | The payment-failed, payment-recovered and subscription-ended emails still send | Must-have |
| R2.3 | A duplicate or out-of-order provider event does not change the stored state | Must-have |
| R3 | A merchant updates the card or cancels without help from the owner | Must-have |
| R4 | A trialing merchant can subscribe before the trial ends | Must-have |
| R4.1 | 🟡 An early subscriber keeps the remaining trial days | Out (D2: keep it lean) |
| R5 | Preview and staging run against provider test mode, never live money | Must-have |
| R6 | The app boots and runs with no Polar credential set | Must-have |
| R7 | 🟡 Tax on the subscription matches the owner's VAT position | Must-have (D1: no VAT line) |

## CURRENT: Polar plugin inside Better Auth

| Part | Mechanism |
|------|-----------|
| CUR1 | `authClient.checkout({ slug })` opens Polar hosted checkout; success lands on `/app/billing/processing` (spike S2) |
| CUR2 | Polar webhooks on the Better Auth route write `subscription_status` and `polar_customer_id` (S3) |
| CUR3 | `processed_polar_events` and `last_webhook_event_at` stop duplicate and stale events (S6) |
| CUR4 | `authClient.customer.portal()` opens the Polar portal from the past-due banner (S7) |
| CUR5 | The subscribe page heals state from the Polar API on load (S10) |
| CUR6 | `checkEnv` hard-requires `POLAR_ACCESS_TOKEN` (S8) |

## A: Stripe Checkout and Billing portal on the platform webhook

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **A1** | **Checkout** | |
| A1.1 | Server action creates a Checkout Session in `subscription` mode for the monthly or annual Stripe Price, with `client_reference_id` = shop id | |
| A1.2 | 🟡 Charge at checkout. Pass no `trial_end`, so Stripe creates no trial (D2). Prices are tax-exclusive with no tax rate (D1) | |
| A1.3 | Reuse one Stripe Customer per shop; store `stripe_customer_id` and `stripe_subscription_id` on `shops` | |
| A1.4 | Success URL stays `/app/billing/processing`, which polls the stored status as now | |
| A1.6 | 🟡 `getProPrices()`: read amount and currency of both Stripe Prices, cached for one hour. The subscribe card and the landing pricing section render from it; no price is hard-coded. On a Stripe error the landing page hides the amount and logs to the console; no Sentry capture yet (grill Q8; DRIFT P9) | |
| A1.7 | 🟡 Pricing card states "Save £120 a year" on annual and "14-day money-back guarantee" under the annual price (grill Q9, BR-14) | |
| A1.5 | 🟡 One live subscription per shop: the subscribe page sends an active or past-due shop to the dashboard; the checkout action opens the portal when the Billing Customer already holds a live subscription; the webhook ignores a second subscription while the stored one is live (grill Q3) | |
| **A2** | **Webhook intake on `/api/stripe/webhook`** | |
| A2.1 | 🟡 Route `customer.subscription.created`, `.updated` and `.deleted` to a new subscription handler beside the payment-intent handler. The status change in `.updated` carries failure and recovery, so no `invoice.*` event is needed | |
| A2.2 | Dedup by event id through the existing `processed_stripe_events` table | |
| A2.3 | 🟡 `syncShopSubscription(shop)`: read the subscription's current state from Stripe and write the mapped status. Called by the webhook, by the processing page on return from Checkout, and by the subscribe-page heal. Event order stops mattering; `last_webhook_event_at` is kept for logging only (grill Q5) | |
| A2.4 | 🟡 Processing page: on return with the Checkout session id, call A2.3 at once, then show "You're live" with the next charge date. Polling stays as the fallback | |
| **A3** | **Status mapping** | |
| A3.1 | `active` and `trialing` → `active`; `past_due` → `past_due`; `canceled`, `unpaid`, `incomplete_expired`, `paused` → `canceled`; `incomplete` → no change | |
| A3.2 | Billing emails fire on the same transitions as now, after commit, with `stripe-billing:` dedup keys | |
| **A4** | **Self-serve billing** | |
| A4.1 | Server action creates a Billing Portal session for the shop's Stripe Customer; the past-due banner and a new billing link call it | |
| A4.2 | "Upgrade" entry point on the dashboard while trialing, plus trial-aware subscribe-page copy (D5) | |
| **A5** | **Polar removal** | |
| A5.1 | Remove the Polar plugin, client plugin, `polar.ts`, the four Polar env vars and their `checkEnv` guards; add the two Stripe Price ids | |
| A5.2 | Migration adds the two Stripe columns; `polar_customer_id` and `processed_polar_events` stay, unused, until a later cleanup (D3) | |
| A5.3 | Subscribe-page heal reads the Stripe subscription in place of Polar | |

## B: Better Auth Stripe plugin (`@better-auth/stripe`)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | Swap the Polar plugin for the Better Auth Stripe plugin; it supplies checkout, portal and its own webhook route | |
| B2 | The plugin keeps subscriptions in its own `subscription` table, keyed by a reference id | |
| B3 | Sync the plugin's table into `shops.subscription_status` through plugin hooks | ⚠️ |
| B4 | Confirm the plugin supports `better-auth@1.4.18` and a per-subscription `trial_end` | ⚠️ |
| B5 | Polar removal as A5 | |

## C: Embedded subscription form (Payment Element)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | Create the subscription server-side with `payment_behavior: default_incomplete` and confirm it with the Payment Element on the pricing card | |
| C2 | Handle 3-D Secure and failed confirmation states in our own UI | |
| C3 | Webhook intake and status mapping as A2 and A3 | |
| C4 | Card update through our own form; cancel through our own button | |
| C5 | Polar removal as A5 | |

## D: Stripe Payment Links

| Part | Mechanism | Flag |
|------|-----------|:----:|
| D1 | Two Payment Links made in the Stripe dashboard; the pricing card links to them with `?client_reference_id=<shop id>` | |
| D2 | Webhook intake and status mapping as A2 and A3 | |
| D3 | Card update and cancel through the Billing portal as A4.1 | |
| D4 | Per-merchant trial end on a Payment Link | ⚠️ |
| D5 | Polar removal as A5 | |

## Fit Check

| Req | Requirement | Status | A | B | C | D |
|-----|-------------|--------|---|---|---|---|
| R0 | A merchant pays for ShowUp Pro, monthly or annual, with a real card | Core goal | ✅ | ✅ | ✅ | ✅ |
| R1 | The payment provider accepts a business that also runs Connect deposits | Must-have | ✅ | ✅ | ✅ | ✅ |
| R2 | The shop's subscription state follows the provider's lifecycle | Must-have | ✅ | ❌ | ✅ | ✅ |
| R2.1 | Each provider status maps to one app status, with no status left unmapped | Must-have | ✅ | ❌ | ✅ | ✅ |
| R2.2 | The payment-failed, payment-recovered and subscription-ended emails still send | Must-have | ✅ | ❌ | ✅ | ✅ |
| R2.3 | A duplicate or out-of-order provider event does not change the stored state | Must-have | ✅ | ❌ | ✅ | ✅ |
| R3 | A merchant updates the card or cancels without help from the owner | Must-have | ✅ | ✅ | ✅ | ✅ |
| R4 | A trialing merchant can subscribe before the trial ends | Must-have | ✅ | ✅ | ✅ | ✅ |
| R4.1 | An early subscriber keeps the remaining trial days | Out | — | — | — | — |
| R5 | Preview and staging run against provider test mode, never live money | Must-have | ✅ | ✅ | ✅ | ✅ |
| R6 | The app boots and runs with no Polar credential set | Must-have | ✅ | ✅ | ✅ | ✅ |
| R7 | Tax on the subscription matches the owner's VAT position | Must-have | ✅ | ✅ | ✅ | ✅ |

**Notes:**

- R1 passes for all four on evidence, not assumption: Stripe already approved ShowUp as a Connect platform, and TC6 ran live on 2026-11-20.
- B fails R2 and its sub-rows: the plugin owns a second subscription record, and the sync into `shops` is flagged unknown (B3).
- B fails R4.1: per-subscription `trial_end` support is unconfirmed (B4).
- D fails R4.1: a Payment Link has one fixed trial for every buyer (D4).
- C passes every row but builds a payment form, a 3-D Secure path, a card form and a cancel flow that Stripe hosts in A.
- R4.1 is Out under D2, so no shape needs `trial_end` and spike S12 no longer applies.

## Recommendation

**Shape A.** It passes every row with the least new surface. Stripe hosts the payment form, 3-D Secure
and the card-update page. The code change sits in one webhook route, two server actions and the removal
of Polar. C passes too, but builds four screens that A gets from Stripe. B and D each fail a row.

## Detail A: affordances

### UI affordances

| ID | Place | Affordance | Wires out |
|----|-------|------------|-----------|
| U1 | Subscribe page | Plan toggle, monthly or annual (exists) | U2 |
| U2 | Subscribe page | Subscribe button | N1 |
| U3 | Subscribe page | Copy variant: trialing, trial ended, or welcome back | — |
| U4 | Stripe Checkout (hosted) | Card form and pay button | Stripe → N3 |
| U5 | Processing page | Polls the stored status, then opens the dashboard (exists) | N8 |
| U6 | App layout | Past-due banner, "Update card" | N5 |
| U7 | Settings → Billing | "Manage subscription" for an active or past-due shop | N5 |
| U8 | Stripe Billing portal (hosted) | Card update and cancel | Stripe → N3 |
| U9 | Dashboard | "Upgrade" link while the shop is trialing | Subscribe page |

### Non-UI affordances

| ID | Affordance | Wires out |
|----|------------|-----------|
| N1 | `startSubscriptionCheckout(plan)` server action: get or create the Stripe Customer, create a Checkout Session in `subscription` mode, redirect | N2, U4 |
| N2 | `shops.stripe_customer_id` and `shops.stripe_subscription_id` (new columns) | — |
| N3 | `/api/stripe/webhook`: verify signature, dedup in `processed_stripe_events`, dispatch by event type (exists, extended) | N4 |
| N4 | `syncShopSubscription(shop)`: read the current subscription from Stripe, map the status, write the shop. Called from N3, U5 and N9 | N6, N8, N7 |
| N5 | `openBillingPortal()` server action: create a Billing Portal session for the shop's customer, redirect | U8 |
| N6 | `mapStripeSubscriptionStatus(status)`: pure mapping per R2.1 | — |
| N7 | `sendBillingEmail` after commit (exists in `auth.ts`, moves to its own module) | — |
| N8 | `shops.subscription_status` (exists), read by `requireShopAuth`, `isBookingBlocked` and the processing page | — |
| N9 | Subscribe-page heal: calls N4 | N4 |
| N10 | Env: `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_ANNUAL`; Polar variables and guards removed | — |

### Wiring

```mermaid
flowchart TB
    subgraph subscribe["PLACE: Subscribe page"]
        U1["U1: plan toggle"]
        U2["U2: subscribe button"]
        U3["U3: copy variant"]
        N9["N9: heal from Stripe"]
    end
    subgraph stripeHosted["PLACE: Stripe (hosted)"]
        U4["U4: Checkout"]
        U8["U8: Billing portal"]
    end
    subgraph app["PLACE: App shell"]
        U5["U5: processing page"]
        U6["U6: past-due banner"]
        U7["U7: manage subscription"]
        U9["U9: upgrade link"]
    end
    subgraph server["Server"]
        N1["N1: startSubscriptionCheckout"]
        N3["N3: platform webhook"]
        N4["N4: syncShopSubscription"]
        N5["N5: openBillingPortal"]
        N6["N6: mapStripeSubscriptionStatus"]
        N7["N7: sendBillingEmail"]
    end
    N2[("N2: stripe ids on shops")]
    N8[("N8: subscription_status")]

    U1 --> U2
    U2 --> N1
    N1 --> N2
    N1 --> U4
    U4 -->|subscription event| N3
    U8 -->|subscription event| N3
    N3 --> N4
    N4 --> N6
    N4 --> N8
    N4 --> N7
    U6 --> N5
    U7 --> N5
    N5 --> U8
    U9 --> subscribe
    N9 --> N4
    U5 -->|return from Checkout| N4
    N8 -.-> U5
    N2 -.-> N4

    classDef ui fill:#ffb6c1,stroke:#d87093,color:#000
    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    class U1,U2,U3,U4,U5,U6,U7,U8,U9 ui
    class N1,N2,N3,N4,N5,N6,N7,N8,N9 nonui
```

**Legend:** pink = UI affordances; grey = code affordances; solid = wires out; dashed = reads.

## Decisions — answered 2026-12-02 (owner)

| # | Decision | Answer |
|---|----------|--------|
| D1 | Is ShowUp VAT-registered? | No. Sole trader, not incorporated. Charge £40 with no VAT line; tax-exclusive Prices |
| D2 | Does an early subscriber keep the remaining trial days? | No. Keep it lean: charge at checkout. R4.1 is Out |
| D3 | Drop `polar_customer_id` and `processed_polar_events` in this wave, or later? | Later. Remove the Polar code now; drop the columns after the first live renewal |
| D4 | What happens after Stripe's retries fail? | Stripe Billing owns a two-week window, then cancels. The payment-failed email names the pause date (grill Q4) |
| D5 | Does the "Upgrade" entry point for trialing merchants ship in this wave? | Yes |

### Cutover rule — stranded trials (grill Q7, owner 2026-12-03)

No merchant could pay before this wave ships. At the V1 release, any real shop that is `trialing` with
`trial_ends_at` in the past gets a new trial end of release time plus 7 days and one apology email.
Test shops, including `kicksnare`, are excluded. **Owner confirmed zero real merchants on 2026-12-03**, so
the rule carries no work now. Re-check it with the query in the V1 plan if a merchant signs up first.

### Decision reasoning — mental models, 2026-12-02

One model per decision, read from the Mental Models library. Each verdict is a recommendation. The owner decides.

| # | Model | Reasoning | Verdict |
|---|-------|-----------|---------|
| D1 | Tripwire | Registration attaches to the legal entity that sells ShowUp, not to ShowUp. If that entity is already VAT-registered, VAT applies from the first charge. The 50p Connect fees count toward turnover too. Set a tripwire on rolling 12-month turnover, not a vague "later". | Default holds **only if** the selling entity is unregistered. Tripwire: rolling turnover passes £75,000, then register and enable Stripe Tax. Set Prices as tax-exclusive now, so VAT adds on top later without a re-price. |
| D2 | Sensitivity to fairness | The trial is a promise. Charging an early subscriber at once punishes the behaviour the business wants. Procedural fairness matters more than the two lost days, so the merchant must see the rule before paying. | Keep the days. **Owner overrode: keep it lean, charge at checkout.** The fairness cost stays visible: the Upgrade copy must say the charge is immediate. |
| D3 | Strangler pattern, with Seneca's asymmetry | The pattern retires legacy once the new path carries the traffic. Polar carries no live traffic, so the code goes now: it hard-requires `POLAR_ACCESS_TOKEN` at boot. Dropping the columns is irreversible and saves nothing. | Remove the code in this wave. Keep the columns. Tripwire: drop them after the first live Stripe renewal succeeds. |
| D4 | Seneca's asymmetry | Cancel too early and a merchant with an expired card loses new bookings. Never cancel and the shop runs free while Twilio costs accrue. Existing appointments survive a cancel, and resubscribe takes one checkout. | Cancel after retries fail. Set the retry window to about two weeks as the margin of safety. Keep `past_due` fully working with the banner and emails during it. |
| D5 | Activation energy | Today the only way to the subscribe page is a lockout, when bookings have already stopped. That is maximum friction at the worst moment. R4 has no entry point without this link. | Ship it in this wave. Scope is one dashboard link and one copy branch. |

**D1 answered 2026-12-02 (owner):** ShowUp is an MVP and is not registered at Companies House. The owner
sells it as an individual. Charge £40 with no VAT line, and set Prices as tax-exclusive. A sole trader's
VAT threshold counts all self-employed turnover of that person, so the £75,000 tripwire counts the owner's
other self-employed income too. Incorporating later moves the Stripe account to the company; record that
as a tripwire, not as work for this wave.

**New prerequisite found while reasoning D3:** `drizzle/meta` holds snapshots up to `0049` only, and the
journal runs to `0051`. Current-issues records that `drizzle-kit generate` re-emits migration `0048`.
Part A5.2 adds columns, so the snapshot repair must land first, or as slice zero of this wave.

## Owner setup owed before IMPLEMENT

- Create the ShowUp Pro product with a **£49 monthly** and a **£468 annual** Price, tax-exclusive, in test and live mode (grill Q8).
- 🟡 Configure the Billing portal in both modes (grill Q9): card update and invoice history on; cancel at period end with the reason prompt and no retention offer; monthly to annual immediate and prorated; annual to monthly at renewal.
- Add `customer.subscription.created`, `.updated` and `.deleted` to the platform webhook endpoint in both modes.
- Set Smart Retries to 2 weeks and the end-of-retries action to "cancel the subscription", in test and live mode (D4).
- Confirm that only `kicksnare` has a `polar_customer_id` (spike S14).
- 🟡 Turn on Stripe's successful-payment receipts and invoice emails in both modes. Set the public business name, logo and contact address; no VAT number (grill Q6).

## Next

1. ~~Owner confirms Shape A and answers D1 to D5.~~ Done 2026-12-02.
2. ~~Breadboard Detail A.~~ Done.
3. ~~Slice, then write UC-10 and the slice plans.~~ Done: [slices](./stripe-billing-slices.md), `docs/use-cases/UC-10-merchant-subscribes.md`.
4. Owner writes `shape:approved` in the loop contract for each slice.

## Non-goals

- Deposits: UC-8 is unchanged.
- Coupons beyond Stripe Checkout defaults: no merchant has asked for one.
- Usage-based pricing: a separate planning question.
