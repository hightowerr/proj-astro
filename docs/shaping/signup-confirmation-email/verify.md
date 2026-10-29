# VERIFY report — merchant welcome and activation (UC-5, #101)

**Verdict: PASS WITH FLAGS.** Fresh session, independent verifier. No source file was changed.
**Date:** 2026-10-25. **Base:** master at `8cf65057` (PR #135 merged as `77ad1c35`).

One flag: the production human checks (TC1, TC2) are BLOCKED. Every acceptance criterion,
every gate, and every adversarial check passes. #101 stays OPEN — see Verdict below.

## Acceptance criteria — exit code is the evidence

Each command selected exactly one test (`1 passed | 5 skipped (6)`). The DB-backed cases
(AC-35 to AC-38) ran against the real test database; AC-35 logged a real drip send to a
seeded user, so no case skipped silently.

| AC | Command | Exit | Selection |
|----|---------|:----:|-----------|
| AC-33 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-33"` | 0 | 1 passed \| 5 skipped |
| AC-34 | `… -t "AC-34"` | 0 | 1 passed \| 5 skipped |
| AC-35 | `… -t "AC-35"` | 0 | 1 passed \| 5 skipped |
| AC-36 | `… -t "AC-36"` | 0 | 1 passed \| 5 skipped |
| AC-37 | `… -t "AC-37"` | 0 | 1 passed \| 5 skipped |
| AC-38 | `… -t "AC-38"` | 0 | 1 passed \| 5 skipped |

The describe block carries no AC identifier, so each `-t` filter matches one test, not the
suite. No filter defect.

## Gates

| Gate | Result | Evidence |
|------|:------:|----------|
| `pnpm check` | PASS | 0 errors. Two pre-existing import-order warnings only (`services/actions.ts`, `messages.ts`), both documented as not from this slice. |
| `pnpm blocklist` | PASS | `blocklist: pass (2 commits checked against origin/master)`. `BASE` left unset. |
| `pnpm test:anchored` | PASS | 55 passed across 8 files, including `criteria-isolation.test.ts` (8 tests). No drop from the current count of 55. No regression. |

## Adversarial checks

1. **Welcome sent once, not twice (BR-1 + BR-7).** PASS. The sign-up email now carries the
   welcome: `sendVerificationEmail` (`auth-emails.ts:196`) sets subject
   "Welcome to ShowUp — your account is ready" and heading "Welcome to ShowUp", and it is
   wired to `sendOnSignUp` at `auth.ts:267`. The day-1 trial drip (`onboarding-drips.ts:48`)
   no longer welcomes — subject "Here's how to get started with ShowUp", body with no
   "Welcome to ShowUp" line. **Discrimination run:** reverting both source files to the
   pre-slice commit (`7764806e^`) and keeping the test fails AC-33 and AC-38 (exit 1 each);
   the current source passes them. Pre-slice, the day-1 drip subject was
   "Welcome to ShowUp -- here's how to get started" and the sign-up email was
   "Verify your ShowUp email", so both criteria walk the real change.
2. **Shop gate actually gates (BR-5).** PASS. The activation query
   (`onboarding-drips.ts:360`) reads shop existence directly — `leftJoin(shops …)` with
   `isNull(shops.id)` — not a proxy. A merchant with a shop is excluded from the activation
   track and receives the shop-keyed trial drip instead. AC-36 confirms no activation subject
   reaches a merchant who has a shop.
3. **Each nudge sent once (BR-6).** PASS. The send-once mechanism is a `messageDedup` row
   keyed `activation-drip:<step-key>:<userId>`, inserted with `onConflictDoNothing()` and
   skipped when the insert returns nothing (`onboarding-drips.ts:393`). AC-37 drives two drip
   runs and asserts one email.
4. **Verification demoted, not removed (BR-3).** PASS. The primary CTA is the dashboard; the
   verify URL is the `secondaryLink` and is still delivered in HTML and text
   (`auth-emails.ts:204`). Dashboard access is not gated on verification: no `emailVerified`
   check guards `/app` in middleware or routes — the only `emailVerified` references are a
   display badge in `profile/page.tsx`, and the sign-up form redirects to `/app`
   unconditionally. AC-34 asserts the dashboard href on the primary CTA and the verify URL as
   secondary.
5. **Floor fails closed.** PASS. `processOnboardingDrips` reads `getJobsHistoryFloor()` and,
   when it is absent, warns and returns zero counts before either the shop drips or the
   activation track run (`onboarding-drips.ts:236`). An absent floor sends nothing.
6. **Hallucinated dependencies.** PASS. The test mocks only `@/lib/email` (`vi.mock` at
   line 21) and imports the real `@/lib/db`, `@/lib/queries/shops`, `@/lib/schema`,
   `@/lib/onboarding-drips`, and `@/lib/auth-emails`. `processOnboardingDrips` is not mocked;
   the DB-backed criteria drive it against seeded rows in the real test database. No
   hallucinated dependency.

## Human checks — production

| # | Check | Result | Reason |
|---|-------|:------:|--------|
| TC1 | Register a new merchant on production; expect one welcome email, dashboard primary, verify secondary. | BLOCKED | A fresh-session code verify must not create a real production account or trigger a real Resend send. No authorised production sign-up was available this pass. |
| TC2 | Click the verify link in that email; expect the address to verify. | BLOCKED | Depends on TC1. |

TC1 and TC2 are recorded as BLOCKED, not inferred from the unit tests. The merged code and
the criteria prove the email content and structure; they do not prove delivery on production.

## Trajectory flags

None at the code level. The only open item is the BLOCKED production pair above.

## Verdict

**PASS WITH FLAGS.** The automated and adversarial verification is clean: six criteria at
exit 0 with correct isolation, three gates green, six adversarial checks confirmed, and the
welcome move discriminated against pre-slice source.

**#101 stays OPEN.** The prompt closes #101 only on a PASS, and the UC-5 value is a real
welcome email at sign-up on production, which TC1 covers and which is BLOCKED this pass. The
owner closes #101 after running TC1 and TC2 on production.
