# Wave 2 — Verification Report

**Feature:** Homepage Redesign (D2: design system alignment + accessibility)
**Verified:** 2026-07-28
**Verifier:** Independent agent (did not implement)
**Surface:** Frontend — localhost:3000
**Method:** Source code grep + Playwright MCP browser inspection
**Build health:** `pnpm check` passes (lint + typecheck clean)

---

## Output Evaluation

### Design System Compliance

| Criterion | Status | Evidence |
|-----------|--------|----------|
| 0 `--color-*` tokens in globals.css | FLAG | 39 bridge aliases remain (shadcn compat + AL utility aliases). All Deep Ledger dark tokens removed. DEFERRED block removed. Tailwind v4 requires `--color-*` prefix in `@theme` for utility classes. Spec criterion overly broad. |
| 0 `var(--color-*)` in component files | PASS | grep: 0 matches in landing + site-header + site-footer |
| 0 ghost token classes | PASS | grep: 0 matches for bg-bg-dark, bg-bg-dark-secondary, text-text-muted, bg-accent-coral, text-bg-dark |
| 0 raw Tailwind palette classes | PASS | grep: 0 matches for gray-, teal-, amber-, rose-, green- in landing files |
| 0 Lucide imports in landing + chrome | PASS | grep: 0 matches. 35 remain in app-internal components (correct scope) |
| All CTAs use navy gradient | PASS | All 4 CTAs use `from-[#001e40] to-[#003366]`. Zero coral hex (#E87461, #F09070) in src/ |
| All eyebrows use bare motif | PASS | All eyebrows: `text-[10px] font-[800] tracking-[.2em] uppercase` with `opacity: 0.55` |
| Teal #3dd4c8 appears nowhere | FLAG | Hex grep: 0 matches. `rgba(61,212,200)` in pulse-glow keyframe (globals.css:139). Keyframe unused in any landing component. |

### Content Accuracy

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Hero eyebrow text | PASS | "For service businesses that run on appointments" — matches spec |
| Dashboard services | PASS | Balayage refresh, Boiler service, EICR inspection, Mobile valet · full — all present |
| Dashboard stats | FAIL | Label reads "Risk" / "1". Spec and prototype both say "At risk" / "1". `hero-section.tsx:53` uses `{ label: "Risk" }`. |
| Integration bar present | PASS | Google Calendar (calendar_month), Stripe (payments), SMS (sms) — correct icons and detail text |
| Three Protections 3 items | PASS | "Clients are scored", "Deposits are held", "Gaps are re-sold" — matches prototype |
| Features carousel 4 tabs | PASS | No-Show Protection, Deposits, Slot Recovery, Calendar — DOM verified via tablist snapshot |
| Risk monitor badge | PASS | "90-day history" (not "92% confidence") |
| Risk monitor policy | PASS | "Applied once a client has booking history" |
| No-show checklist | PASS | "New clients start Neutral until they build history" |
| Pricing £49/mo | PASS | `£49` displayed with `/mo` suffix. `aria-live="polite"` confirmed on price element |
| PCI DSS statement | PASS | Lock icon + "Deposits are processed by Stripe, a PCI DSS Level 1 provider..." |
| Footer 7 nav links | PASS | How It Works, Features, Pricing, FAQ, Privacy Policy, Terms of Service, Contact |
| Photo credits | PASS | Blake Wisz (hero, linked to unsplash.com/@blakewisz), Guilherme Petri (three protections, linked to unsplash.com/@guipetri) |

### Accessibility

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Exactly 1 `<main>` in DOM | FAIL | 2 `<main>` elements. `route-chrome.tsx:30` renders `<main id="main-content">`. `page.tsx:12` also renders `<main id="main-content">`. Duplicate landmark + duplicate id. |
| id="main-content" present | PASS | Present on inner main. Skip link targets it correctly. |
| tablist / tab / aria-selected | PASS | Features carousel: `role="tablist"`, 4 `role="tab"` buttons, `aria-selected` toggles on click |
| radiogroup / radio / aria-checked | PASS | Pricing toggle: `role="radiogroup"` with `aria-label="Billing period"`, 2 `role="radio"` buttons, `aria-checked` toggles |
| All sections have aria-label | PASS | 8 sections: Hero, Integrations, How it works, Three protections, Product features, Pricing, Frequently asked questions, Get started |
| FAQ buttons in h3 | PASS | All 6 FAQ buttons wrapped in `<h3>` elements |
| FAQ aria-expanded / aria-controls | PASS | `aria-expanded` toggles true/false on click. `aria-controls="faq-answer-{n}"` links to answer panel |
| Phone mockups aria-hidden | PASS | `PhoneMockup` has `aria-hidden="true"` and `role="presentation"` |
| Skip-to-content link | PASS | `<a href="#main-content">Skip to main content</a>` renders as sr-only, visible on focus |

### Motion

| Criterion | Status | Evidence |
|-----------|--------|----------|
| No spring physics | PASS | grep `type: "spring"`: 0 matches in landing files |
| No animation exceeds 0.5s | PASS | Max duration: 0.5s (hero itemVariants, how-it-works). All others ≤ 0.3s |
| useReducedMotion in 7 components | PASS | hero-section, how-it-works, features-carousel, pricing-section, faq-section, cta-section, site-header — all import and call useReducedMotion |
| prefers-reduced-motion in globals.css | PASS | Line 183: `@media (prefers-reduced-motion: reduce) { .animate-float { animation: none; } }` |
| Reduced motion: 0 visible animations | BLOCKED | Requires prefers-reduced-motion emulation. Source review confirms all motion.* components gate on `reducedMotion` flag. |

### Regression

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Truth audit corrections preserved | PASS | All 6 spec outcomes hold (content matches prototype v2) |
| 8 sections correct order | PASS | hero → integration bar → how-it-works → three protections → features tabs → pricing → FAQ → CTA — verified in page.tsx and DOM snapshot |
| Stock photos render | FAIL | Hero photo (Blake Wisz, photo-1497366216548) loads OK (HTTP 200, naturalWidth 1920). Three Protections photo (Guilherme Petri, photo-1585747860019) returns HTTP 404. Image renders as broken. |
| Dead footer links present | PASS | Privacy Policy → /privacy, Terms of Service → /terms, Contact → /contact — all preserved |
| aria-live="polite" on pricing | PASS | `<span aria-live="polite">£49</span>` confirmed in DOM |
| Dashboard pages render | PASS | /app redirects to /login (auth required). Login page renders correctly. |
| Old files deleted | PASS | feature-section.tsx deleted. float-card.tsx deleted. grep FloatCard/FeatureSection: 0 matches in src/. |

---

## Trajectory Evaluation

| Slice | Check | Status | Finding |
|-------|-------|--------|---------|
| 01 globals.css | Scope proportionality | OK | Deep Ledger tokens removed. DEFERRED block removed. prefers-reduced-motion rule added. |
| 01 globals.css | Pattern compliance | FLAG | Spec criterion "0 `--color-*` tokens" conflicts with Tailwind v4 `@theme` bridge requirement. Implementation correct; spec overly broad. |
| 02 site-header | Scope proportionality | OK | Token remaps, Material Symbols swap, mobile drawer preserved. |
| 03 site-footer | Scope proportionality | OK | Minimal file. 7 links. AL tokens. |
| 04 page.tsx | Scope proportionality | OK | Small file. Correct section order. New components wired. |
| 04 page.tsx | Architectural alignment | FAIL | page.tsx wraps in `<main>` but RouteChrome already provides `<main>`. Creates nested landmark. |
| 05 hero-section | Scope proportionality | OK | Large component. All tokens migrated. Photo credit present. |
| 05 hero-section | Pattern compliance | FLAG | Metric label "Risk" deviates from prototype "At risk". |
| 07 feature replacement | Scope proportionality | OK | Old file deleted. Two new components created. Material Symbols used. |
| 07 feature replacement | Dependency hygiene | FAIL | Stock photo URL broken (HTTP 404). No new npm dependencies added. |
| 08 features-carousel | Scope proportionality | OK | Largest component (455 lines). ARIA tabs correct. Spring removed. Tween ≤ 0.3s. |
| 08 features-carousel | Complexity check | OK | Slide variants, reduced motion variants, drag handler — all necessary for the spec. |
| 09 float-card | Scope proportionality | OK | File deleted. Zero orphan imports. |
| 10 phone-mockup | Scope proportionality | OK | Minimal. aria-hidden + role="presentation". AL tokens for frame. |
| 11 pricing-section | Scope proportionality | OK | ARIA toggle correct. Navy CTA. PCI statement. £49/mo. |
| 12 faq-section | Scope proportionality | OK | h3 wrappers. aria-expanded/controls. Chevron respects reducedMotion. |
| 13 cta-section | Scope proportionality | OK | Navy CTAs. useReducedMotion. Confirmation phone mockup. |
| All | Dependency hygiene | OK | No new npm dependencies added. |
| All | Architectural alignment | OK | Components use `var(--al-*)` inline styles and Tailwind utilities. Material Symbols Outlined for icons. |

---

## Summary

- **Output:** 36/42 criteria PASS, 3 FAIL, 2 FLAG, 1 BLOCKED
- **Trajectory:** 3 flags raised (nested main, metric label, broken photo URL)
- **Verdict:** **FAIL** — 3 output failures require fixes before shipping

### Failures Requiring Fix

| # | Severity | Spec | Issue | Fix |
|---|----------|------|-------|-----|
| F1 | CRITICAL | 04 | Nested `<main>` — 2 main landmarks in DOM | Change page.tsx `<main>` to `<div>` (or fragment). RouteChrome already provides `<main id="main-content">`. Remove duplicate `id="main-content"` from page.tsx. |
| F2 | MODERATE | 05 | Metric label "Risk" should be "At risk" | Change `hero-section.tsx:53` from `{ label: "Risk" }` to `{ label: "At risk" }`. |
| F3 | MODERATE | 07 | Three Protections photo 404 | Replace `photo-1585747860019-8004580f5647` with a valid Guilherme Petri Unsplash photo URL. Verify HTTP 200 before committing. |

### Flags (non-blocking)

| # | Source | Issue | Recommendation |
|---|--------|-------|----------------|
| G1 | 01 | 39 `--color-*` bridge aliases in globals.css `@theme` block | Update spec 01 criterion to exclude shadcn compat + AL aliases. These are Tailwind v4 structural requirements, not Deep Ledger tokens. |
| G2 | 14 | `rgba(61,212,200)` in pulse-glow keyframe | Remove or remap unused keyframe. Low priority — not referenced by any landing component. |
