# Verify Prompt — UC-8 Connect Direct Charges (#151)

Run in a fresh session. You did not write this code. Do not change source. Restore every mutation by ref.

**Read:** `docs/use-cases/UC-8-connect-direct-charges.md`, the shape doc, V1 to V3 plans.
**Wave base:** `9b37f0b`. Scope your diff to the wave's own commits.

## Gates

1. `pnpm check`. Expect 0 errors and the 2 warnings in `services/actions.ts` and `messages.ts`.
2. `BASE=9b37f0b pnpm blocklist`.
3. `pnpm test:anchored`.
4. Each AC-56 to AC-70 command from the registry. The exit code is the evidence. Expect one test selected.

The test suite needs `.env.test.local`. Confirm the test database host differs from `.env.local`'s before any write.

## Adversarial checks

1. Find every Stripe call that takes a payment or PaymentIntent id in `src/`. Each must address the account. Report any that do not.
2. Trace a paid direct deposit from the webhook to `booked`. Confirm no path needs `transfer_data`.
3. Confirm a null-account payment follows the pre-wave refund logic, including the reverse-transfer fallback.
4. Read `drizzle/0051_payment_stripe_account_id.sql` and the journal. Confirm the migration is additive and replays nothing.
5. Check that `charge.refunded` from a ShowUp refund cannot corrupt state, in either arrival order.
6. Check each merchant-facing money string for BR-7.

## Discrimination

Mutate and confirm that a criterion fails, then restore with `git checkout <ref> -- <path>`:

- Make `paymentStripeOptions` return `{}` always.
- Add `transfer_data` back to the PI params.
- Remove the `isPaymentIntentEvent` branch from the Connect route.
- Remove `refund_application_fee` from the direct refund branch.

## Human checks

TC1 to TC6 need staging with the #151 platform's test keys and the runbook's webhook events. If they cannot run, mark them BLOCKED and keep #151 OPEN.

Write the report to `docs/shaping/connect-direct-charges/verify.md`.

## Re-verify for V4 (AC-71)

The wave base stays `9b37f0b`. Run the gates and AC-56 to AC-71. Add one discrimination check: remove
`paymentsEnabled` from `src/app/api/bookings/create/route.ts` and confirm that AC-71 fails. Find every
`createAppointment` caller and confirm that each derives `paymentsEnabled`. Append the result to `verify.md`.

## Re-verify for V5 (AC-72, #163)

The wave base stays `9b37f0b`. Run the gates and AC-56 to AC-72. The DB-backed suites need a network that reaches Neon on TCP 5432. Discrimination: remove `name: shop.name` from `create-account/route.ts` and confirm that AC-72 fails. Append the result to `verify.md`.

