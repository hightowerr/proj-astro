# Slice 2-10: Migrate Pricing Section (Spec 11)

## Reference

- **Spec:** `11-migrate-pricing-section.md`
- **File:** `src/components/landing/pricing-section.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Ghost Token Migration

Replace all ghost tokens with `--al-*` equivalents.

| Old Ghost Token | New Token |
|---|---|
| `bg-bg-dark` | `--al-surface` |
| `bg-bg-dark-secondary` | `--al-surface-container` |
| `text-text-muted` | `--al-on-surface-variant` |
| `bg-accent-coral` | Navy gradient |
| `text-bg-dark` | `text-white` |
| `hover:bg-[#F09070]` | Navy hover variant |
| `focus-visible:ring-offset-bg-dark` | `ring-offset` |

### Defined Token Migration

Replace `text-text-light-muted` with `--al-on-surface-variant`.

### Icon Migration

Swap Lucide `Check` to Material Symbol `check`. Add a new `lock` Material Symbol for the PCI statement.

Remove all Lucide imports from this file.

### ARIA Toggle (Critical)

Add the full ARIA radio pattern to the billing period toggle.

- Add `role="radiogroup"` and `aria-label="Billing period"` on the toggle container.
- Add `role="radio"` and `aria-checked` on each toggle button.

### Motion

Import `useReducedMotion` (currently missing). Wire it to the `whileHover={{ scale: 1.02 }}` animation.

### Currency

Change the price display from `$49/mo` to `£49/mo`.

### PCI Statement

Add a PCI DSS security statement below the CTA. Use the `lock` Material Symbol icon.

### CTA

Set primary CTA text to "Start Free Trial". Set sub-text to "14-day trial · no credit card required".

### Eyebrow

Replace the eyebrow pill with the bare motif.

### Accessibility

Add `aria-label` and `id` to the section element.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/pricing-section.tsx` |

---

## Acceptance Criteria

- Zero ghost tokens remain in the file.
- Zero Lucide imports remain in the file.
- Price displays as £49/mo.
- CTA uses a navy gradient background.
- PCI DSS statement is present with lock icon.
- ARIA `radiogroup`, `radio`, and `aria-checked` are on the toggle.
- `useReducedMotion` is wired to the hover animation.
- Eyebrow uses the bare motif (no pill).
- `aria-label` and `id` are set on the section element.
