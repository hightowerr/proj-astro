# Sooner Alert — Drift Audit (All Waves)

**Date:** 2026-08-08
**Feature:** sooner-alert (12 specs, 6 waves)

---

## D1 — Spec 03: State 4A (swap-in-progress) not implemented

- **Spec:** Swap-in-progress shows confirmation takeover block with struck-through old time, new time, and "Updating your booking..." spinner.
- **What diverged:** State 4A requires real-time detection of the swap event while the manage page is open. The app has no polling or WebSocket infrastructure.
- **Classification:** SHORTCUT
- **Why:** The implementing agent descoped 4A because it requires polling infrastructure the app does not have. The customer sees the cancelled state (3A) if they refresh.

## D2 — Spec 06: SMS template inline instead of messages.ts

- **Spec:** "Add `buildSoonerAlertOfferSms()` template function" to messages.ts.
- **What diverged:** SMS template built inline in `createSlotOpeningFromCancellation()` in slot-recovery.ts. Confirmation SMS in `acceptSoonerAlert()` also inline.
- **Classification:** SHORTCUT
- **Why:** The implementing agent built the SMS inline for speed. This violates the extract-for-testability pattern and the codebase convention of centralizing templates in messages.ts.

## D3 — Spec 06: No 160-char SMS segment check

- **Spec:** "SMS under 160 chars (segment check — may need two templates: short/long service names)."
- **What diverged:** No length check or fallback template exists. Long service names produce multi-segment SMS.
- **Classification:** SHORTCUT
- **Why:** The implementing agent omitted the segment check. Multi-segment SMS still delivers but costs more.

## D4 — Spec 12: Swap count pill on appointments page, not dashboard

- **Spec:** "Dashboard recovery card shows swap count pill in count line."
- **What diverged:** The recovery section lives on the appointments page (`/app/appointments`), not the dashboard (`/app/dashboard`). The swap count pill was placed on the appointments page where the recovery section actually exists.
- **Classification:** EVOLUTION
- **Why:** The spec assumed a recovery card on the dashboard. The codebase has the recovery section on the appointments page. Placing the pill where the data actually lives is the correct location.

## D5 — Spec 12: Row-level SWAP tags not implemented

- **Spec:** "Optional row-level SWAP tag on recovery table rows filled by a swap."
- **What diverged:** No row-level tags. Header count pill is the only swap indicator.
- **Classification:** SHORTCUT
- **Why:** The spec marks this as optional. The implementing agent dropped it for scope proportionality. The header pill is sufficient.

## D6 — Spec 12: Vacated ledger rows missing "New booking" cross-link

- **Spec:** "Vacated appointments show 'View new appointment →' link to the swapped-to appointment."
- **What diverged:** Vacated rows appear in the ledger with "Cancelled · swapped" status, but no cross-link to the new appointment. The query would require joining through sooner_alerts to find the new appointment.
- **Classification:** SHORTCUT
- **Why:** The implementing agent added the vacated row visibility but omitted the cross-link query for scope proportionality. The merchant can find the new appointment in the same ledger.

---

## Summary

| Classification | Count | Specs | Status |
|----------------|-------|-------|--------|
| EVOLUTION | 1 | D4 | Accepted |
| SHORTCUT | 5 | D1, D2, D3, D5, D6 | D2, D3, D6 FIXED; D1, D5 accepted |

**Initial shortcut ratio: 5/6 (83%) — FLAGGED.**
**Post-fix shortcut ratio: 2/6 (33%) — below 50% threshold.**

D2 fixed: SMS templates extracted to `buildSoonerAlertOfferSms()` and `buildSoonerSwapConfirmationSms()` in messages.ts.
D3 fixed: 160-char segment check added with short-name fallback (drops service name).
D6 fixed: Vacated ledger rows now show "New booking →" cross-link via sooner_alerts join.
D1 accepted: State 4A requires polling infrastructure. Customer sees cancelled state (3A) on refresh.
D5 accepted: Row-level SWAP tags explicitly optional per spec. Header count pill is sufficient.
