# Slice 2-1: Migrate Site Header (Spec 02)

## Reference

- **Spec:** `02-migrate-site-header.md`
- **File:** `src/components/site-header.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Token Migration

Replace 17 `var(--color-*)` inline style references with `--al-*` equivalents.

| Old Token | New Token |
|---|---|
| `var(--color-surface-base)` | `var(--al-surface)` |
| `var(--color-surface-raised)` | `var(--al-surface-container)` |
| `var(--color-text-primary)` | `var(--al-on-surface)` |
| `var(--color-text-secondary)` | `var(--al-on-surface-variant)` |
| `var(--color-text-inverse)` | `var(--al-surface)` |
| `var(--color-brand)` | `var(--al-primary)` |
| `var(--color-brand-hover)` | `var(--al-primary-hover)` or darken variant |
| `var(--color-border-hairline)` | `var(--al-outline-variant)` |
| `var(--color-border-default)` | `var(--al-outline)` |

### Icon Migration

Swap Lucide icons to Material Symbols Outlined.

| Lucide | Material Symbol |
|---|---|
| `Menu` | `menu` |
| `X` | `close` |

Remove all Lucide imports from this file.

### Accessibility

Preserve all existing ARIA attributes: `role="banner"`, `aria-expanded`, `aria-modal`, skip-to-content link.

### Motion

Preserve existing `useReducedMotion()` usage for the mobile drawer transition.

### Visual

Adapt the glass blur effect to use `--al-*` surface tokens with opacity.

### Copy

Apply Title Case to all nav links.

- Navigation: "How It Works", "Features", "Pricing", "FAQ"
- Auth: "Sign In", "Start Free Trial"

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/site-header.tsx` |

---

## Acceptance Criteria

- Zero `var(--color-*)` references remain in the file.
- Zero Lucide imports remain in the file.
- All Material Symbols render correctly at intended size.
- Skip-to-content link navigates to `#main-content`.
- Mobile drawer opens and closes with correct ARIA states.
- Teal `#3dd4c8` appears nowhere in the file.
