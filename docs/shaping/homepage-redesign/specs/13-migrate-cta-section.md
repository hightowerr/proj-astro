# Spec 13: Migrate CTA Section to Atelier Light

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/cta-section.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace ghost tokens and raw Tailwind utilities in the booking confirmation mockup card. Swap Lucide icons. Replace coral CTA with navy gradient. Wire existing `useReducedMotion` to hover animations. Replace eyebrow.

## Token remapping

**Ghost tokens:**
- `bg-bg-dark` (L32, L33) → `--al-surface`
- `via-primary-dark/20` (L33) → remove or remap gradient
- `bg-accent-coral` (L57) → navy gradient
- `text-bg-dark` (L57) → `text-white` (on navy CTA)
- `hover:bg-[#F09070]` (L57) → navy hover variant
- `focus-visible:ring-offset-bg-dark` (L58, L69) → `focus-visible:ring-offset-[var(--al-surface)]`
- `text-text-muted` (L48) → `--al-on-surface-variant`

**Defined tokens:**
- `bg-primary/10`, `bg-primary/15`, `text-primary` — stays (navy)

**Raw Tailwind utilities (booking confirmation mockup):**
- `bg-gray-50` (L76) → `--al-surface-container`
- `text-gray-900` (L76, L82, L92) → `--al-on-surface`
- `text-gray-500/600/700` → `--al-on-surface-variant`
- `border-gray-200` (L77, L85, L101, L121) → `--al-outline-variant`
- `bg-gray-100` (L119) → `--al-surface-container`
- `border-green-200`, `bg-green-100`, `text-green-600/700` → `--al-status-positive` pill/tint
- `bg-white` → `--al-surface` or stays

## Icon swaps

| Lucide | Material Symbols Outlined |
|--------|--------------------------|
| `Check` | `check` |
| `CheckCircle` | `check_circle` |

## Motion fix

`useReducedMotion` is imported and called (L29) but NOT wired to the two `whileHover={{ scale: 1.02 }}` animations (L53–58, L61–68).

Fix:
```tsx
whileHover={reducedMotion ? undefined : { scale: 1.02 }}
```

CSS `animate-float` with `motion-reduce:animate-none` (L74) — already correct.

## Copy from prototype (Title Case)

- Eyebrow: "Get started today"
- H2: "Your calendar deserves to stay full"
- Sub: "Protect your revenue with deposit collection, client scoring, and automated slot recovery."
- CTAs: "Start Free Trial" (link) + "See How It Works" (link → `#how-it-works`)
- Booking confirmation card: unchanged from v1 (Ref #SU-2194, Sarah M., Balayage, Fri 14 Mar, £15.00, "Zero manual follow-up")

## Eyebrow fix

L38–40: Replace tinted pill with bare eyebrow motif.

## Acceptance criteria

- [ ] 0 ghost tokens remain
- [ ] 0 raw Tailwind palette classes in booking mockup
- [ ] 0 Lucide imports
- [ ] CTA uses navy gradient, not coral
- [ ] `useReducedMotion` wired to both hover animations
- [ ] Bare eyebrow motif
- [ ] `aria-label` added to section
- [ ] `id` added to section (currently missing)
