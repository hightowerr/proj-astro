# Spec 04: Migrate Page Assembler

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/app/page.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace the `bg-bg-dark` ghost token on the outer wrapper with `--al-*` surface token. Fix the `<main>` nesting issue (CRITICAL accessibility violation). Restructure the section assembly to match the v2 prototype — the old 3 feature deep-dive sections are replaced by an integration bar and a "Three protections" summary section.

## Section structure (from prototype)

The v2 prototype has this section order:

1. **Header** (site-header — banner)
2. **Hero** (hero-section — full-width background photo + dashboard mockup)
3. **Integration bar** (NEW — "Works with" Google Calendar / Stripe / SMS)
4. **How It Works** (how-it-works — 3-step process)
5. **Three Protections** (NEW — replaces old 3 feature deep-dive sections)
6. **Features Tabs** (features-carousel — 4-tab tabbed interface)
7. **Pricing** (pricing-section)
8. **FAQ** (faq-section)
9. **CTA** (cta-section — final call to action)
10. **Footer** (site-footer)

**Removed**: The 3 `FeatureSection` instances (client reliability, slot recovery, deposits) with stock photos and float cards are gone. Replaced by section 5 (Three Protections).

**Added**: Integration bar (section 3) and Three Protections (section 5) are new components.

## Changes

1. Replace `bg-bg-dark` (L16) → `bg-[var(--al-surface)]` or equivalent Tailwind class
2. Fix nested `<main>`: ensure exactly one `<main>` element with `id="main-content"` to match the site-header skip link.
3. Remove the 3 `FeatureSection` instances and their stock photo URL props.
4. Add `IntegrationBar` component between hero and how-it-works.
5. Add `ThreeProtections` component between how-it-works and features-carousel.
6. Stock photos: hero uses Blake Wisz (Unsplash), Three Protections uses Guilherme Petri (Unsplash). Both per ADR-0002.

## Acceptance criteria

- [ ] 0 ghost token references (`bg-bg-dark`)
- [ ] Exactly 1 `<main>` element in the rendered DOM
- [ ] `id="main-content"` present on the single `<main>` for skip link
- [ ] 8 content sections rendered in correct order (hero → integration bar → how-it-works → three protections → features tabs → pricing → FAQ → CTA)
- [ ] Old `FeatureSection` instances removed
- [ ] `IntegrationBar` and `ThreeProtections` components wired
- [ ] Stock photos render (ADR-0002)
