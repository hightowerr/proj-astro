# Bill ShowUp Pro with Stripe Billing, not a merchant of record

**Status:** accepted, 2026-12-03 (#167)

Polar, our merchant of record for ShowUp Pro, denied payment access on 2026-12-02 and rejected the appeal. Polar read the Connect deposit feature as facilitating payments for third parties. We moved the subscription to Stripe Billing on the same platform account that already runs Stripe Connect. Stripe had already approved that business model when it accepted ShowUp as a Connect platform.

## Considered Options

1. **Another merchant of record (Paddle, Lemon Squeezy).** They keep sales-tax handling off our books, but their acceptable-use policies resemble Polar's. A second refusal would cost another launch delay. Lemon Squeezy is also owned by Stripe now.
2. **Stripe Billing, hosted Checkout and portal (chosen).** The risk review is already passed. Checkout, 3-D Secure, card update, receipts and invoices are hosted by Stripe. ShowUp becomes the seller of record.
3. **Better Auth Stripe plugin.** Same provider, but it keeps a second subscription record beside `shops.subscription_status`, so state could disagree.

## Consequences

- ShowUp, not a provider, is responsible for sales tax. While the owner trades as an unregistered sole trader, Prices are tax-exclusive with no VAT line. Rolling self-employed turnover past £75,000 is the tripwire to register and enable Stripe Tax.
- Incorporating later means moving the Stripe account to the company.
- One Stripe account now holds two unrelated relationships per merchant: the Billing Customer (merchant pays ShowUp) and the Connected Account (customer pays merchant). `CONTEXT.md` names both.
- Receipts and invoices come from Stripe Billing, not from ShowUp messages.
