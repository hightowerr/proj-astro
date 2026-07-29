# Spec 02: Migrate Site Header to Atelier Light

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/site-header.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace all `var(--color-*)` inline style references with `--al-*` equivalents. Swap Lucide `Menu` and `X` icons to Material Symbols Outlined. The header uses inline `var()` calls (not Tailwind utilities), so every reference must be individually remapped.

## Token remapping

| Deep Ledger `var()` | Atelier Light replacement |
|---------------------|--------------------------|
| `var(--color-surface-base)` | `var(--al-surface)` |
| `var(--color-surface-raised)` | `var(--al-surface-container)` |
| `var(--color-text-primary)` | `var(--al-on-surface)` |
| `var(--color-text-secondary)` | `var(--al-on-surface-variant)` |
| `var(--color-text-inverse)` | `var(--al-surface)` (white-on-dark context) |
| `var(--color-brand)` | `var(--al-primary)` (navy, not teal) |
| `var(--color-brand-hover)` | `var(--al-primary-hover)` or darken variant |
| `var(--color-border-hairline)` | `var(--al-outline-variant)` |
| `var(--color-border-default)` | `var(--al-outline)` |

## Icon swaps

| Lucide | Material Symbols Outlined |
|--------|--------------------------|
| `Menu` | `menu` |
| `X` | `close` |

### Logo icon
The prototype uses the `dashboard_customize` Material Symbol as the brand logo icon. Verify the current implementation matches.

## Preserve

- All ARIA attributes (this file has excellent accessibility — `role="banner"`, `aria-expanded`, `aria-modal`, skip-to-content link)
- `useReducedMotion()` usage for drawer transition
- Glass blur effect (adapt to `--al-*` surface with opacity)

## Acceptance criteria

- [ ] 0 `var(--color-*)` references remain
- [ ] 0 Lucide imports
- [ ] All Material Symbols render correctly
- [ ] Skip-to-content link still works
- [ ] Mobile drawer still opens/closes with correct ARIA
- [ ] Teal brand color (`#3dd4c8`) no longer appears anywhere

## Copy from prototype (Title Case convention)

Nav links: "How It Works", "Features", "Pricing", "FAQ". Auth: "Sign In", "Start Free Trial". Logo alt: "ShowUp homepage".
