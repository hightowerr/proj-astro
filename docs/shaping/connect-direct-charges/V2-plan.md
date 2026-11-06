# V2 Plan — Direct-Charge Deposit

**Use case:** [UC-8](../../use-cases/UC-8-connect-direct-charges.md). **Criteria:** AC-59 to AC-65.
**Shape parts:** A3, A4, A5, A6. **Depends on:** V1.

**Demo:** a customer pays a deposit on staging, and the appointment books from the Connect webhook.

## Files to modify

- `src/lib/schema.ts`
- `drizzle/0051_payment_stripe_account_id.sql` (new)
- `drizzle/meta/_journal.json`
- `drizzle/meta/0049_snapshot.json` (new)
- `src/lib/payment-stripe-options.ts` (new)
- `src/lib/queries/appointments.ts`
- `src/lib/queries/appointments-metadata.test.ts`
- `src/app/api/bookings/create/route.ts`
- `src/app/api/appointments/route.ts`
- `src/app/api/bookings/[bookingId]/route.ts`
- `src/components/booking/booking-form.tsx`
- `src/lib/payment-intent-events.ts` (new, moved from the platform route)
- `src/app/api/stripe/webhook/route.ts`
- `src/app/api/stripe/connect-webhook/route.ts`
- `tests/anchored/uc-8-connect-direct-charges.test.tsx`
- `tests/anchored/uc-8-connect-payments.test.ts` (new)
- `src/lib/__tests__/slot-recovery.test.ts`
- `docs/context/anchored-criteria.md`

## Structure

### Payment locator (A3)

`payments.stripe_account_id`: `text`, nullable. Null means the payment is on the platform.

```ts
export const paymentStripeOptions = (p: { stripeAccountId: string | null }) =>
  p.stripeAccountId ? { stripeAccount: p.stripeAccountId } : undefined;
```

Every payment call passes this. One helper keeps the routing in one place (`guard-by-construction`).

**As built:** the helper lives in `src/lib/payment-stripe-options.ts`, not `src/lib/stripe.ts`, because many suites
replace `@/lib/stripe` with a partial mock. It returns `{}` for a platform payment, so a call can spread it.

### Direct charge (A4)

In the `complete` branch of `createAppointment`: remove `transfer_data` and `on_behalf_of`. Keep
`application_fee_amount: 50` and the at-or-under-50p rule. Call `paymentIntents.create(params, { stripeAccount })`.
Write `stripeAccountId` on the payment. `buildConnectPaymentMetadata` takes the account id, not `transfer_data`,
so `isConnectPayment` still works. The return value gains `stripeAccountId`.

### Payment form (A5)

Three routes return `stripeAccountId` beside `clientSecret`. `getStripePromise(account)` caches one promise per
account, using `loadStripe(key, account ? { stripeAccount: account } : undefined)`.

### Webhook move (A6)

Move `handlePaymentIntent`, `recoverSlotAfterPaymentFailure` and the post-commit side effects from the platform
route to `payment-intent-events.ts`. Both routes call it, and share the `processedStripeEvents` dedup. The platform
route stays for old payments. The suspended guard takes the account from `event.account ?? transfer_data.destination`.

Read `node_modules/next/dist/docs/` before changing a route handler (AGENTS.md).

## Tests

| AC | Case |
|----|------|
| AC-59 | `paymentIntents.create` receives `{ stripeAccount }` and fee 50, with no `transfer_data` or `on_behalf_of`. |
| AC-60 | The payment row holds the account after creation. |
| AC-61 | The create route and resume route return `stripeAccountId`. Resume retrieves with the header. |
| AC-62 | The form calls `loadStripe` with the booking's account. |
| AC-63 | Signed `payment_intent.succeeded` at the Connect route: status `booked`, side effects run. |
| AC-64 | Signed `payment_intent.payment_failed` at the Connect route: failure state, slot recovery runs. |
| AC-65 | Success event with `event.account` on a suspended shop sets `transferHeld`. |
