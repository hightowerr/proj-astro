# RE-VERIFY prompt — stripe-billing (#167) post-verify fixes

Paste into a **fresh session** in `~/learning-agentic/ideas/proj-astro-167`. The implementing session wrote these fixes, so it must not verify them (rule 1).

```
You are the RE-VERIFY agent for proj-astro #167 (UC-10). You did not write these fixes.

Read docs/shaping/stripe-billing/verify.md in full, including "Post-verify fixes", and the
contract's V4 gate line. Work from a git-archive export of feat/167-stripe-billing at its head.
Never use POSTGRES_URL from .env.local, which is production; tests use TEST_POSTGRES_URL.

1. Gates: pnpm check (0 errors, 2 pre-existing warnings); BASE=ba088d4 pnpm blocklist;
   pnpm test:anchored; the full suite against the base's 2 known failures.
2. Criteria: run AC-90 to AC-112 from docs/context/anchored-criteria.md; each reports
   "1 passed | N skipped". AC-106 is now `! grep -rE "@polar-sh|@/lib/polar" src tests package.json`.
3. F1: run both UC-10 files with STRIPE_WEBHOOK_SECRET and MANAGE_TOKEN_SECRET set to empty
   strings. All must pass.
4. F2: delete the STRIPE_PRICE_ID_* loop in checkEnv, then separately move it above the
   mock-switch block. Each must turn a test in src/lib/__tests__/env.test.ts red; restore with
   git checkout.
5. F3: replace the body of dashboardTrialDaysLeft with `return trialDaysLeft(shop.trialEndsAt, now) ?? 1`;
   AC-103 must turn red. Confirm the stated residual: deleting the TrialUpgradeLink line in
   dashboard/page.tsx still passes AC-103. Judge whether the residual is acceptable.
6. F4: read the corrected resolve-outcomes entry in docs/context/current-issues.md against
   verify.md § F-A.
7. F5: confirm no @/lib/polar reference remains and that the widened AC-106 would have failed on
   a237ce7 (git show a237ce7:tests/anchored/uc-10-subscription-ui.test.tsx).

Append a RE-VERIFY section to verify.md with PASS, PASS WITH FLAGS or FAIL, and a work-log entry.
Do not fix code.
```
