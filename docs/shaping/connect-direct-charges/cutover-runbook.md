# Cutover Runbook — Connect Direct Charges (#151)

The owner runs these steps in order. Nothing runs on production without owner approval.

## Events to subscribe on the Connect webhook endpoint

Add these events. Keep the current events.

- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `payment_intent.canceled`
- `charge.refunded`

## Steps

1. **Staging.** In Stripe test mode, add the events to the staging Connect endpoint. Deploy the branch to staging.
2. **Staging.** Run UC-8 TC1 to TC5.
3. **Production, read-only.** List shops with an account id:
   `SELECT id, slug, stripe_account_id, stripe_onboarding_status FROM shops WHERE stripe_account_id IS NOT NULL;`
4. **Owner.** Confirm that every listed shop is an owner test shop. Stop if a real merchant appears.
5. **Live mode.** Add the events to the live Connect endpoint.
6. **Production, write, after owner approval.** Reset only the confirmed shops:
   `UPDATE shops SET stripe_account_id = NULL, stripe_onboarding_status = 'not_started', updated_at = now() WHERE id IN (<confirmed ids>);`
   Old payments keep working, because they do not read the shop's account.
7. **Deploy.** Merge. The build applies migration `0051_payment_stripe_account_id`.
8. **Live.** Run UC-8 TC6.

## Rollback

Redeploy the previous release. The new column is nullable, and the old code ignores it. New accounts created after
cutover hold direct charges that the old code cannot reach, so refund those in the Stripe dashboard.
