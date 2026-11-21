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
   Known entry: the shop with `acct_1UYmnyAyGywWwbwD`. It is a test shop created on the stale `proj-astro-preview-test` deployment on 2026-11-06, and it holds a sandbox account id. Include it in the reset.
5. **DONE 2026-11-19 (owner):** live endpoints moved to `https://www.showup.dev/...` (the apex 308-redirects, and Stripe does not follow redirects); Connect endpoint has 12 events; both signing secrets match Vercel Production. **Live mode.** Add the events to the live Connect endpoint.
6. **DONE 2026-11-18 (owner):** `trimz`, `tester`, `hihioo` reset. All three held Astro sandbox accounts. **Production, write, after owner approval.** Reset only the confirmed shops:
   `UPDATE shops SET stripe_account_id = NULL, stripe_onboarding_status = 'not_started', updated_at = now() WHERE id IN (<confirmed ids>);`
   Old payments keep working, because they do not read the shop's account.
7. **Deploy.** Merge. Migration `0051_payment_stripe_account_id` already reached production on 2026-11-06 (see the work log), so the build finds nothing new to apply. The column is nullable, and the current production code ignores it.
8. **DONE 2026-11-20/21 (owner):** TC6 PASS on `kicksnare`. **Live.** Run UC-8 TC6.

## Deploying staging by CLI

Run `vercel deploy` from a checkout with a real `.git` directory on branch `staging`. A `git worktree` has a `.git` file, and the CLI then loses the branch. The build then uses general Preview variables, including the production `POSTGRES_URL`. Before moving the alias, confirm that `/book/hihioo` returns 404 on the new deployment, because that shop exists only in production.

## Rollback

Redeploy the previous release. The new column is nullable, and the old code ignores it. New accounts created after
cutover hold direct charges that the old code cannot reach, so refund those in the Stripe dashboard.
