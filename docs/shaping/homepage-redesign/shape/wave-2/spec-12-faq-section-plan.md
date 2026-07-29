# Slice 2-11: Migrate FAQ Section (Spec 12)

## Reference

- **Spec:** `12-migrate-faq-section.md`
- **File:** `src/components/landing/faq-section.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Ghost Token Migration

Replace all ghost tokens with `--al-*` equivalents.

| Old Ghost Token | New Token |
|---|---|
| `bg-bg-dark-secondary` | `--al-surface-container` |
| `text-text-muted` | `--al-on-surface-variant` |
| `text-text-light-muted` | `--al-on-surface-variant` |
| `divide-white/10` | `divide-[var(--al-outline-variant)]` |
| `text-white` | `--al-on-surface` |

### Icon Migration

Swap Lucide `ChevronDown` to Material Symbol `expand_more`.

Remove all Lucide imports from this file.

### ARIA Heading Structure (Moderate)

Wrap each FAQ button in an `<h3>` element. Preserve the existing `aria-expanded` and `aria-controls` attributes on each button.

### Motion

Wire `reducedMotion` to the chevron rotation animation (`animate={{ rotate: isOpen ? 180 : 0 }}`).

### Eyebrow

Replace the eyebrow pill with the bare motif.

### Accessibility

Add `aria-label` to the section element. The section already has `id="faq"`.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/faq-section.tsx` |

---

## Acceptance Criteria

- Zero ghost tokens remain in the file.
- Zero Lucide imports remain in the file.
- FAQ buttons are wrapped in `<h3>` elements.
- `aria-expanded` and `aria-controls` are preserved on each button.
- Chevron rotation respects `useReducedMotion`.
- Eyebrow uses the bare motif (no pill).
- `aria-label` is set on the section element.
