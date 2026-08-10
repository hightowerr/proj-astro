# Wave UI Verification Report

**Specs verified:** 03 (Manage Page UI), 12 (Dashboard + Appointment Detail Visibility)
**Date:** 2026-08-08
**Verifier:** Independent verification agent (did not implement)
**Surface:** fullstack (server components, client components, queries, UI)

---

## Build check

| Check | Result |
|-------|--------|
| `pnpm check` (lint + typecheck) | PASS — 0 errors, 2 pre-existing import-order warnings (unrelated files) |

---

## Spec 03: Manage Page UI

### Acceptance criteria

| # | Criterion | Result | Evidence |
|---|-----------|--------|----------|
| 1 | Section hidden for non-top-tier (state 1D) | PASS | `/manage/...000004` — no trace of sooner alert section |
| 2 | Section hidden for cancelled (state 3A) | PASS | `/manage/...000005` — section absent, "Cancelled" pill shown |
| 3 | Section hidden for past/settled (state 3B) | PASS | `/manage/...000006` — section absent, "Completed" pill shown |
| 4 | Toggle creates/cancels alert via API (1A to 1B) | PASS | Toggle present on 1A, checked on 1B; API endpoints wired in handleSoonerAlertToggle |
| 5 | Active state "WATCHING FOR EARLIER SLOTS" green indicator | PASS | Screenshot confirms uppercase text, green dot prefix, `--al-status-positive` color |
| 6 | Matched state replaces toggle with SMS icon + "Sent" pill (1C) | PASS | `sms` icon + green "Sent" pill render; no toggle visible |
| 7 | Matched state subtitle "Check your texts" | PASS | Subtitle reads "Check your texts" |
| 8 | Matched state copy correct | PASS | "Reply to the text to take it — this booking stays as it is until you do." |
| 9 | No mention of tiers, scoring, or other customers | PASS | All copy clean |
| 10 | Optimistic update: toggle locks, "Saving..." spinner (2A) | CODE REVIEW ONLY | Code at manage-booking-view.tsx:561-568 implements spinner + lock. **Bug:** `Saving\u2026` in JSX text renders literally as "Saving\u2026", not "Saving..." (unicode escapes are not processed in JSX text nodes) |
| 11 | Error rolls back toggle, inline error (2B) | CODE REVIEW ONLY | Code at :572-583 shows inline error with `error` icon. Error copy in JS string literal at :199 correctly uses `\u2019` |
| 12 | Swap-in-progress takeover block (4A) | FAIL | Not implemented. No "You're moving to an earlier slot" block, no struck-through old time, no "Updating your booking..." spinner. Search for `swapInProgress`, `updating.*booking`, `4A` returned zero matches |
| 13 | Swap landed dismissible green note + deposit "carried over" (4B) | PARTIAL | Green banner renders with check_circle icon and close button. **Two issues:** (a) origin date shows current appointment date instead of vacated appointment date (query scoped by customerId only, not by specific appointment; seed data also has wrong appointment_id on the accepted alert). (b) Deposit reads "Status: Succeeded" not "carried over" |
| 14 | After swap, alert resets to OFF (1A) | PASS | Toggle returns to off state with "Text me if something opens up" copy |
| 15 | Section positioned below details, above actions | PASS | Correct position with hairline separation |

### Design prototype comparison (Manage Sooner Alert standalone HTML)

| Element | Prototype | Implementation | Match |
|---------|-----------|----------------|-------|
| Toggle track colour (on) | Navy `--al-primary` | Navy | YES |
| Status indicator | Green dot + uppercase | Green dot + uppercase | YES |
| Matched state | SMS icon + "Sent" pill, green bg | SMS icon + "Sent" pill | YES |
| Section eyebrow | "GET SEEN SOONER" 10px/800/uppercase | "Get seen sooner" as h3 — CSS may uppercase | CLOSE |
| Error feedback | Inline rose, `--al-error` | Inline with error icon, `--al-error` | YES |
| Swap takeover (4A) | Green check icon, struck-through time, spinner | Not implemented | NO |
| Swap banner (4B) | Dismissible green note, "carried over" deposit | Banner present, deposit text wrong | PARTIAL |

---

## Spec 12: Dashboard + Appointment Detail Visibility

### Acceptance criteria

| # | Criterion | Result | Evidence |
|---|-----------|--------|----------|
| 1 | Swapped-in: "Sooner Swap" green badge with bolt icon (1A) | PASS | Screenshot confirms green badge with bolt icon beside customer name |
| 2 | Vacated: grey "Vacated . Swapped" badge (1B) | PASS | Screenshot confirms grey badge with outline border |
| 3 | Vacated status "Cancelled . swapped", deposit "moved" | PARTIAL | Status text correct ("Cancelled . Swapped"). Deposit shows "Outcome: Refunded" instead of spec's "25 . moved" |
| 4 | Timeline block between Customer and Messages | FAIL | Not rendered. swapData is null because seed data does not wire cross-references correctly (a007.source_slot_opening_id is NULL; accepted alert points to a007 not a008) |
| 5 | Swapped-in timeline: 3 entries with cross-link | FAIL | Timeline not visible (data issue). Code at appointments/[id]/page.tsx:237-258 is correct |
| 6 | Vacated timeline: 2 entries with cross-link | FAIL | Timeline not visible (data issue). Code at appointments/[id]/page.tsx:260-276 is correct |
| 7 | Recovery card swap count pill when count > 0 | NOT RENDERED | Swap count is 0 — no slot_offers with source='sooner_alert' and status='accepted' exist in seed data |
| 8 | Swap count pill: mono font + bolt icon | CODE REVIEW ONLY | appointments/page.tsx:290-299 uses `--al-font-mono`, bolt icon, `--al-status-positive-bg` — correct |
| 9 | Swap count hidden at zero | PASS | Pill correctly absent when count is 0 |
| 10 | Row-level "SWAP" tag on recovery rows | NOT IMPLEMENTED | No row-level swap tag code found in appointments-table.tsx or page.tsx |
| 11 | Vacated rows visible in ledger as greyed rows | FAIL | listAppointmentsForShop (appointments.ts:1356) filters `status IN ('booked', 'pending', 'ended')` — cancelled appointments are excluded |
| 12 | Vacated rows show "View new appointment" link | FAIL | Vacated rows not in ledger; link code not present |

### Design prototype comparison (Sooner Swap Visibility standalone HTML)

| Element | Prototype | Implementation | Match |
|---------|-----------|----------------|-------|
| Sooner Swap badge | Green pill, bolt icon, uppercase | Green pill, bolt icon, uppercase | YES |
| Vacated badge | Grey bg, outline, uppercase | Grey bg, outline, uppercase | YES |
| Timeline: dot + vertical line | 9px dot, 1px line, `--al-primary` filled | 8px dot, 1.5px line, `--al-primary` filled | CLOSE (minor size diff) |
| Timeline: mono timestamps | JetBrains Mono, tabular-nums | `--al-font-mono`, tabular-nums | YES |
| Timeline: arrow_forward links | Green link + arrow icon | `--al-primary` link + arrow_forward icon | YES |
| Recovery card: swap pill | Mono font, bolt icon, green bg in count line | Correct code, not rendered (data) | N/A |
| Ledger: vacated row opacity | `.62` opacity, grey status pill | Code has greyed styling but query excludes cancelled rows | BLOCKED |
| Ledger: "New booking" link | Green link in deposit column | Not implemented | NO |

---

## Code issues

### Bugs

1. **Unicode escape in JSX text** — `manage-booking-view.tsx:567`: `Saving\u2026` in JSX text content is not processed as a unicode escape. Will render as the literal string "Saving\u2026" instead of "Saving...". Fix: use `Saving...` (direct character) or `{"Saving\u2026"}` (expression).

2. **Swap origin query under-scoped** — `manage/[token]/page.tsx:108-113`: Query matches `customerId + status='accepted'` without constraining to the specific slot opening or appointment. A customer with multiple accepted sooner alerts at the same shop will get the wrong origin date.

3. **Cancelled appointments excluded from ledger** — `appointments.ts:1356`: `inArray(appointments.status, ["booked", "pending", "ended"])` prevents vacated rows from appearing. Spec 12 explicitly requires vacated rows visible in the ledger (option 2A, confirmed "resolved").

### Missing features

4. **Swap-in-progress state (4A)** — No implementation of the transition takeover block. The spec defines a centered confirmation block with check icon, struck-through old time, new time, and "Updating your booking..." spinner that replaces all detail rows during the swap.

5. **Row-level SWAP tag** — Spec 12 defines an optional "SWAP" tag on recovery table rows filled by a swap. Not implemented. (Spec marks this as "optional" so lower severity.)

6. **Vacated deposit text** — Spec says vacated appointment deposit reads "25 . moved" and swap-landed deposit reads "25 . carried over". Implementation shows the actual Stripe payment status ("Refunded", "Succeeded") from the PaymentCard component. The PaymentCard does not have a sooner-swap-aware override.

### Style

7. **IIFE pattern in JSX** — `appointments/[id]/page.tsx:232-288`: Uses an inline IIFE to build timeline entries. Works but unconventional. A helper function above the return would be cleaner.

---

## Seed data gaps (blocked end-to-end verification)

The seed script (`scripts/seed-verification.ts`) does not correctly wire the sooner swap cross-references:

| Issue | Expected | Actual |
|-------|----------|--------|
| a007.source_slot_opening_id | `20000000-...-5001` | NULL |
| Accepted alert appointment_id | a008 (original/vacated) | a007 (new/swapped-in) |
| slot_offers for accepted swap | 1 record with source='sooner_alert', status='accepted' | 0 records |

These gaps prevent the timeline block, swap count pill, and origin date from rendering even though the code handles them correctly.

---

## Trajectory evaluation

### Scope proportionality
Changes are proportional to the specs. No over-engineering. The TimelineBlock component is correctly generic and reusable (dot + line + text + optional link + mono timestamp). The swap count query is clean and correctly scoped to the shop.

### Pattern compliance
- **design-prototype-as-source-of-truth**: Badge and toggle styling match prototypes well. Timeline component matches the prototype layout (dot sizes differ by 1px).
- **modifier-over-enum**: `resolutionReason` used as an overlay modifier on outcome rendering (OutcomeDot intercepts before fallthrough to normal map).
- **explicit-scope-fencing**: No out-of-scope changes detected.

### Dependency hygiene
- New imports are minimal and appropriate (`soonerAlerts`, `slotOpenings`, `slotOffers` from schema).
- TimelineBlock is a clean new component with no external dependencies beyond Next.js Link.
- `"use client"` directive correctly applied to the interactive timeline component.

### Architectural alignment
- Server-side tier gating prevents non-top-tier customers from seeing the feature.
- Optimistic toggle pattern with rollback follows established client-side patterns.
- Cross-reference queries use proper joins through the schema relationships.

---

## Verdict

| Spec | Status | Blocking issues |
|------|--------|-----------------|
| 03 — Manage Page UI | PARTIAL PASS | State 4A not implemented; deposit text wrong for 4B; unicode bug in saving text |
| 12 — Dashboard Visibility | PARTIAL PASS | Timeline not rendered (seed data + query gap); vacated rows excluded from ledger; deposit text wrong |

### Required fixes before shipping

1. Implement swap-in-progress state (4A) or explicitly descope it
2. Add `"cancelled"` to the ledger query filter (or add a conditional for sooner_swap_vacated rows)
3. Fix `Saving\u2026` unicode escape in JSX text
4. Scope the swap origin query to the specific appointment/slot opening
5. Fix seed data cross-references so timeline and swap count can be end-to-end verified
6. Add deposit text override for sooner swap appointments ("moved" / "carried over")

### Recommended (non-blocking)

7. Extract IIFE in appointment detail page into a named helper
8. Consider implementing the optional row-level SWAP tag if the header count proves insufficient for merchants
