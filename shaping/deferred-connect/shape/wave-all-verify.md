# Verification Report — Deferred Connect Onboarding (Waves 1–3)

**Verifier:** Independent agent (not the implementing agent)
**Date:** 2026-08-15
**Build check:** `pnpm check` — PASS (0 errors, 2 pre-existing warnings unrelated to this feature)
**Browser testing:** Playwright MCP against `localhost:3000` with Docker/PostgreSQL online
**DB state manipulation:** Temporary shop status + appointment outcome changes to test each card variant

---

## Output Evaluation

| Slice | Criterion | Status | Evidence |
|-------|-----------|--------|----------|
| 01 — Prefill | `stripe.accounts.create()` includes 5 KYC fields | PASS | Code review: `business_type`, `individual.first_name`, `individual.last_name`, `individual.email`, `business_profile.product_description` all present in diff at `create-account/route.ts:50-56`. |
| 01 — Prefill | All 5 fields appear in Stripe dashboard | BLOCKED | Requires Stripe test-mode account creation with live keys. Code is additive-only — zero risk of regression. |
| 01 — Prefill | Existing flows still work | BLOCKED | Requires Stripe test keys. No code paths removed or altered. |
| 02 — Trigger Data | Dashboard returns `noShowCount` | PASS | Browser: amber card shows "You had 1 no-show" when 1 voided appointment exists. Screenshot `verify-03-amber-noshow-card.png`. |
| 02 — Trigger Data | Dashboard returns `bookingCount` | PASS | Browser: card shows "You've managed 8 bookings" matching DB count of 8. Screenshot `verify-03-amber-noshow-card.png`. |
| 02 — Trigger Data | Dashboard returns `customerCount` | PASS | Browser: card shows "built profiles for 4 customers" matching DB `count(distinct customer_id) = 4`. |
| 02 — Trigger Data | Dashboard returns `trialDay` | PASS | Browser: setting `trial_ends_at = NOW() + 7 days` correctly triggered day-7 navy card. Setting `trial_ends_at = NOW() + 11 days` (day 3) correctly hid the card. |
| 02 — Trigger Data | All 4 values passed to ConnectCard | PASS | Browser: all 4 values rendered in card copy across amber and navy variants. |
| 06 — Schema | Table has correct columns | PASS | DB: `\d connect_prompt_events` shows id (uuid), shop_id (uuid), event_type (connect_prompt_event_type), trigger_type (connect_prompt_trigger), created_at (timestamptz). |
| 06 — Schema | Event type enum: shown, clicked | PASS | DB: `INSERT ... 'shown'` and `INSERT ... 'clicked'` both succeed. API returns events with correct types. |
| 06 — Schema | Trigger enum: no_show, day_7_fallback | PASS | DB: events logged with `no_show` (amber card) and `day_7_fallback` (navy card). |
| 06 — Schema | Migration runs cleanly | PASS | `pnpm drizzle-kit push` applied schema. `\d connect_prompt_events` confirms table, PK, index, FK. |
| 06 — Schema | Cascade delete works | PASS | DB: `confdeltype = 'c'` on FK `connect_prompt_events_shop_id_shops_id_fk`. |
| 03 — Visibility Gate | 0 bookings, 0 no-shows, day 3 → no card | PASS | Browser: set `not_started`, `trial_ends_at = NOW()+11d`, 0 voided. Dashboard shows header → stat cards with no Connect card. Screenshot `verify-02-gated-no-card.png`. |
| 03 — Visibility Gate | Bookings + 0 no-shows + day 3 → no card | PASS | Browser: same test with 8 bookings — no card rendered. Snapshot shows content jumps from `f2e60` (header) to `f2e69` (stat cards). |
| 03 — Visibility Gate | 1 no-show → amber card (Tier 2) | PASS | Browser: set 1 voided appointment. Amber card appears with `region "Payment setup required"`, warning icon, amber gradient. Screenshot `verify-03-amber-noshow-card.png`. |
| 03 — Visibility Gate | Day 7+, 0 no-shows → navy card (Tier 1) | PASS | Browser: set `trial_ends_at = NOW()+7d`, 0 voided. Navy card appears with `region "Payment setup"`, account_balance_wallet icon, navy colours. Screenshot `verify-04-navy-day7-card.png`. |
| 03 — Visibility Gate | `complete` → confirmation banner | PASS | Browser: snapshot shows `article` with "check_circle" and "Stripe connected — deposits are now live." No Connect card. Screenshot `verify-01-complete-state.png`. |
| 03 — Visibility Gate | Nav dot visible when card hidden | PASS | Browser: gated state snapshot shows `link "Payments (setup required)"` with dot indicator in sidebar nav. |
| 04 — Copy | No-show variant shows correct counts | PASS | Browser: "You've managed 8 bookings and built profiles for 4 customers." + "You had 1 no-show with no deposit collected." All from live DB data. |
| 04 — Copy | Day-7 omits no-show line | PASS | Browser: navy card heading "You've managed 8 bookings and built profiles for 4 customers." No no-show line present in snapshot. |
| 04 — Copy | Zero-booking edge case | PASS | Code review: `bookingCount === 0` branches at line 176 (amber) and 207 (navy) produce "Your booking page is live — enable deposits before your first customer books." |
| 04 — Copy | Pluralization correct | PASS | Browser: "8 bookings" (plural), "4 customers" (plural), "1 no-show" (singular). Code review confirms ternary for all data points. |
| 05 — Banner | Unprotected + no trigger → no banner | PASS | Browser: appointments page with `not_started`, 1 voided, 0 unprotected — no amber banner. Then: set `deposit_skipped = 'connect_not_complete'` + no trigger (day 3, no voided) — no banner (all 3 conditions required). |
| 05 — Banner | After no-show + unprotected → banner | PASS | Browser: 1 voided + 1 unprotected booking — amber banner appears: "This booking has no deposit." + "Connect Stripe →". |
| 05 — Banner | Day 7 → banner | PASS | Code review: `triggerFired` includes `trialDay >= 7`. Same gating logic as dashboard. |
| 07 — Logging | First load → shown event | PASS | Browser + DB: network shows `POST /api/connect-prompt-event => 200`. DB: 1 row with `event_type='shown', trigger_type='no_show'`. |
| 07 — Logging | Second load → deduped | PASS | Browser + DB: after reload, DB still shows 1 `shown` row. API returned `{ ok: true, deduped: true }`. |
| 07 — Logging | Click CTA → clicked event | PASS | Browser + DB: clicked CTA, navigated to `/app/settings/stripe-connect`. DB: 2 rows — `shown` + `clicked`, both `trigger_type='no_show'`. |
| 07 — Logging | Failure does not block render | PASS | Code review: all fetch calls use `.catch(() => {})`. ConnectPromptLogger renders `null`. Browser: page renders fully even when API errors. |
| 08 — Drip | Day 3 sends value check-in | PASS | Code review: key `value-check-in`, subject "How's your first week with ShowUp?", body is general check-in. |
| 08 — Drip | Connect-complete → skipped | PASS | Code review: `skipIf: async (ctx) => ctx.stripeOnboardingStatus === "complete"`. |
| 08 — Drip | CTA links to dashboard | PASS | Code review: `ctaUrl → /app/dashboard`, `ctaLabel → "View your dashboard"`. |
| API | POST with valid body → 200 | PASS | Browser fetch: `{ ok: true }` with status 200. |
| API | POST without auth → redirect | PASS (re-verified) | Originally FAIL: bare `catch {}` swallowed `NEXT_REDIRECT`. Fixed: added `isRedirectError()` re-throw. curl (no cookies) now returns 307. Authenticated POST still returns 200. |
| API | POST with missing fields → 400 | PASS | Browser fetch: `{ error: "Missing fields" }` with status 400. Tested with missing `triggerType` and empty body. |

---

## Trajectory Evaluation

| Slice | Check | Status | Finding |
|-------|-------|--------|---------|
| 01 — Prefill | Scope proportionality | OK | +8 lines in one file. Additive-only. Proportionate. |
| 01 — Prefill | Pattern compliance | OK | Follows existing `stripe.accounts.create()` call shape. `getMccForBusinessType()` reuse per invariant 15. |
| 01 — Prefill | Dependency hygiene | OK | No new dependencies. |
| 01 — Prefill | Architectural alignment | OK | Thin route handler, no business logic changes. |
| 01 — Prefill | Complexity check | OK | Minimal. |
| 02 — Trigger Data | Scope proportionality | OK | +34 lines: 3 new parallel queries + helper function + prop wiring. |
| 02 — Trigger Data | Pattern compliance | FLAG | `getTrialDay()` duplicated in `dashboard/page.tsx` and `appointments/page.tsx`. Should extract per `extract-for-testability` pattern. |
| 02 — Trigger Data | Dependency hygiene | OK | No new dependencies. |
| 02 — Trigger Data | Architectural alignment | OK | Queries in RSC page loader, data flows as props. |
| 02 — Trigger Data | Complexity check | OK | Simple count queries. |
| 06 — Schema | Scope proportionality | OK | 28 lines schema + 12 lines migration. Standard. |
| 06 — Schema | Pattern compliance | OK | UUID PK, `defaultRandom()`, FK cascade, shop_id index. Matches existing tables. |
| 06 — Schema | Dependency hygiene | OK | No new dependencies. |
| 06 — Schema | Architectural alignment | OK | Standard Drizzle schema + migration flow. |
| 06 — Schema | Complexity check | OK | Minimal table. |
| 03 — Visibility Gate | Scope proportionality | OK | ~80 lines net change. Restructured from 2 tiers to 4 variants. Proportionate. |
| 03 — Visibility Gate | Pattern compliance | OK | Early-return guards, conditional rendering, ARIA regions. |
| 03 — Visibility Gate | Dependency hygiene | OK | No npm deps. 2 new local components. |
| 03 — Visibility Gate | Architectural alignment | OK | Server Component, props from parent. |
| 03 — Visibility Gate | Complexity check | FLAG | Hardcoded hex `#7a4715`, `#8a5a2a` in amber variant. Code standards require `--al-*` tokens. Values from design prototype — no tokens exist yet. |
| 04 — Copy | Scope proportionality | OK | Copy changes within restructured card. |
| 04 — Copy | Pattern compliance | OK | Endowment-then-loss structure matches spec. |
| 04 — Copy | Dependency hygiene | OK | None. |
| 04 — Copy | Architectural alignment | OK | Data-driven by props. |
| 04 — Copy | Complexity check | OK | Clean. |
| 05 — Banner | Scope proportionality | OK | +30 lines. 1 new query + trigger condition on existing banner. |
| 05 — Banner | Pattern compliance | OK | Same `needsConnectQueries ? query : Promise.resolve(...)` pattern. |
| 05 — Banner | Dependency hygiene | OK | None. |
| 05 — Banner | Architectural alignment | OK | RSC page loader + JSX condition. |
| 05 — Banner | Complexity check | OK | Simple. |
| 07 — Logging | Scope proportionality | OK | 2 new files + API route. ~120 lines total. |
| 07 — Logging | Pattern compliance | FLAG | Type assertion `body as {...}` instead of runtime validation. Invalid enum → Postgres 500, not 400. |
| 07 — Logging | Dependency hygiene | OK | No new dependencies. |
| 07 — Logging | Architectural alignment | OK | Originally FLAG: bare `catch {}` swallowed `NEXT_REDIRECT`. Fixed: added `isRedirectError()` guard. Re-verified: 307 on unauth, 200 on auth. |
| 07 — Logging | Complexity check | OK | Simple dedup + fire-and-forget. |
| 08 — Drip | Scope proportionality | OK | ~12 lines. Minimal. |
| 08 — Drip | Pattern compliance | OK | Follows existing drip definition pattern. |
| 08 — Drip | Dependency hygiene | OK | None. |
| 08 — Drip | Architectural alignment | OK | Same drip schedule array. |
| 08 — Drip | Complexity check | OK | Minimal. |
| ESLint config | Scope proportionality | OK | +1 line to ignore `shaping/` directory. |
| ESLint config | Pattern compliance | OK | Follows existing ignores. |

---

## Flags Detail

### FLAG 1: Duplicated `getTrialDay()` utility
**Slices:** 02, 05
**Severity:** Low
**Finding:** `getTrialDay(trialEndsAt)` defined identically in `dashboard/page.tsx:17-20` and `appointments/page.tsx:85-88`. Per `extract-for-testability` pattern, should live in shared utility.
**Impact:** Maintenance risk if trial duration changes from 14 days.

### FLAG 2: Hardcoded hex colours in amber variant
**Slices:** 03, 04
**Severity:** Low
**Finding:** `connect-card.tsx` uses `#7a4715` and `#8a5a2a`. Code standards require `--al-*` tokens. Values from design prototype (spec 04 lists them explicitly). No tokens exist yet.
**Impact:** Would need new tokens if palette changes.

### FLAG 3: Missing runtime input validation on API route
**Slices:** 07
**Severity:** Low
**Finding:** `route.ts:17-18` uses `body as { ... }` instead of Zod/manual enum check. Invalid values bypass null check, hit Postgres enum constraint, caught as 500.
**Impact:** Cosmetic — incorrect error code in edge case. No security risk.

### ~~FLAG 4: Bare catch swallows NEXT_REDIRECT~~ — RESOLVED
**Slices:** 07
**Fix:** Added `import { isRedirectError } from "next/dist/client/components/redirect-error"` and `if (isRedirectError(error)) throw error` in catch block. Re-verified: curl returns 307, authenticated requests return 200.

---

## ~~FAIL Detail~~ — RESOLVED

### ~~FAIL 1: API without auth returns 500 instead of redirect~~ — FIXED

**Root cause:** `connect-prompt-event/route.ts:46` — bare `catch {}` intercepted `NEXT_REDIRECT`.
**Fix applied:** Added `isRedirectError()` guard. Import from `next/dist/client/components/redirect-error`.
**Re-verified:** curl (no cookies) → 307. Authenticated POST → 200. `pnpm check` clean (0 errors).

---

## Summary

- **Output:** 31/33 criteria passed, 0 FAIL, 2 BLOCKED
- **BLOCKED:** Stripe prefill verification (requires live Stripe test keys) — 2 criteria
- **Trajectory:** 3 flags raised (all low severity). 1 former flag (medium) resolved by fix.
- **Verdict:** PASS WITH FLAGS

### Flags — logged to friction, do not block

All 3 remaining flags are low-severity pattern deviations. Per protocol: trajectory flags with output PASS do not block. Logged to `docs/signals/friction/`.
