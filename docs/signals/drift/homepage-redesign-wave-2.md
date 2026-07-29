# Drift Signal — Homepage Redesign Wave 2

---

## D1 — Hero body copy

- **Date:** 2026-07-29
- **Spec:** 05-migrate-hero-section
- **What diverged:** Spec says "ShowUp scores every client, holds a deposit that matches their risk, and re-sells cancelled slots before the gap costs you anything." Code says "ShowUp protects your income with smart client scoring, automated deposits, and instant slot recovery."
- **Classification:** EVOLUTION
- **Why:** User modified the file post-implementation to tighten the marketing message from mechanic-focused to outcome-focused.

---

## D2 — Hero photo URL

- **Date:** 2026-07-29
- **Spec:** 05-migrate-hero-section
- **What diverged:** Spec references Blake Wisz photo `photo-1497366216548`. Code uses `photo-1556740758-90de374c12ad`. Credit still says Blake Wisz.
- **Classification:** EVOLUTION
- **Why:** User chose a different hero background photo post-implementation.

---

## D3 — How It Works H2 text

- **Date:** 2026-07-29
- **Spec:** 06-migrate-how-it-works
- **What diverged:** Spec says H2 "From booking to protected revenue". Code says "How ShowUp works". The spec H2 text appears in the lede instead.
- **Classification:** SHORTCUT
- **Why:** Implementation used a generic heading instead of the value-proposition heading from the prototype.

---

## D4 — How It Works lede text

- **Date:** 2026-07-29
- **Spec:** 06-migrate-how-it-works
- **What diverged:** Spec says "Three steps, then it runs without you." Code says "From booking to protected revenue - completely automated."
- **Classification:** SHORTCUT
- **Why:** The spec H2 text was repurposed as the lede. The prototype lede ("Three steps, then it runs without you") was not implemented.

---

## D5 — How It Works step icons

- **Date:** 2026-07-29
- **Spec:** 06-migrate-how-it-works
- **What diverged:** Updated spec says `event_upcoming`, `shield`, `autorenew`. Code uses `menu_book`, `verified_user`, `sync` (original spec before correction).
- **Classification:** SHORTCUT
- **Why:** Implementation used the original (incorrect) icon mappings. Spec was corrected post-implementation to match the prototype. Code was not updated.

---

## D6 — Deposits tab H3 wording

- **Date:** 2026-07-29
- **Spec:** 08-migrate-features-carousel
- **What diverged:** Spec says "Get paid before they ever show". Code says "Get paid before they even show up".
- **Classification:** EVOLUTION
- **Why:** Minor wording change makes the heading more conversational.

---

## Quality Ratchet

- **Total divergences:** 6
- **Evolution:** 3 (D1, D2, D6)
- **Shortcut:** 3 (D3, D4, D5)
- **Ratio:** 50/50

Shortcuts at 50% — at the threshold. D3 and D4 are copy mismatches (low severity). D5 is the icon mismatch (moderate — visible to users).

**Post-audit fixes (2026-07-29):** D3, D4, D5 all fixed in code. H2/lede restored to prototype text. Icons updated to event_upcoming/shield/autorenew. Effective ratio after fix: 3 evolution / 0 shortcut (100% evolution).
