# Sooner Alert — Design Review Report

**Date:** 2026-08-07
**Reviewed by:** Design review session
**Prototypes reviewed:** 5 HTML files in `design/`
**Specs reviewed:** 03, 12, 06, 07, 08 (build order)

---

## Summary

All required mockups are delivered and confirmed. The prototypes are rich — they go well beyond the original spec states, covering error handling, edge cases, and resolved design decisions. Both open questions from the specs have been answered by the prototypes.

---

## Design Gaps (states the prototypes cover that the specs did NOT)

### Spec 03 — Manage Page UI

| Gap | Prototype ref | Classification | Impact |
|-----|--------------|----------------|--------|
| **Saving/optimistic state** — switch flips + locks + "Saving…" spinner | 2A | EVOLUTION | New acceptance criteria needed. Without this, implementers might use a blocking spinner or no feedback at all. |
| **Error inline state** — rose error line under switch with "Couldn't save that just now. Try again." | 2B | EVOLUTION (resolves OQ1) | Spec said "show toast" — prototype resolves this as inline. Changes the implementation pattern (no toast primitive needed). |
| **Error toast alternative** — rejected option showing why toast was not chosen | 2C | EVOLUTION (design exploration) | Documented as not-recommended. Useful for future reference if a toast primitive is built. |
| **Cancelled appointment state** — rose pill, "refunded" deposit, "Book again" only | 3A | EVOLUTION | Spec mentioned "section hidden for cancelled" in ACs but didn't show the full card state (pill, reduced actions). |
| **Past/settled appointment state** — green pill, "settled" deposit, "Book again" only | 3B | EVOLUTION | Not mentioned in spec at all. Implementers would have had to guess. |
| **Swap-in-progress takeover** — confirmation block replaces card content during refetch | 4A | EVOLUTION | Entirely new state not in spec. Critical for UX — prevents user from acting on a stale appointment. |
| **Swap-landed state** — dismissible green note, "carried over" deposit, alert resets to OFF | 4B | EVOLUTION | Entirely new state not in spec. Defines what the page looks like after a successful swap. |

**Verdict: 7 gaps, all EVOLUTION (no shortcuts).** The prototype expanded the spec's coverage significantly. These are genuine edge cases that would have caused implementation ambiguity.

### Spec 12 — Dashboard + Appointment Detail

| Gap | Prototype ref | Classification | Impact |
|-----|--------------|----------------|--------|
| **Ledger view — vacated row stays (recommended)** | 2A | EVOLUTION (resolves OQ2) | Spec asked the question; prototype provides two options with a recommendation. |
| **Ledger view — collapsed alternative (not recommended)** | 2B | EVOLUTION (design exploration) | Documented as not-recommended, but useful to show why. |
| **Timeline block scope note** — confirmed as new generic component | Scope note | EVOLUTION (resolves OQ1) | Spec asked whether timeline was in scope; prototype confirms yes with component spec. |
| **Timeline dot styling** — filled dots (primary) vs unfilled/grey dots for different entry types | 1A/1B detail | EVOLUTION | Visual distinction not specified in original spec. |

**Verdict: 4 gaps, all EVOLUTION.**

---

## Design Drift (where prototype diverges from spec)

| Spec says | Prototype shows | Classification | Resolution |
|-----------|----------------|----------------|------------|
| Spec 03: "show toast" on error | Prototype recommends **inline error** (2B), shows toast as rejected alternative (2C) | EVOLUTION | **Accept prototype.** App has no toast primitive; inline is better UX. Spec updated. |
| Spec 03: Status indicator "Watching for earlier slots" (green) | Prototype shows **"WATCHING FOR EARLIER SLOTS"** — uppercase, with green dot prefix | EVOLUTION | **Accept prototype.** Uppercase matches label conventions. Spec updated. |
| Spec 03: States table has 5 rows | Prototype reveals **10 states** total | EVOLUTION | **Accept prototype.** Additional states are genuine edge cases. Spec updated. |
| Spec 12: "⚡ Sooner Swap" badge | Prototype shows **"⚡ SOONER SWAP"** — uppercase | EVOLUTION | **Accept prototype.** Uppercase matches badge conventions. Spec updated. |
| Spec 12: Badge "Vacated · swapped" in grey | Prototype shows **"VACATED · SWAPPED"** — uppercase, grey | EVOLUTION | **Accept prototype.** Consistent casing. Spec updated. |
| Spec 12: Timeline entries listed as bullet points | Prototype shows **dot + vertical line layout** with mono timestamps | EVOLUTION | **Accept prototype.** Specific component pattern. Spec updated. |
| Spec 12: Swap count pill described as "mono style" | Prototype confirms **`--al-font-mono`** font, green background, bolt icon | EVOLUTION | **Accept prototype.** Specific token references. Spec updated. |
| Spec 12: "Row-level tag optional" | Prototype shows both states — with "⚡ SWAP" tags and without | EVOLUTION | **Accept prototype.** Both states now documented. |
| Spec 12: No mention of ledger views | Prototype adds **2 ledger options** with recommendation | EVOLUTION | **Accept prototype (option 2A).** Ledger is audit surface. Spec updated. |
| Spec 12: Files table has 3 entries | Prototype implies **4 files** (new `timeline-block.tsx` component) | EVOLUTION | **Accept prototype.** New component confirmed in scope. Spec updated. |

**Verdict: 10 drift items, all EVOLUTION.** No shortcuts detected. Every divergence enriches the spec with details the prototypes resolved.

---

## Files Updated

| File | Changes made |
|------|-------------|
| `03-manage-page-ui.md` | Added states 2A–2C, 3A–3B, 4A–4B. Resolved both open questions. Added design file links for extended variant. Updated acceptance criteria (8 → 15 items). |
| `12-dashboard-visibility.md` | Added ledger views 2A–2B. Added timeline block scope note. Added timeline dot styling detail. Resolved both open questions. Added `timeline-block.tsx` to files table. Updated acceptance criteria (7 → 12 items). |
| `_build-order.md` | Updated pages impacted table (4 → 6 rows). Added design files inventory table. Updated design status with resolved open questions. |

---

## No Gaps Found (confirmed complete)

- **Spec 06 (Sooner Alert SMS):** Text-only, no design needed. Template copy in spec matches prototype's framing.
- **Spec 07 (Accept Sooner Alert):** Confirmation SMS template in spec. The manage-page post-acceptance states (4A/4B) are covered by spec 03's extended prototype.
- **Spec 08 (Sooner Swap execution):** Backend-only, no UI. The "carried over" deposit language in prototype 4B aligns with spec 08's refund/recharge flow.

---

## Recommendations

1. **No design gaps remain.** All prototypes have been reviewed and cross-referenced with specs.
2. **All open questions are resolved.** Answers are embedded in the prototypes and now documented in the specs.
3. **`Manage Sooner Alert (standalone) (1).html` is a duplicate** of the main file — can be ignored or cleaned up.
4. **The timeline block component (`timeline-block.tsx`) is net-new work** scoped to spec 12. It should be generic enough to absorb future event types beyond swaps.
