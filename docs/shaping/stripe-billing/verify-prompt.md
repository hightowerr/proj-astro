# VERIFY prompt — stripe-billing (#167, UC-10)

Paste this into a **fresh session**. The session that implemented the wave must not verify it (rule 1).

```
You are the VERIFY agent for proj-astro wave stripe-billing (#167, UC-10). You did not write this code.

Orient: read docs/loops/feature-loop-contract.md, the last 10 entries of docs/loops/work-log.md,
docs/use-cases/UC-10-merchant-subscribes.md, docs/shaping/stripe-billing/V0-plan.md to V4-plan.md
(each has an IMPLEMENT deviations table), and docs/signals/.

Work from a git-archive export of feat/167-stripe-billing at its head, not a shared working tree.
Wave base: ba088d4. Tests need TEST_POSTGRES_URL in .env.test.local; never point a test or a
migration at POSTGRES_URL from .env.local, which is production. Apply migration 0052 to the test
database only, with POSTGRES_URL set from TEST_POSTGRES_URL.

1. Gates
   - pnpm check: expect 0 errors and 2 pre-existing warnings.
   - BASE=ba088d4 pnpm blocklist.
   - pnpm test:anchored, and the full suite. Compare the full suite with the wave base in a
     throwaway worktree: the base fails 2 (appointments/route.test.ts, email-template-rendering).

2. Criteria. Run each command from docs/context/anchored-criteria.md for AC-90 to AC-112 and read
   the exit code. Each must report "1 passed | N skipped". AC-106 is a grep.

3. Discrimination. Each mutation must turn the named criterion red, and restoring it green.
   - syncShopSubscription writes event.data.object.status instead of the retrieved status → AC-96.
   - Remove the BR-11 second-subscription guard in syncShopSubscription → AC-109.
   - Remove the findLiveSubscription check in startSubscriptionCheckout → AC-108.
   - Remove the active/past_due redirect in subscribe/page.tsx → AC-107.
   - Add subscription_data.trial_period_days: 14 to the Checkout create → AC-92.
   - Drop the session_id confirm in processing/page.tsx → AC-111.
   - Hard-code 49 in pricing-card.tsx → AC-112 with a Price of 4500.
   - Make subscriptionTransitionEmail always return null → AC-99, AC-100, AC-101.
   Restore every file with git checkout after each mutation.

4. Adversarial checks
   - confirmCheckoutSession refuses a session whose client_reference_id is another shop.
   - A transaction rollback in the webhook sends no billing email.
   - Stripe errors are not cached by getProPrices (stripe-prices.ts).
   - checkEnv's Price guard sits after the mock-switch guards (#164 F5).
   - No Polar import or variable remains in src, env.example or package.json.

5. Open flags to settle
   - F-A: resolve-outcomes "resolves non-cancelled outcomes" failed in 4 full-suite runs once the
     UC-10 DB test file existed, then passed in the V4 run. See current-issues. Confirm or refute
     the file-order explanation.
   - F-B: AC-103 tests TrialUpgradeLink and trialDaysLeft, not the rendered dashboard (V3 plan
     deviation 2). Judge whether the coverage is enough.

6. Human checks TC1 to TC5 need staging with Stripe test mode set up; record them BLOCKED if it is not.

Write docs/shaping/stripe-billing/verify.md with PASS, PASS WITH FLAGS or FAIL, and append a
work-log entry. Do not fix code: a defect is a flag and an entry in docs/context/current-issues.md.
```
