# Drift — stripe-billing waves 1 to 4 (UC-10, #167)

**Date**: 2026-12-03. **Feature**: stripe-billing. **Waves**: 1 to 4 (V0 to V4). **Phase**: DRIFT AUDIT.
**Scope**: the V0 to V4 plans, the shape doc and UC-10, which are the artifacts the loop contract lists.
**Code audited**: `e1de0c7` on `feat/167-stripe-billing`. **Wave base**: `ba088d4`.

This phase changed no code. It edited the shape doc, current-issues and this file only. Each plan already
carries its own deviation table, so the plan edits named below are those tables, written at IMPLEMENT.

## PLAN layer

| # | What diverged | Classification | Action | Why |
|---|---------------|----------------|--------|-----|
| P1 | The migration is `0052_shop_stripe_billing`, renamed by hand from a generated `0050` | EVOLUTION | plan edit (V1 dev 1) + friction | drizzle-kit names a file by snapshot count, and two hand-written migrations have no snapshot |
| P2 | `checkEnv` requires the two Prices only in production, after the mock-switch guards | EVOLUTION | plan edit (V1 dev 2) | A throw before those guards masks them, which #164 F5 already showed |
| P3 | The two production env fixtures gain both Price ids | EVOLUTION | plan edit (V1 dev 3) | The fixtures model a complete production environment, and the Prices are now required there |
| P4 | `startSubscriptionCheckout` returns a URL or an error instead of redirecting | EVOLUTION | plan edit (V1 dev 4) | The button keeps its existing error state |
| P5 | `formatAmount` lives in a client-safe module | EVOLUTION | plan edit (V1 dev 5) | Client components need it, and the price module imports the Stripe client |
| P6 | A Stripe price error is never cached | EVOLUTION | plan edit (V1 dev 6) | A cached null would hide prices for one hour after one error |
| P7 | The poll fallback shows the same live screen | EVOLUTION | plan edit (V1 dev 7) | The Merchant sees one outcome screen on either path |
| P8 | The landing page became an async server component | EVOLUTION | plan edit (V1 dev 8) | It reads the cached prices |
| P9 | A Stripe price error logs to the console, not to Sentry, as shape part A1.6 said | **SHORTCUT** | shape edit + follow-up | The project has no Sentry console integration, and the code calls no capture function |
| P10 | The sync outcome carries the subscription id | EVOLUTION | plan edit (V2 dev 1) | The email dedup key names the subscription, so a repeated sync sends nothing |
| P11 | One module owns the transition-to-email table | EVOLUTION | plan edit (V2 dev 2) | The webhook route then calls one function after commit |
| P12 | A client button backs the settings row | EVOLUTION | plan edit (V2 dev 3) | A server action needs a client caller |
| P13 | `auth.ts` drops four imports | EVOLUTION | plan edit (V2 dev 4) | Their only user moved to `billing-emails.ts` |
| P14 | The Upgrade link brings its own trial indicator | EVOLUTION | plan edit (V3 dev 1) | The dashboard had no visible trial indicator to sit beside |
| P15 | AC-103 first tested the component only | **SHORTCUT** | returned to IMPLEMENT (VERIFY F3) | Rendering the dashboard needs many queries, so the gate went untested until the fix |
| P16 | The heal redirects on `active` or `past_due` | EVOLUTION | plan edit (V4 dev 1) | A past-due shop belongs on the dashboard too (BR-11) |
| P17 | `requireEnv` left with the plugin | EVOLUTION | plan edit (V4 dev 2) | Only the Polar product ids used it |
| P18 | Two comments stopped naming Polar code | EVOLUTION | plan edit (V4 dev 3) | The code they named is gone |
| P19 | Four files changed after VERIFY that no plan listed | EVOLUTION | plan edit (verify.md, Post-verify fixes) | Flags F1, F2, F3 and F5 each needed a test or an extraction the plans did not foresee |

## SPEC layer

| # | What diverged | Classification | Action | Why |
|---|---------------|----------------|--------|-----|
| S1 | AC-106 searches `src` and `tests` for `@polar-sh` and `@/lib/polar` | EVOLUTION | criterion edit + re-approval (owner, in session, 2026-12-03) | The narrow command could not see a stale mock of the deleted module |

UC-10's flows, business rules and postconditions hold against the code. The two gates it declares out of
scope are byte-identical to the base.

## Quality ratchet

| Layer | Divergences | EVOLUTION | SHORTCUT | Shortcut share |
|-------|-------------|-----------|----------|----------------|
| PLAN | 19 | 17 | 2 | 11 percent |
| SPEC | 1 | 1 | 0 | 0 percent |
| Total | 20 | 18 | 2 | 10 percent |

Below the 50 percent flag. P15 returned to IMPLEMENT and RE-VERIFY passed it; its residual (deleting the
link line) is caught by the typecheck gate. P9 is open as a follow-up in current-issues.
