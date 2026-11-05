# V3 Plan — Refund, Reconcile, Dispute and Cutover

**Use case:** [UC-8](../../use-cases/UC-8-connect-direct-charges.md). **Criteria:** AC-66 to AC-70.
**Shape parts:** A7, A8, A9, A11. **Depends on:** V2.

**Demo:** a paid staging deposit is cancelled and refunded, and the payment card shows the refund and returned fee.

## Files to modify

- `src/lib/stripe-refund.ts`
- `src/lib/__tests__/stripe-refund.test.ts`
- `src/lib/__tests__/inflight-payments-integration.test.ts`
- `src/lib/confirmation.ts`
- `src/app/api/manage/[token]/cancel/route.ts`
- `src/app/app/payments/reconcile/route.ts`
- `src/app/api/stripe/connect-webhook/route.ts`
- `src/app/api/stripe/connect-webhook/route.test.ts`
- `tests/anchored/uc-8-connect-payments.test.ts`
- `docs/context/anchored-criteria.md`
- `docs/shaping/connect-direct-charges/cutover-runbook.md` (new)

## Structure

### Routed calls (A7)

- Each `paymentIntents.retrieve`, `.cancel` and `refunds.create` for a payment passes `paymentStripeOptions(payment)`.
  The suspension sweep adds `stripeAccountId` to its pending list.
- `stripe-refund.ts`: when the payment has an account, set `refund_application_fee: true`, with no `reverse_transfer` and
  no fallback. When null, keep today's logic unchanged, including the fallback.
- `confirmation.ts`: same routing. Direct refunds set `refund_application_fee: true`. Null payments stay as today.
- Keep the error mapping. Idempotency keys do not change.

### External refund (A8)

Connect route handles `charge.refunded`. Find the payment by `payment_intent`. Skip when `refundedAmountCents` equals
`charge.amount_refunded` (BR-9). Otherwise set `refundedAmountCents` and `refundedAt`. Set `financialOutcome` to
`refunded` only for a full refund. Do not change `appointments.status` (D6).

**As built:** `stripeRefundId` stays null, because the event's charge does not carry the refund id. A later cancel in
ShowUp then reaches Stripe: a full external refund resolves through the existing already-refunded path, and a
remaining-amount mismatch surfaces as an error, not as a false success.

### Dispute link (A9)

The dispute email uses `STRIPE_DASHBOARD_URL` and drops the `createLoginLink` try/catch. Dispute mapping is unchanged.

### Cutover runbook (A11)

Owner-run, in order. Nothing runs on production without owner approval.

1. Staging: subscribe the Connect endpoint to `payment_intent.succeeded`, `payment_intent.payment_failed`,
   `payment_intent.canceled`, `charge.refunded`, plus the current events. Run TC1 to TC5.
2. Production: list shops with a non-null `stripe_account_id`, read-only. Confirm they are owner test shops.
3. Live mode: subscribe the same events.
4. Production: reset the confirmed shops (`stripe_account_id` null, status `not_started`). Old payments keep working,
   because they never read the shop's account.
5. Merge and deploy. Run TC6.

## Tests

| AC | Case |
|----|------|
| AC-66 | Payment with account: `refunds.create` gets the header and `refund_application_fee`, and no `reverse_transfer`. |
| AC-67 | Null payment with `transfer_data`: no header, `reverse_transfer` as today. |
| AC-68 | Cancel, reconcile and expiry each pass the header for a direct payment. |
| AC-69 | Signed `charge.refunded`: refund fields set, status unchanged. A repeat changes nothing. |
| AC-70 | `charge.dispute.created` at the Connect route: outcome disputed, email holds the dashboard address. |
