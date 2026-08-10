# Wave 2 — Verification Report

**Date:** 2026-08-07
**Verifier:** Independent agent (not the implementer)
**Build checks:** `pnpm check` PASS (0 errors, 2 pre-existing warnings) · `pnpm test` PASS (643/643 tests, 73 files)

> Migration 0045 was created but not applied to the test database. Tests failed until `drizzle-kit push` synced the schema. Root cause: migration not run before verification. All 29 failing tests (slot-recovery-tier-sorting, twilio inbound) traced to missing `priority_expires_at` column. After push, all pass.

---

## Output Evaluation

### Spec 02 — Register/Cancel API (7 criteria)

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | POST creates alert for top-tier customer with valid booked appointment | PASS | Route validates token, loads appointment, checks tier via `getCustomerTier`, calls `createSoonerAlert`, returns 201. |
| 2 | POST returns 403 for non-top-tier customers | PASS | `if (tier !== "top")` guard at route.ts:53 returns 403 with "Not eligible" message. |
| 3 | POST returns 400 for cancelled/past appointments | PASS | `if (row.status !== "booked" \|\| row.startsAt <= new Date())` guard at route.ts:44 returns 400. |
| 4 | POST returns 409 if active alert already exists | PASS | `getActiveSoonerAlert(appointmentId)` check at route.ts:60 returns 409 when truthy. |
| 5 | DELETE sets status to `cancelled` | PASS | `cancelSoonerAlert` sets `{ status: "cancelled" }` with WHERE `status = 'active'`. |
| 6 | DELETE returns 404 if no active alert | PASS | `cancelSoonerAlert` returns null when no active row found; route returns 404. |
| 7 | Both endpoints validate manage token (same pattern as cancel route) | PASS | Both use `validateToken(token)` → 404 on null, matching cancel/route.ts:38-43. |

### Spec 04 — Cancellation Matching (5 criteria)

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Cancellation with matching Sooner Alert sets alert to `matched` | PASS | `matchSoonerAlert` sets `status: "matched"` at sooner-alerts.ts:143. Called from slot-recovery.ts:94. |
| 2 | Matching requires same shop, same event type, opening earlier than holder's booking | PASS | Query filters: `eq(shopId)`, `eq(eventTypeId)`, `gt(appointments.startsAt, slotOpeningStartsAt)`. |
| 3 | Only one alert matched per opening (latest original appointment wins) | PASS | `orderBy(desc(appointments.startsAt)).limit(1)` at sooner-alerts.ts:124-125. |
| 4 | Non-matching cancellations proceed to general offer loop unchanged | PASS | Matching block is conditional (`if (match)`); on no match, falls through to offer loop trigger at line 125+. |
| 5 | Match stores `matchedSlotOpeningId` and `matchedAt` on the alert | PASS | `matchSoonerAlert` sets both fields at sooner-alerts.ts:143-145. |

### Spec 09 — Score Exemption (5 criteria)

| # | Criterion | Status | Evidence |
|---|-----------|--------|----------|
| 1 | Sooner Swap cancellation does not reduce reliability score | PASS | `NOT EXISTS (... ae.type = 'sooner_swap_vacated')` filter in scoring.ts:49-53 excludes these rows. |
| 2 | Sooner Swap cancellation does not increment no-show count | PASS | Identical `NOT EXISTS` filter in no-show-scoring.ts:49-53 excludes these rows from aggregation. |
| 3 | Customer retains top-tier status after accepting a Sooner Alert | PASS | Scoring pipeline skips vacated appointments entirely; tier computation unaffected. |
| 4 | Regular customer-initiated cancellations still impact score normally | PASS | Filter targets only `sooner_swap_vacated` events; regular cancellations have no such event. |
| 5 | Score recomputation is deterministic (same inputs → same output) | PASS | Filter is a pure predicate on event existence; no randomness or ordering sensitivity introduced. |

---

## Trajectory Evaluation

### Spec 02 — Register/Cancel API

| Check | Status | Finding |
|-------|--------|---------|
| Scope proportionality | OK | Two new files for two endpoints; diff size matches spec scope. |
| Pattern compliance | OK | Token validation and Drizzle query patterns match existing cancel route. |
| Dependency hygiene | OK | No new dependencies added. |
| Architectural alignment | OK | Route placed under `manage/[token]/`; queries in `lib/queries/`; follows architecture-context.md §7. |
| Complexity check | OK | Handlers are thin; business logic delegated to query functions. |

### Spec 04 — Cancellation Matching

| Check | Status | Finding |
|-------|--------|---------|
| Scope proportionality | FLAG | `sooner-alerts.ts` contains 8 functions; spec 02+04 require 5. Three extras (`expireMatchedAlerts`, `expireStaleAlerts`, `getSoonerAlertForAppointment`) serve wave 3 specs (11, 03). Forward-building beyond wave scope. |
| Pattern compliance | OK | Try/catch non-blocking pattern matches codebase convention for best-effort side effects. |
| Dependency hygiene | OK | No new dependencies. |
| Architectural alignment | OK | Matching placed inside `createSlotOpeningFromCancellation` rather than cancel route (spec deviation). This is EVOLUTION: covers all 3 callers (cancel, conflicts, confirmation expiry) instead of just one. |
| Complexity check | OK | Matching logic is 20 lines with clear early-return structure. |

### Spec 09 — Score Exemption

| Check | Status | Finding |
|-------|--------|---------|
| Scope proportionality | OK | Two identical 4-line NOT EXISTS additions to two query files. Minimal diff. |
| Pattern compliance | OK | Uses Drizzle `sql` template with table/column references for subquery; consistent with codebase SQL patterns. |
| Dependency hygiene | OK | No new dependencies. `appointmentEvents` import added to both files. |
| Architectural alignment | OK | Filter applied at query level in scoring pipeline, matching spec 09 design and architecture-context.md §7 (Tier Scoring). |
| Complexity check | OK | Additive filter; removing it restores original behavior exactly. |

---

## Summary

- **Output:** 17/17 criteria PASS
- **Trajectory:** 1 flag raised
- **Verdict:** PASS WITH FLAGS

### Flag Detail

**FLAG: Forward-building in sooner-alerts.ts** — Three query functions (`expireMatchedAlerts`, `expireStaleAlerts`, `getSoonerAlertForAppointment`) were built for wave 3 specs during wave 2. Not harmful (functions are correct and tested indirectly via typecheck), but expands wave 2 scope beyond its plan. Root cause: AGENT (implementer chose to consolidate all query functions in one pass rather than defer to wave 3).
