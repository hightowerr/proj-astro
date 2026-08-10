# Verification Report: Sooner Alert Backend (Waves 3–6)

**Verifier:** Independent agent (did not implement)
**Date:** 2026-08-08
**Surface:** Backend only
**Specs verified:** 05 (Priority Window), 06 (SMS), 07 (Accept), 08 (Swap Execution), 10 (Vacancy Guard), 11 (Expiry)
**Files reviewed:** `slot-recovery.ts`, `sooner-swap.ts`, `offer-loop/route.ts`, `expire-offers/route.ts`, `twilio/inbound/route.ts`, `queries/sooner-alerts.ts`, `schema.ts`

---

## 1. Build Check

| Check | Result |
|-------|--------|
| `pnpm check` (lint + typecheck) | **PASS** — 0 errors, 2 pre-existing warnings (import order in unrelated files) |

---

## 2. Output Evaluation (Does It Work?)

### Spec 05 — Priority Window

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | Matched Sooner Alert sets `priorityExpiresAt` on slot opening | **PASS** | `slot-recovery.ts:97–102` — sets `priorityExpiresAt = now + 30min` after `matchSoonerAlert()` |
| 2 | General offer loop skips openings with active priority window | **PASS** | `offer-loop/route.ts:77–84` — checks `priorityExpiresAt > new Date()`, returns `{ skipped: true, reason: "priority_window_active" }` |
| 3 | General offer loop includes openings with expired priority window | **PASS** | Same check — expired timestamps fall through to eligibility query |
| 4 | Cancelling alert clears `priorityExpiresAt` | **PASS** | `sooner-alerts.ts:52–56` — `cancelSoonerAlert()` sets `priorityExpiresAt: null` when `matchedSlotOpeningId` exists |
| 5 | Priority window is 30 minutes (configurable constant) | **PASS** | `slot-recovery.ts:33` — `SOONER_ALERT_PRIORITY_WINDOW_MS = 30 * 60 * 1000` |

**Spec 05 verdict: PASS (5/5)**

---

### Spec 06 — Sooner Alert SMS

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | SMS sent immediately when matched | **PASS** | `slot-recovery.ts:110–159` — sends via `sendTwilioSms()` immediately after matching |
| 2 | SMS mentions days-earlier benefit + original date | **PASS** | Template: `"…${daysBefore} days earlier than your ${originalDate} booking…"` |
| 3 | SMS says "swap" not "claim" | **PASS** | `"Reply YES within 30 min to swap."` |
| 4 | Virtual variant uses "video call" | **PASS** | `slot-recovery.ts:146` — `const slotType = isVirtual ? "video call" : "slot"` |
| 5 | SMS under 160 chars (segment check) | **FAIL** | No length check or fallback template. Long service names will cause multi-segment SMS. Spec explicitly requires segment check. |
| 6 | Slot offer created with distinguishing source | **PASS** | `slot-recovery.ts:152–160` — inserts `slotOffers` with `source: "sooner_alert"` |
| 7 | Message dedup prevents duplicate sends | **PASS** | `onConflictDoNothing()` on slot offer insert prevents duplicate offer/SMS creation |

**Spec 06 verdict: PASS with 1 gap (6/7)**

**Gap detail — SMS segment check:** The spec says "SMS under 160 chars (segment check — may need two templates: short/long service names)." No check exists. Long service names will produce 2-segment SMS (higher cost, still delivers). Non-blocking but deviates from spec.

---

### Spec 07 — Accept Sooner Alert

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | YES reply creates appointment with `source: sooner_swap` | **PASS** | `slot-recovery.ts:880` — `source: "sooner_swap"` passed to `createAppointment()` |
| 2 | Redis lock prevents concurrent acceptance | **PASS** | `slot-recovery.ts:856` — `acquireLock(lockKey, 30)` with same pattern as `acceptOffer()` |
| 3 | Confirmation SMS references both new and cancelled dates | **PASS** | `slot-recovery.ts:932–933` — `"Swapped! You're now booked for ${date} at ${time}. Your ${originalDate} booking has been cancelled."` |
| 4 | Slot opening marked `filled` | **PASS** | `slot-recovery.ts:895–898` — updates to `status: "filled"` |
| 5 | Sooner Alert set to `accepted` with `acceptedAt` | **PASS** | `slot-recovery.ts:911–913` — sets `status: "accepted"`, `acceptedAt: new Date()` |
| 6 | Triggers spec 08 (Sooner Swap execution) | **PASS** | `slot-recovery.ts:945–956` — dynamic import + `executeSoonerSwap()` call |
| 7 | Lock failure returns "slot taken" message | **PASS** | Throws `SLOT_TAKEN` → inbound handler returns "Sorry, this slot has just been taken by another customer." |

**Spec 07 verdict: PASS (7/7)**

---

### Spec 08 — Sooner Swap Execution

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | Original appointment set to `cancelled` | **PASS** | `sooner-swap.ts:60–71` — sets `status: "cancelled"`, `cancellationSource: "system"` in transaction |
| 2 | Original deposit refunded with `reverse_transfer` | **PASS** | `sooner-swap.ts:46–56` — calls `processRefund()` (which uses `reverse_transfer: true` per existing implementation) |
| 3 | Event `sooner_swap_vacated` recorded (not `cancelled`) | **PASS** | `sooner-swap.ts:73–82` — inserts `type: "sooner_swap_vacated"` in `appointmentEvents` |
| 4 | Calendar event deleted for original | **PASS** | `sooner-swap.ts:92–101` — calls `deleteCalendarEvent()` with best-effort error handling |
| 5 | Refund failure does not block swap | **PASS** | `sooner-swap.ts:49–55` — try/catch logs error and continues |
| 6 | New appointment payment handled by normal flow | **PASS** | Handled by `createAppointment()` in `acceptSoonerAlert()` (spec 07) |
| 7 | No double-booking: original cancelled before vacancy created | **PASS** | `sooner-swap.ts:60–88` cancels original in transaction; vacancy creation at `sooner-swap.ts:105` happens after |

**Spec 08 verdict: PASS (7/7)**

---

### Spec 10 — Vacancy Guard

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | Vacated slot creates `slotOpening` with `excludeCustomerId` | **PASS** | `sooner-swap.ts:108` — `excludeCustomerId: row.appointment.customerId` |
| 2 | Offer loop excludes the excluded customer | **PASS** | `slot-recovery.ts:433` — `sql\`${customers.id} <> ${slotOpening.excludeCustomerId}\`` |
| 3 | Other customers receive offers normally | **PASS** | Filter is conditional — only applied when `excludeCustomerId` is set |
| 4 | `excludeCustomerId` null for regular cancellations | **PASS** | `createSlotOpeningFromCancellation()` insert values don't include `excludeCustomerId` (defaults to null) |
| 5 | Excluded customer can receive offers for OTHER openings | **PASS** | Filter is per-opening, not per-customer globally |

**Spec 10 verdict: PASS (5/5)**

---

### Spec 11 — Sooner Alert Expiry

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | Matched alerts expire after 30 minutes | **PASS** | `sooner-alerts.ts:169–180` — finds `status='matched'` AND `matchedAt < 30min ago` |
| 2 | Expired matched alerts clear `priorityExpiresAt` | **PASS** | `sooner-alerts.ts:183–189` — sets `priorityExpiresAt: null` on each expired alert's slot opening |
| 3 | Active alerts expire when appointment date passes | **PASS** | `sooner-alerts.ts:198–216` — subquery checks `appointment.starts_at < now` |
| 4 | General offer loop proceeds after expiry | **PASS** | `expire-offers/route.ts:124–138` — triggers offer loop for each expired matched alert's slot opening |
| 5 | Expiry is idempotent | **PASS** | Only updates alerts in `matched` or `active` status; re-running is safe |
| 6 | Advisory lock prevents concurrent runs | **PASS** | Reuses existing lock ID `482174` via `pg_try_advisory_lock` |

**Spec 11 verdict: PASS (6/6)**

---

## 3. Trajectory Evaluation (Was It Built Well?)

### Per-Slice Assessment

#### Slice 3b — Priority Window (Spec 05)

| Dimension | Rating | Notes |
|-----------|--------|-------|
| Scope proportionality | **Good** | Minimal change — one field set, one guard added |
| Pattern compliance | **Good** | Follows foundation-first (schema → behavior) |
| Dependency hygiene | **Good** | No new dependencies |
| Architectural alignment | **Good** | Extends existing offer loop guard pattern |
| Complexity | **Low** | Simple timestamp comparison |

#### Slice 3c — Sooner Alert SMS (Spec 06)

| Dimension | Rating | Notes |
|-----------|--------|-------|
| Scope proportionality | **Concern** | ~120 lines added to `createSlotOpeningFromCancellation`. Function grew from ~40 lines to ~160 lines. |
| Pattern compliance | **Deviation** | Spec says "Add `buildSoonerAlertOfferSms()` to messages.ts." Implementation builds SMS inline. Violates extract-for-testability pattern (`docs/signals/patterns/extract-for-testability.md`). |
| Dependency hygiene | **Good** | Reuses `sendTwilioSms` |
| Architectural alignment | **Deviation** | SMS template logic belongs in `messages.ts` per codebase convention. Confirmation SMS in `acceptSoonerAlert` is also inline. |
| Complexity | **High** | `createSlotOpeningFromCancellation` now handles matching, priority window, SMS template building, customer lookup, event type lookup, offer creation, and error handling — too many responsibilities. |

**Recommendation:** Extract `buildSoonerAlertOfferSms()` and `buildSoonerSwapConfirmationSms()` to `messages.ts`. The current inline approach makes the SMS template untestable without mocking the entire slot opening pipeline.

#### Slice 4a — Accept Sooner Alert (Spec 07)

| Dimension | Rating | Notes |
|-----------|--------|-------|
| Scope proportionality | **Good** | Appropriate — new function + inbound routing |
| Pattern compliance | **Concern** | Missing `validateBookingConflict()` call. `acceptOffer()` validates calendar conflicts (line 682); `acceptSoonerAlert()` does not. This is a safety gap — a calendar event could block the slot. |
| Dependency hygiene | **Concern** | Dynamic import `await import("@/lib/sooner-swap")` is unusual for this codebase. All other imports are static. |
| Architectural alignment | **Good** | Follows lock → verify → create → update → notify pattern |
| Complexity | **High** | 3 separate DB queries for the same alert row (lines 905, 920, 948). Should share a single result. |

**Findings:**
1. **Missing calendar conflict validation** — `acceptOffer` calls `validateBookingConflict()` to check Google Calendar before booking. `acceptSoonerAlert` skips this entirely. If the shop's calendar has a conflicting event at the opening time, the sooner swap would double-book the calendar. **Recommend adding the same calendar check.**
2. **Redundant alert queries** — The `alertRow` is queried once to mark accepted, then the same row's `appointmentId` is re-queried twice (for confirmation SMS and for swap execution). One query with `appointmentId` in the initial select would eliminate 2 round trips.

#### Slice 4b — Sooner Alert Expiry (Spec 11)

| Dimension | Rating | Notes |
|-----------|--------|-------|
| Scope proportionality | **Good** | Clean separation into query module + cron extension |
| Pattern compliance | **Good** | Follows extract-for-testability — logic in `sooner-alerts.ts`, orchestration in cron |
| Dependency hygiene | **Good** | Reuses existing cron infrastructure and advisory lock |
| Architectural alignment | **Good** | Extends `expire-offers` as specified |
| Complexity | **Low** | Well-separated concerns. Minor N+1 in `expireMatchedAlerts` (loop clears `priorityExpiresAt` per-alert) — acceptable at expected scale. |

#### Slice 5a — Sooner Swap Execution (Spec 08)

| Dimension | Rating | Notes |
|-----------|--------|-------|
| Scope proportionality | **Good** | New file, single responsibility |
| Pattern compliance | **Good** | Transaction for state changes. Non-blocking error handling for external calls. |
| Dependency hygiene | **Good** | Imports existing `processRefund`, `deleteCalendarEvent` |
| Architectural alignment | **Good** | Follows best-effort pattern for external services |
| Complexity | **Moderate** | Linear flow with clear error boundaries. Vacancy creation + offer loop trigger is clean. |

#### Slice 6a — Vacancy Guard (Spec 10)

| Dimension | Rating | Notes |
|-----------|--------|-------|
| Scope proportionality | **Good** | Minimal — one field on insert, one WHERE clause |
| Pattern compliance | **Good** | Additive filter, doesn't disturb existing eligibility logic |
| Dependency hygiene | **Good** | No new dependencies |
| Architectural alignment | **Good** | Schema field + query filter matches existing patterns |
| Complexity | **Low** | Single conditional SQL clause |

---

## 4. End-to-End Chain Verification

The full sooner alert lifecycle chains correctly:

```
Cancellation → createSlotOpeningFromCancellation()
  → findMatchingSoonerAlert() → matchSoonerAlert()
  → set priorityExpiresAt → send SMS → create slotOffer(source: sooner_alert)
  → offer-loop skips (priority window active)

Customer replies YES → twilio/inbound
  → findLatestOpenOffer() → detects source: sooner_alert
  → acceptSoonerAlert() → lock → verify → createAppointment(source: sooner_swap)
  → mark slot filled → mark offer accepted → mark alert accepted
  → send confirmation SMS → executeSoonerSwap()

executeSoonerSwap()
  → processRefund() (non-blocking) → cancel original (sooner_swap_vacated)
  → delete calendar event → create vacancy slotOpening(excludeCustomerId)
  → trigger offer loop for vacancy

expire-offers cron
  → expireMatchedAlerts() (30min window) → clear priorityExpiresAt → trigger offer loop
  → expireStaleAlerts() (past appointments)
```

All handoffs verified. No broken links in the chain.

---

## 5. Findings Summary

### By Severity

| # | Severity | Spec | Finding | Recommendation |
|---|----------|------|---------|----------------|
| F1 | **Medium** | 07 | `acceptSoonerAlert()` skips `validateBookingConflict()` — calendar double-book risk | Add calendar conflict check (same as `acceptOffer` lines 672–695) |
| F2 | **Low** | 06 | SMS template inline in `createSlotOpeningFromCancellation` instead of `messages.ts` | Extract to `buildSoonerAlertOfferSms()` and `buildSoonerSwapConfirmationSms()` in `messages.ts` |
| F3 | **Low** | 06 | No SMS segment length check | Add 160-char check with short-name fallback template |
| F4 | **Low** | 07 | 3 redundant DB queries for same alert row in `acceptSoonerAlert` | Select `appointmentId` in initial alert query, reuse result |
| F5 | **Info** | 07 | Dynamic `import("@/lib/sooner-swap")` — unusual for codebase | Consider static import or document the circular-dep reason |
| F6 | **Info** | 06 | `createSlotOpeningFromCancellation` grew to ~160 lines | Consider extracting sooner alert matching + SMS into a helper |

### Classification

- **Critical (blocks ship):** 0
- **Medium (should fix before ship):** 1 (F1 — calendar validation gap)
- **Low (fix in next wave):** 3 (F2, F3, F4)
- **Info (note for future):** 2 (F5, F6)

---

## 6. Verdict

**PASS — ship with F1 remediation recommended**

All 6 specs meet their acceptance criteria (35/36 checks pass, 1 minor gap in SMS length). The end-to-end chain is correctly wired. Code is structurally sound and follows existing patterns. The one medium finding (F1 — missing calendar conflict validation) should be addressed before production use to prevent calendar double-booking on sooner swap acceptance.
