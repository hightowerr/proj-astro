# VERIFY — stripe-billing (#167, UC-10)

**Verdict: PASS WITH FLAGS.** All 23 criteria (AC-90 to AC-112) exit 0 and isolate, the three gates are
green, all eight discrimination mutations turn the named criterion red and restoring it green, the five
adversarial checks hold, and the branch shows no regression against the wave base. Six flags, all coverage
or evidence rather than shipped behaviour. Human checks TC1 to TC5 are BLOCKED: they need staging with
Stripe test mode, which the contract still lists as owed to the owner.

Run 2026-12-03, 16:05Z to 16:44Z, in a fresh session. The verifier wrote no fix.

## How this was run

Both trees are `git archive` exports in the session scratchpad, never the shared working tree, which sits on
`master` with another session's uncommitted files (skill `verify-from-archive-export`).

| | Commit | Export |
|---|---|---|
| Under test | `43e4a8a` (`feat/167-stripe-billing` head) | `<scratchpad>/exp` |
| Wave base | `ba088d4` | `<scratchpad>/base` |

Each export is a one-commit repo whose `.git/objects/info/alternates` points at the project's own object
store, so `git diff BASE...HEAD`, `git log` and `git checkout --` all work; `BASE=ba088d4 pnpm blocklist`
needs `git fetch origin`, so `origin` was added as the local project path. `git status` read empty before and
after every mutation (checked after each of the twelve). `node_modules` is a symlink to the project's.

**Environment.** `.env.test.local` was copied in, so `TEST_POSTGRES_URL` is the test database and
`src/test/setup-db-env.ts` redirects `POSTGRES_URL` to it. `.env.local` was **not** copied: it holds the
production `POSTGRES_URL`. Two variables that only `.env.local` carries were supplied as dummies in the
shell — `STRIPE_WEBHOOK_SECRET=whsec_verify_dummy` (the test mocks `webhooks.constructEvent`, so the value is
never verified) and `MANAGE_TOKEN_SECRET=verify_dummy_manage_secret`. Both are needed and neither is stubbed
by any test; see F1. No production value was read and nothing was written to production.

**Migration 0052.** Already applied to the test database, and verified there rather than re-applied:
`shops.stripe_customer_id`, `shops.stripe_subscription_id` and both partial unique indexes
(`shops_stripe_customer_id_unique`, `shops_stripe_subscription_id_unique`) are present and match
`drizzle/0052_shop_stripe_billing.sql` exactly. The journal's idx 50 carries the tag
`0052_shop_stripe_billing`, which matches the hand-renamed file, `0052_snapshot.json` exists, and
`pnpm db:generate` on the export reports "No schema changes, nothing to migrate" and writes nothing. **V1
deviation 1 is safe**: the rename did not desynchronise the journal or the snapshots.

## 1. Gates

| Gate | Result |
|---|---|
| `pnpm check` | **PASS.** 0 errors, exactly the 2 pre-existing `import/order` warnings (`settings/services/actions.ts:9`, `lib/messages.ts:14`); `tsc --noEmit` exit 0 |
| `BASE=ba088d4 pnpm blocklist` | **PASS.** 6 commits checked against `ba088d4` |
| `pnpm test:anchored` | **130 of 131 across 15 files.** The one failure is `uc-8-connect-payments` AC-71, which is order-flaky and pre-existing — see F6 |
| Full suite, branch | **831 of 833** (run 1) and **830 of 833** (run 2) across 94 files |
| Full suite, base `ba088d4` | **806 of 809** (run 1) and **805 of 809** (run 2) across 92 files |

**No regression.** Two tests fail deterministically in every run on both trees, which is the expected
pre-existing pair: `src/app/api/appointments/route.test.ts` "creates an appointment and returns 200" and
`src/lib/__tests__/email-template-rendering.test.ts` "preserves HTML structure after rendering". Everything
else that failed is intermittent on both trees. The branch adds 24 tests and, in both runs, **passes
`uc-8-connect-payments`, which the base fails in both of its runs**.

## 2. Criteria

Each command from `docs/context/anchored-criteria.md` was run on its own and its exit code read.
**23 of 23 exit 0, and each reports `1 passed | N skipped`**, so no criterion rests on a suite-wide pass.

AC-90 to AC-102, AC-105, AC-107 to AC-110 — `1 passed | 17 skipped`.
AC-103, AC-104, AC-111, AC-112 — `1 passed | 3 skipped`.
AC-106 — `! grep -rE "@polar-sh" src package.json` exits 0.

## 3. Discrimination

Eight mutations, ten criterion-mutation pairs. Every one turns the named criterion red and every restoration
turns it green. Each was applied by exact-string replacement with a single-match anchor assertion, then
reverted with `git checkout --`, with `git status` confirmed empty afterwards.

| # | Mutation | Criterion | Mutated | Restored |
|---|---|---|---|---|
| M1 | `syncShopSubscription` writes the event's status instead of the retrieved status (`eventStatus` threaded from the route's `event.data.object.status`) | AC-96 | 1 failed | 1 passed |
| M2 | BR-11 second-subscription guard removed from `syncShopSubscription` | AC-109 | 1 failed | 1 passed |
| M3 | `findLiveSubscription` check removed from `startSubscriptionCheckout` | AC-108 | 1 failed | 1 passed |
| M4 | active/past_due redirect removed from `subscribe/page.tsx` | AC-107 | 1 failed | 1 passed |
| M5 | `subscription_data.trial_period_days: 14` added to the Checkout create | AC-92 | 1 failed | 1 passed |
| M6 | `session_id` confirm dropped in `processing/page.tsx` | AC-111 | 1 failed | 1 passed |
| M7 | price hard-coded in `pricing-card.tsx` | AC-112 | 1 failed | 1 passed |
| M8 | `subscriptionTransitionEmail` always returns null | AC-99, AC-100, AC-101 | 1 failed each | 1 passed each |

M7 note: the brief asked for a hard-coded 49 against a Price of 4500. Hard-coding the Stripe-derived value
itself (4900 in the test's mock) discriminates against nothing, so the mutation hard-codes the monthly
amount to **45**, the pounds form of a 4500 Price, while the mock Price stays 4900. AC-112 then fails on the
amount the Merchant reads, which is what BR-13 is about.

## 4. Adversarial checks

| # | Check | Result |
|---|---|---|
| 1 | `confirmCheckoutSession` refuses a session whose `client_reference_id` is another shop | **PASS**, proved by a throwaway test: the Stripe subscription is never retrieved, the return value is the shop's own unchanged `trialing`, and the shop keeps a null `stripe_subscription_id` |
| 2 | A transaction rollback in the webhook sends no billing email | **PASS**, two ways. A transaction that calls `syncShopSubscription` and then throws leaves the status at `active` and calls `sendEmail` zero times. Structurally, the route assigns `subscriptionOutcome` inside the transaction but the `catch` returns 500 before `sendSubscriptionTransitionEmail` is reached, so the email call is unreachable on a rollback |
| 3 | Stripe errors are not cached by `getProPrices` | **PASS**, by reading the installed `next@16.1.6` `unstable_cache`: on a miss it runs `const result = await …run(innerCacheStore, cb, …)` and only then calls `cacheNewResult`, so a rejection from `fetchProPrices` propagates and nothing is written. `getProPrices`'s try/catch sits outside the cache, so the null it returns is its own, not a cached entry. This could not be exercised as a test — outside a Next render scope `unstable_cache` throws "incrementalCache missing" before the callback runs, which makes `getProPrices()` return null without calling Stripe at all |
| 4 | `checkEnv`'s Price guard sits after the mock-switch guards (#164 F5) | **PASS on the code.** The `STRIPE_PRICE_ID_*` loop is the last guard in `checkEnv`, after the `isProductionRuntime()` mock-switch block and after the `MANAGE_TOKEN_SECRET` guard, and it throws only under `isProductionRuntime()`. **The evidence is absent — see F2** |
| 5 | No Polar import or variable remains in `src`, `env.example` or `package.json` | **PASS.** No `@polar-sh` dependency, no `POLAR_*` variable in the zod schema, `checkEnv`, `env.example` or the lockfile, and no import of the deleted `src/lib/polar.ts`. What remains is the owner's D3 decision, kept deliberately and commented as such: `shops.polar_customer_id` with its unique index, and the `processed_polar_events` table. One stale reference survives in a test — F5 |

## 5. Open flags settled

### F-A — `resolve-outcomes` order-dependence: **REFUTED as stated.**

The file-order explanation blames the UC-10 DB test file. It is wrong. With a complete environment:

| Tree | Run 1 | Run 2 |
|---|---|---|
| Branch `43e4a8a` | `resolve-outcomes` **passes** | `resolve-outcomes` **fails** |
| Base `ba088d4` | `resolve-outcomes` **passes** | `resolve-outcomes` **fails** |

It fails about half the time **at the wave base, where the UC-10 test files do not exist**. The failure is
non-deterministic and pre-existing, not caused or exposed by this slice.

The `current-issues.md` entry is factually wrong on two counts: it says the test "passes in the wave-base
full suite" (it fails there, 1 of 2 runs) and "fails in every branch full suite that includes the UC-10 DB
file (4 of 4)" (it passes on the branch, 1 of 2 runs). The entry's underlying diagnosis still stands and is
the real defect: the job resolves every ended, unresolved appointment in the shared test database, so the
assertion's count depends on rows other files leave behind. The entry's fix options are the right ones. See
F4 for the correction owed.

An earlier run with `MANAGE_TOKEN_SECRET` unset also failed `resolve-outcomes`, among 37 failures. That is
F1, not F-A.

### F-B — AC-103 coverage: **NOT ENOUGH. Confirmed as a live gap.**

AC-103's criterion reads "Merchant sees an Upgrade link **on the dashboard** while the shop is in its
trial". The test renders `TrialUpgradeLink` directly and checks `trialDaysLeft`. Two mutations of
`src/app/app/dashboard/page.tsx` measured what that leaves uncovered:

- Delete `{daysLeft !== null ? <TrialUpgradeLink … /> : null}` outright, so the dashboard shows **no**
  Upgrade link to anyone — **AC-103 still passes.**
- Replace the gate with `trialDaysLeft(shop.trialEndsAt) ?? 1`, so **every** shop sees "Free trial: N days
  left · Upgrade to ShowUp Pro", paid merchants included — **AC-103 still passes.**

The component and `trialDaysLeft` are well covered; the wiring and the `subscriptionStatus === "trialing"`
gate are covered by nothing. The second mutation is not hypothetical: it is the shape of defect a paying
merchant would see on their own dashboard. V3 deviation 2 asked VERIFY to judge this; the judgement is that
one assertion on the dashboard's gate is owed, and that rendering the whole dashboard is not required to get
it — the gate is one expression and could be extracted and tested the way `trialDaysLeft` already is.

## 6. New flags

- **F1 — the UC-10 webhook criteria depend on an unstubbed `STRIPE_WEBHOOK_SECRET`.** On a checkout without
  it, `getStripeWebhookSecret()` throws, the webhook route answers 400, and **7 of the 23 criteria go red**
  (AC-93, AC-95, AC-96, AC-98, AC-99, AC-100, AC-101) with assertion failures that read like behaviour
  defects, not configuration. `pnpm test:anchored` then fails 8, and the full suite fails 37 once
  `MANAGE_TOKEN_SECRET` is also absent. No test stubs either key. This is the same defect class as #164 F7,
  one wave on: a criterion's colour depends on an untracked local file. Worth a shared `.env.test` default or
  a `vi.stubEnv` in the UC-10 file's `beforeEach`, beside the two Price ids it already stubs.
- **F2 — the `checkEnv` Price guard's position and predicate are pinned by nothing.** Deleting the
  `STRIPE_PRICE_ID_*` loop entirely, and separately moving it **above** the mock-switch guards, each leave
  `env.test.ts` 13 of 13, `instrumentation.test.ts` 4 of 4 and AC-105 green. Both fixtures only ever **set**
  the Prices, and AC-105 asserts that `checkEnv` **passes** with them set, so no test ever enters the guard's
  falsy branch. The code is right and V1 deviation 2's reasoning is right; the regression the #164 F5 note
  exists to prevent would return with every gate green. This is #164 F6 recurring on new code, which makes it
  a loop-level signal rather than a one-off.
- **F3 — AC-103's coverage gap**, as F-B above. Behaviour on the branch is correct; the criterion does not
  hold it.
- **F4 — the `current-issues.md` `resolve-outcomes` entry needs correcting**, as F-A above: it attributes a
  base-level flake to this slice, and twice states the opposite of what the runs show.
- **F5 (nit) — a stale Polar mock in a test.** `tests/anchored/uc-10-subscription-ui.test.tsx:44` still
  carries `vi.mock("@/lib/polar", …)` for a module V4 deleted. Harmless today, because nothing imports it, but
  AC-106's grep covers `@polar-sh` in `src` and `package.json` only, so a `@/lib/polar` reference anywhere is
  invisible to the criterion that is supposed to prove Polar is gone.
- **F6 (nit) — two pre-existing order-flaky tests, neither this slice's.**
  `uc-8-connect-payments` fails one test per run under `pnpm test:anchored` and in both base full-suite runs
  (AC-71 and AC-68 on different runs), and passes in both branch full-suite runs.
  `google-calendar-encryption` "fails decryption for tampered data" failed once in three branch full-suite
  runs; the file is byte-identical to the base and passes 3 of 3 alone on both trees.

## 7. Not covered by any criterion

Noted for the record, not held against the slice. **BR-7** ("a `past_due` shop keeps taking bookings") has no
AC. It holds: `isBookingBlocked` returns false for `active` and `past_due` and is byte-identical to the base,
which is consistent with UC-10 declaring the two status gates out of scope. **BR-14** and **BR-15** (the
14-day annual refund, and when a cancel or a plan switch takes effect) have no AC either and rest on TC2 and
TC5; AC-112 does assert the "14-day money-back guarantee" line the card shows.

## 8. Human checks

**TC1 to TC5: BLOCKED.** All five need staging running in Stripe test mode, with the Product, the two
Prices, the portal configuration and the webhook events created. The contract's "Owner inputs owed" line
and the IMPLEMENT work-log entry both still list that setup as owed, and no evidence of it exists in the
repository. A code verifier cannot run them. No production or live Stripe call was made in this session.

## 9. Hygiene

Twelve mutations across seven files, each reverted with `git checkout -- <path>`; `git status` empty after
every one. Three throwaway test files created in the export, run, and deleted; `git status` empty after each.
One `db:generate` run, which wrote nothing. No source file changed permanently, in either export or in the
project. Nothing was written to the production database and no live Stripe key was read.

## 10. Owed

- F1 and F2 are worth closing before the next wave touches these guards, and F2 is the second appearance of
  the same gap (#164 F6) — a loop signal, not only a project one.
- F3: one assertion on the dashboard's trial gate.
- F4: correct the `resolve-outcomes` entry in `current-issues.md`; its fix options stand.
- DRIFT AUDIT, then RETRO. **#167 stays OPEN until the owner runs TC1 to TC5 on staging**, which needs the
  Stripe test-mode setup first.

## Post-verify fixes (implementing session, 2026-12-03)

Written by the implementing session, not the verifier. Each fix needs an independent re-verify (rule 1).

| Flag | Fix | Discrimination shown |
|---|---|---|
| F1 | `uc-10-subscription.test.ts` `beforeEach` stubs `STRIPE_WEBHOOK_SECRET` | With `STRIPE_WEBHOOK_SECRET` and `MANAGE_TOKEN_SECRET` blank: 7 failed before, 22 of 22 pass after, across both UC-10 files |
| F2 | `env.test.ts` gains three tests: each Price unset on real production throws; both unset on Preview only warns; a missing Price cannot mask `STRIPE_MOCKED` | Guard deleted: the two "throws" tests fail. Guard moved above the mock switches: the masking test fails. Restored: 17 of 17 |
| F3 | The gate moves into `dashboardTrialDaysLeft(shop)`; the dashboard calls it; AC-103 asserts it for `trialing`, `active`, `past_due` and `canceled` | Gate replaced with `trialDaysLeft(...) ?? 1` (link shown to every shop): AC-103 fails. Restored: passes. **Residual**: deleting the `<TrialUpgradeLink>` line from `dashboard/page.tsx` still passes AC-103; only a rendered dashboard would catch it |
| F4 | The `resolve-outcomes` entry in `current-issues.md` is rewritten: pre-existing and flaky at the base, with the implementing session's wrong claims named | — |
| F5 | The stale `vi.mock("@/lib/polar")` is removed. **AC-106 widened** (SPEC EVOLUTION, owner re-approved V4 in session 2026-12-03): `! grep -rE "@polar-sh\|@/lib/polar" src tests package.json` | The widened command fails on the pre-fix test file (1 match) and passes now |

F6 needs no change in this wave.

## RE-VERIFY — post-verify fixes at `a6a6f69`

**Verdict: PASS.** All five fixes hold. The three gates are green, 23 of 23 criteria exit 0 and isolate,
each of the four discrimination mutations asked for turns its named test red and restoring it green, the F4
correction reads true against § F-A, and F5's widened AC-106 both passes now and fails on the pre-fix file.
The F3 residual is **acceptable** — reasoning below. Two nits, neither blocking. Nothing new is owed beyond
what § 10 already lists.

Run 2026-12-03, 17:52Z to 18:03Z, in a fresh session by a verifier who wrote none of these fixes and wrote
no fix here. Both trees are `git archive` exports in the session scratchpad with `alternates` to the
project's object store (skill `verify-from-archive-export`); the shared checkout stayed on `master`.
`.env.local` was never copied, so no production `POSTGRES_URL` was read; `TEST_POSTGRES_URL` came from
`.env.test.local`. Under test `a6a6f69`; wave base `ba088d4`. The contract's V4 gate line reads
`shape:approved` 2026-12-03, **re-approved the same day for the AC-106 SPEC EVOLUTION (#167 VERIFY F5)**, so
the widened criterion is covered by an approved gate.

### Gates

| Gate | Result |
|---|---|
| `pnpm check` | **PASS.** 0 errors, exactly the 2 pre-existing `import/order` warnings; `tsc --noEmit` exit 0. Re-run after every mutation was reverted: same |
| `BASE=ba088d4 pnpm blocklist` | **PASS.** 8 commits checked against `ba088d4` (6 at the previous VERIFY, plus the VERIFY and fix commits) |
| `pnpm test:anchored` | **131 of 131** across 15 files, both runs. Better than the previous VERIFY's 130 of 131: the order-flaky `uc-8-connect-payments` (F6) passed in both runs here |
| Full suite, branch `a6a6f69` | 834 of 837 across 94 files. The 2 known base failures, plus `resolve-outcomes` |
| Full suite, base `ba088d4` | 806 of 809 across 92 files. The 2 known base failures, plus `uc-8-connect-payments` AC-68 |

**No regression.** The two deterministic pre-existing failures appear on both trees and nowhere else:
`src/app/api/appointments/route.test.ts` "creates an appointment and returns 200" and
`src/lib/__tests__/email-template-rendering.test.ts` "preserves HTML structure after rendering". An earlier
branch run in this session failed **only** those two. Test count rises 837 against 809, so the slice now
adds 28 tests — 4 more than at `43e4a8a`, which is the F2 and F3 coverage.

### Criteria

Each command from `docs/context/anchored-criteria.md` was run alone and its exit code read. **23 of 23
exit 0.** AC-90 to AC-102, AC-105, AC-107 to AC-110 report `1 passed | 17 skipped`; AC-103, AC-104, AC-111,
AC-112 report `1 passed | 3 skipped`; AC-106's grep exits 0. No criterion rests on a suite-wide pass.
AC-106 in the criteria file now reads `! grep -rE "@polar-sh|@/lib/polar" src tests package.json`, matching
the SPEC EVOLUTION the contract re-approves.

### The five fixes

| Flag | Independent result |
|---|---|
| **F1** | **CLOSED.** Both UC-10 files with `STRIPE_WEBHOOK_SECRET=` and `MANAGE_TOKEN_SECRET=` set to empty strings: **22 of 22 pass**, 2 files, exit 0. The `beforeEach` in `uc-10-subscription.test.ts:101` stubs `STRIPE_WEBHOOK_SECRET` beside the two Price ids. `MANAGE_TOKEN_SECRET` is not stubbed and is not needed by either file |
| **F2** | **CLOSED, both halves.** Deleting the `STRIPE_PRICE_ID_*` loop from `checkEnv`: `env.test.ts` 2 failed of 17 — the two "throws on real production when %s is unset" tests. Restored, then the loop **moved above** the mock-switch block: 1 failed of 17 — "a missing Price cannot mask the mock-switch guard (#164 F5)". Restored: **17 of 17**, and `instrumentation.test.ts` 4 of 4. The guard's position *and* its predicate are now both pinned, which is exactly what F2 said nothing pinned |
| **F3** | **CLOSED as a criterion; residual confirmed and judged acceptable.** Replacing `dashboardTrialDaysLeft`'s body with `return trialDaysLeft(shop.trialEndsAt, now) ?? 1` turns **AC-103 red**; restored, green. The stated residual is real: deleting `{daysLeft !== null ? <TrialUpgradeLink daysLeft={daysLeft} /> : null}` from `dashboard/page.tsx` leaves AC-103 **passing** |
| **F4** | **CLOSED.** The rewritten `current-issues.md` entry reads true against § F-A on every count: pre-existing and flaky at the base, "fails 1 of 2 at the wave base `ba088d4`, where no UC-10 file exists, and passes 1 of 2 on the branch", the implementing session's two wrong claims named as wrong, the shared-database diagnosis kept, both fix options kept, and § F-A cited as evidence. This session's runs are consistent with it: `resolve-outcomes` failed in one branch run and passed in another, and passed in the base run |
| **F5** | **CLOSED.** `grep -rE "@polar-sh\|@/lib/polar" src tests package.json` finds nothing, and `src/lib/polar.ts` does not exist. Restoring `git show a237ce7:tests/anchored/uc-10-subscription-ui.test.tsx` into the tree makes the **widened** AC-106 exit 1 on `vi.mock("@/lib/polar", …)` at line 44, while the **old narrow** `! grep -rE "@polar-sh" src package.json` still exits 0 on the same file. The widening is therefore load-bearing, not cosmetic. What remains under `grep -i polar` is the owner's D3 decision and is commented as such: `shops.polar_customer_id` with its unique index, `processed_polar_events`, a `billing-emails.ts` comment, one `polarCustomerId: null` fixture field and a `describe("Polar removed")` block |

### Why the F3 residual is acceptable

Deleting the `<TrialUpgradeLink>` line alone does not ship: it leaves `TrialUpgradeLink` and `daysLeft`
unused, and `pnpm typecheck` — a required gate — fails with two `TS6133` errors on
`src/app/app/dashboard/page.tsx` lines 11 and 175. The naive deletion is caught, by a gate rather than by
AC-103. Escaping would need the import removed in the same edit, which is a deliberate removal of the
feature rather than the accidental shape a criterion exists to catch.

More to the point, the residual is not the defect F-B was about. F-B's second mutation — every shop, paid
merchants included, shown "Free trial: N days left · Upgrade to ShowUp Pro" — is now red, because AC-103
asserts `dashboardTrialDaysLeft` returns null for `active`, `past_due` and `canceled`. The gate that was
covered by nothing is covered. What is left uncovered is only whether the dashboard renders at all, and the
fix already notes that catching it needs a rendered dashboard. That is a known, bounded and gate-adjacent
gap, not a live risk to a paying merchant.

### Nits

- **N1 — the widened AC-106 still does not cover `env.example` or the lockfile.** Its paths are `src tests
  package.json`. § 4 check 5 of the VERIFY above checked both by hand and found them clean, so nothing is
  wrong today, but a `POLAR_*` line reappearing in `env.example` would stay invisible to the criterion. Not
  worth a further SPEC EVOLUTION this wave.
- **N2 — the corrected `current-issues.md` entry says the count depends "on rows other files leave behind
  and on file order".** § F-A proves the shared-database part and proves the failure is non-deterministic;
  file order is the plausible mechanism, not something either session demonstrated. The entry's own "as far
  as known" hedge covers it.
- **F6 is untouched, by design.** Both flakes still behave as F6 describes: `uc-8-connect-payments` failed
  AC-68 in the base full-suite run and passed in every branch run here.

### Hygiene

Six mutations across three files (`src/lib/env.ts` ×2, `src/components/dashboard/trial-upgrade-link.tsx`,
`src/app/app/dashboard/page.tsx` ×2, `tests/anchored/uc-10-subscription-ui.test.tsx`), each applied by
exact-string replacement with a single-match assertion and reverted with `git checkout -- <path>`.
`git status` and `git diff HEAD` both read empty after every one and at the end. No throwaway test file was
needed. No source file changed permanently, in the export or in the project. Nothing was written to the
production database and no live Stripe key was read.

### Owed, unchanged

- **TC1 to TC5 stay BLOCKED**, as § 8. They need staging in Stripe test mode with the Product, both Prices,
  the portal configuration and the webhook events created; the contract still lists that as owed to the
  owner. No staging evidence exists in the repository.
- DRIFT AUDIT, then RETRO. **#167 stays OPEN until the owner runs TC1 to TC5 on staging.**
- F2's root cause remains a **loop-level signal** (#164 F6 recurring on new code), even though the project
  instance is now closed: the guard-ordering comment convention is load-bearing and nothing structural stops
  the next wave repeating it. Worth carrying into RETRO.
