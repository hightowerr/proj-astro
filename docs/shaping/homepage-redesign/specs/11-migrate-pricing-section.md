# Spec 11: Migrate Pricing Section + ARIA Toggle

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/pricing-section.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace ghost tokens, swap Lucide `Check` icon, fix CRITICAL ARIA toggle pattern, add missing `useReducedMotion`, replace coral CTA with navy gradient, replace eyebrow. Update currency and add PCI security statement from v2 prototype.

## Content from prototype

### Section header
- **Eyebrow:** "Simple pricing"
- **H2:** "One plan. Full protection."
- **Lede:** "One recovered no-show a month more than covers it. Everything is included — no tiers, no per-booking fees."

### Pricing toggle
- **Monthly** / **Annual** (radiogroup)

### Pricing card
- **Plan name:** "ShowUp Pro"
- **Badge:** "Save 20% annually"
- **Monthly:** £49/mo — "Billed monthly · cancel anytime"
- **Annual:** £39/mo — "Billed annually · save 20%"

### Plan features (8 items, unchanged)
Unlimited bookings, Smart client scoring, Slot recovery automation, Stripe deposit collection, SMS confirmations, Cancellation policy enforcement, Business dashboard, Email support.

### PCI security statement (NEW)
Below the CTA button and "14-day trial · no credit card required" text, add:

> lock icon — Deposits are processed by Stripe, a PCI DSS Level 1 provider. Card details go straight to Stripe — they never touch ShowUp's servers.

Uses `lock` Material Symbol icon. Rendered in small muted text.

### CTA copy (Title Case)
- Button: "Start Free Trial"
- Sub-text: "14-day trial · no credit card required"

## Token remapping

**Ghost tokens:**
- `bg-bg-dark` (L25) → `--al-surface`
- `bg-bg-dark-secondary` (L35, L54) → `--al-surface-container`
- `text-text-muted` (L41, L60, L70) → `--al-on-surface-variant`
- `bg-accent-coral` (L79) → navy gradient
- `text-bg-dark` (L79) → `text-white` (on navy CTA)
- `hover:bg-[#F09070]` (L79) → navy hover variant
- `focus-visible:ring-offset-bg-dark` (L79) → `focus-visible:ring-offset-[var(--al-surface)]`

**Defined tokens:**
- `text-text-light-muted` (L63, L83) → `--al-on-surface-variant`
- `bg-primary/15`, `text-primary` — stays (navy)
- `bg-primary` (L41, L54) — stays

## Icon swaps

| Lucide | Material Symbols Outlined |
|--------|--------------------------|
| `Check` | `check` |
| (none) | `lock` (NEW — PCI statement) |

## ARIA pricing toggle (CRITICAL)

Current: plain `<button>` elements for monthly/annual toggle. No pressed/selected state.

Add:
- `role="radiogroup"` on toggle container
- `aria-label="Billing period"` on toggle container
- `role="radio"` on each toggle button
- `aria-checked={period === value}` on each button

## Motion fix

**Missing `useReducedMotion`:** `pricing-section.tsx` imports `motion` but NOT `useReducedMotion`. The `whileHover={{ scale: 1.02 }}` on the CTA (L75–78) always fires.

Add:
```tsx
const reducedMotion = useReducedMotion();
// Then on motion.a:
whileHover={reducedMotion ? undefined : { scale: 1.02 }}
```

## Eyebrow fixes

- L28–30: Replace tinted pill with bare eyebrow motif
- L55: Per-plan kicker — replace with bare eyebrow

## Acceptance criteria

- [ ] 0 ghost tokens remain
- [ ] 0 Lucide imports
- [ ] Eyebrow: "Simple pricing"
- [ ] H2: "One plan. Full protection."
- [ ] Lede: "One recovered no-show a month more than covers it..."
- [ ] Plan name: "ShowUp Pro" with badge "Save 20% annually"
- [ ] Monthly price: £49/mo — "Billed monthly · cancel anytime"
- [ ] Annual price: £39/mo — "Billed annually · save 20%"
- [ ] CTA uses navy gradient, not coral
- [ ] PCI DSS security statement present with `lock` icon
- [ ] `role="radiogroup"` / `role="radio"` / `aria-checked` on pricing toggle
- [ ] `useReducedMotion` imported and wired to hover animation
- [ ] Bare eyebrow motif on kickers
- [ ] `aria-label` added to section
- [ ] `id` added to section (currently missing, unlike other sections)
