# Spec 14: Playwright Verification Audit

**Status:** Not started
**Dependencies:** All specs 01–13 complete
**Files:** N/A — verification only
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Re-run the same Playwright audit methodology used on 2026-07-20. Verify all D2 acceptance criteria are met. This is the gate spec — nothing ships until this passes.

## Verification checklist

### Design system compliance
- [ ] 0 `--color-*` tokens in `globals.css`
- [ ] 0 `var(--color-*)` references in any component file
- [ ] 0 ghost token classes (`bg-bg-dark`, `bg-bg-dark-secondary`, `text-text-muted`, `bg-accent-coral`, `text-bg-dark`)
- [ ] 0 raw Tailwind palette classes (grep for `gray-`, `teal-`, `amber-`, `rose-`, `green-` in landing files)
- [ ] 0 Lucide icon imports (grep for `from "lucide-react"` in landing files + site chrome)
- [ ] All CTAs use navy gradient (no coral `#E87461` or `#F09070`)
- [ ] All eyebrows use bare motif (10px/800/.2em/UPPER, no tinted pills)
- [ ] Teal `#3dd4c8` appears nowhere

### Content accuracy (from v2 prototype)
- [ ] Hero H1: "Stop losing money to no-shows"
- [ ] Hero body: "ShowUp scores every client, holds a deposit that matches their risk, and re-sells cancelled slots before the gap costs you anything."
- [ ] Hero eyebrow: "For service businesses that run on appointments"
- [ ] Dashboard mockup header: "Today · Feb 19", "Synced" badge, "Your day at a glance"
- [ ] Dashboard mockup shows cross-vertical services (Balayage refresh, Boiler service, EICR inspection, Mobile valet · full)
- [ ] Dashboard stats: Booked 4/8, Revenue £462, At risk 1
- [ ] Integration bar present: Google Calendar, Stripe, SMS + "Connected in one click during setup."
- [ ] How It Works: eyebrow "How it works", H2 "From booking to protected revenue", lede "Three steps, then it runs without you."
- [ ] How It Works step icons: `event_upcoming`, `shield`, `autorenew`
- [ ] Three Protections section present with 3 items (scored, held, re-sold)
- [ ] Features carousel has 4 tabs: No-show protection, Deposits, Slot recovery, Calendar
- [ ] Tab 1: Risk monitor badge "90-day history", policy "Applied once a client has booking history", checklist includes "New clients start Neutral"
- [ ] Tab 2: H3 "Get paid before they ever show", ledger mockup with deposits £58.50
- [ ] Tab 3: H3 "Fill cancelled slots in minutes", slot recovery mockup with Nadia R. queue
- [ ] Tab 4: H3 "Your schedule, always full", calendar mockup with 83% utilised
- [ ] Pricing eyebrow: "Simple pricing", H2: "One plan. Full protection."
- [ ] Pricing monthly: £49/mo — "Billed monthly · cancel anytime"
- [ ] Pricing annual: £39/mo — "Billed annually · save 20%"
- [ ] Plan name: "ShowUp Pro", badge: "Save 20% annually"
- [ ] PCI DSS security statement present under pricing CTA
- [ ] FAQ: eyebrow "FAQ", H2 "Common questions", 6 items with correct Q&A text
- [ ] Footer: 7 nav links (4 anchors + Privacy Policy, Terms of Service, Contact)
- [ ] Photo credits: Blake Wisz (hero), Guilherme Petri (three protections)

### Accessibility
- [ ] Exactly 1 `<main>` element in DOM
- [ ] `id="main-content"` present for skip link
- [ ] `role="tablist"` / `role="tab"` / `aria-selected` on features carousel
- [ ] `role="radiogroup"` / `role="radio"` / `aria-checked` on pricing toggle
- [ ] All `<section>` elements have `aria-label` or `aria-labelledby`
- [ ] FAQ buttons wrapped in `<h3>` elements
- [ ] FAQ `aria-expanded` / `aria-controls` still functional
- [ ] Phone mockups have `aria-hidden="true"`
- [ ] Skip-to-content link works

### Motion
- [ ] No spring physics (`type: "spring"` grep returns 0)
- [ ] No animation exceeds 0.5s (audit all `duration` values)
- [ ] `useReducedMotion` present in: hero, how-it-works, features-carousel, pricing, faq, cta, site-header
- [ ] `@media (prefers-reduced-motion: reduce)` in globals.css
- [ ] With reduced motion enabled: 0 visible animations

### Regression
- [ ] Truth audit corrections preserved (all 6 spec outcomes still hold)
- [ ] 8 content sections in correct order (hero → integration bar → how-it-works → three protections → features tabs → pricing → FAQ → CTA)
- [ ] Stock photos render (ADR-0002) — Blake Wisz hero, Guilherme Petri three protections
- [ ] Dead footer links still present (not removed prematurely)
- [ ] `aria-live="polite"` on pricing price display
- [ ] App dashboard pages render unchanged
- [ ] Old `feature-section.tsx` and `float-card.tsx` deleted (no orphan imports)

## Acceptance criteria

- [ ] Full Playwright audit produces 0 CRITICAL / 0 MODERATE findings
- [ ] All checklist items above pass
