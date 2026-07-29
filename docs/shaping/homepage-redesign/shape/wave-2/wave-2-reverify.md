# Wave 2 — Re-verification Report

**Feature:** Homepage Redesign (D2: design system alignment + accessibility)
**Re-verified:** 2026-07-28
**Verifier:** Independent agent (did not implement)
**Prior report:** wave-2-verify.md (36 PASS, 3 FAIL, 2 FLAG, 1 BLOCKED)
**Surface:** Frontend — localhost:3000
**Method:** Source code grep + Playwright MCP browser inspection
**Build health:** `pnpm check` passes (lint + typecheck clean)

---

## Re-verification Results

| Fix | Status | Evidence |
|-----|--------|----------|
| F1: Nested `<main>` | FIXED | `document.querySelectorAll('main').length === 1`. Single `<main id="main-content">` from RouteChrome. page.tsx now uses `<div>`. Skip link targets correct element. |
| F2: "Risk" → "At risk" | FIXED | Hero metrics bar reads "At risk" / "1". DOM confirmed via `querySelectorAll('[class*="grid-cols-3"] > div')`. Matches prototype. |
| F3: Photo 404 | FIXED | New URL `photo-1623171678074-1b04ff0e694f` returns HTTP 200. `naturalWidth=800`, `complete=true`. Credit reads "Guilherme Petri" with Unsplash link. |

---

## Full Checklist Re-run

### Design System Compliance

| Criterion | Status | Evidence |
|-----------|--------|----------|
| 0 `--color-*` tokens in globals.css | FLAG | 39 bridge aliases remain. Tailwind v4 `@theme` structural requirement. Deep Ledger tokens removed. Unchanged from prior. |
| 0 `var(--color-*)` in component files | PASS | grep: 0 matches in landing + site-header + site-footer |
| 0 ghost token classes | PASS | grep: 0 matches across src/ |
| 0 raw Tailwind palette classes | PASS | grep: 0 matches in landing files |
| 0 Lucide imports in landing + chrome | PASS | grep: 0 matches |
| All CTAs use navy gradient | PASS | 0 coral hex (#E87461, #F09070) in src/. 0 teal hex (#3dd4c8) in src/. |
| All eyebrows use bare motif | PASS | All use `text-[10px] font-[800] tracking-[.2em] uppercase` with `opacity: 0.55` |
| Teal #3dd4c8 appears nowhere | FLAG | Hex grep: 0. `rgba(61,212,200)` in unused pulse-glow keyframe. Unchanged from prior. |

### Content Accuracy

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Hero eyebrow text | PASS | "For service businesses that run on appointments" |
| Dashboard services | PASS | Balayage refresh, Boiler service, EICR inspection, Mobile valet · full |
| Dashboard stats | PASS | "Booked" / "4/8", "Revenue" / "£462", "At risk" / "1" — matches prototype |
| Integration bar present | PASS | Google Calendar, Stripe, SMS — correct icons and detail text |
| Three Protections 3 items | PASS | "Clients are scored", "Deposits are held", "Gaps are re-sold" |
| Features carousel 4 tabs | PASS | No-Show Protection, Deposits, Slot Recovery, Calendar |
| Risk monitor badge | PASS | "90-day history" |
| Risk monitor policy | PASS | "Applied once a client has booking history" |
| No-show checklist | PASS | "New clients start Neutral until they build history" |
| Pricing £49/mo | PASS | `£49` / `/mo` with `aria-live="polite"` |
| PCI DSS statement | PASS | Lock icon + "Deposits are processed by Stripe, a PCI DSS Level 1 provider..." |
| Footer 7 nav links | PASS | How It Works, Features, Pricing, FAQ, Privacy Policy, Terms of Service, Contact |
| Photo credits | PASS | Blake Wisz (hero) and Guilherme Petri (three protections) with Unsplash links |

### Accessibility

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Exactly 1 `<main>` in DOM | PASS | `querySelectorAll('main').length === 1` |
| id="main-content" present | PASS | On the single `<main>`. Skip link targets it. |
| tablist / tab / aria-selected | PASS | 4 tabs. `aria-selected` toggles on click. |
| radiogroup / radio / aria-checked | PASS | `aria-label="Billing period"`. 2 radios. `aria-checked` toggles. |
| All sections have aria-label | PASS | 8 sections: Hero, Integrations, How it works, Three protections, Product features, Pricing, Frequently asked questions, Get started |
| FAQ buttons in h3 | PASS | 6 h3 elements wrapping 6 buttons |
| FAQ aria-expanded / aria-controls | PASS | All 6 buttons have `aria-expanded` and `aria-controls="faq-answer-{n}"` |
| Phone mockups aria-hidden | PASS | 3 elements with `aria-hidden="true"` and `role="presentation"` |
| Skip-to-content link | PASS | `<a href="#main-content">Skip to main content</a>` present |

### Motion

| Criterion | Status | Evidence |
|-----------|--------|----------|
| No spring physics | PASS | grep `type: "spring"`: 0 matches |
| No animation exceeds 0.5s | PASS | Max: 0.5s (hero, how-it-works). All others ≤ 0.3s. |
| useReducedMotion in 7 components | PASS | hero, how-it-works, features-carousel, pricing, faq, cta, site-header |
| prefers-reduced-motion in globals.css | PASS | `@media (prefers-reduced-motion: reduce)` present |
| Reduced motion: 0 visible animations | BLOCKED | Requires prefers-reduced-motion emulation. Source confirms all motion gates on `reducedMotion`. |

### Regression

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Truth audit corrections preserved | PASS | All content matches prototype v2 |
| 8 sections correct order | PASS | hero → integration bar → how-it-works → three protections → features tabs → pricing → FAQ → CTA |
| Stock photos render | PASS | Hero: naturalWidth=1920. Three Protections: naturalWidth=800. Both complete. |
| Dead footer links present | PASS | /privacy, /terms, /contact preserved |
| aria-live="polite" on pricing | PASS | `<span aria-live="polite">£49</span>` |
| Dashboard pages render | PASS | /app redirects to /login (auth required, expected) |
| Old files deleted | PASS | 0 matches for FloatCard, FeatureSection, feature-section, float-card in src/ |

---

## Trajectory Evaluation (Fixes Only)

| Fix | Check | Status | Finding |
|-----|-------|--------|---------|
| F1: page.tsx `<main>` → `<div>` | Scope proportionality | OK | One-line change: tag swap + removed `id="main-content"`. Minimal. |
| F1 | No regressions | OK | Background style preserved on `<div>`. RouteChrome provides landmark and id. |
| F2: "Risk" → "At risk" | Scope proportionality | OK | Single string change in `HERO_METRICS` array. |
| F2 | No regressions | OK | Metric renders correctly. No other content changed. |
| F3: Photo URL replaced | Scope proportionality | OK | Single URL swap. Same photographer (Guilherme Petri). |
| F3 | No regressions | OK | Image loads. Credit text and link unchanged. `aria-hidden` preserved. |

---

## Summary

|  | Pass | Fail | Flag | Blocked |
|--|------|------|------|---------|
| Design system compliance | 6 | 0 | 2 | 0 |
| Content accuracy | 13 | 0 | 0 | 0 |
| Accessibility | 9 | 0 | 0 | 0 |
| Motion | 4 | 0 | 0 | 1 |
| Regression | 7 | 0 | 0 | 0 |
| **Total** | **39** | **0** | **2** | **1** |

- **Prior:** 36/42 PASS, 3 FAIL, 2 FLAG, 1 BLOCKED
- **Now:** 39/42 PASS, 0 FAIL, 2 FLAG, 1 BLOCKED
- **Verdict:** **PASS WITH FLAGS**

### Remaining Flags (non-blocking)

| # | Issue | Recommendation |
|---|-------|----------------|
| G1 | 39 `--color-*` bridge aliases in globals.css `@theme` | Update spec 01 criterion. These are Tailwind v4 structural requirements. |
| G2 | `rgba(61,212,200)` in unused pulse-glow keyframe | Remove or remap in a future cleanup. Not referenced by any landing component. |

### Remaining Blocked (non-blocking)

| # | Issue | Reason |
|---|-------|--------|
| B1 | Reduced motion: 0 visible animations | Requires prefers-reduced-motion emulation. Source audit confirms all animations gate on `useReducedMotion`. |
