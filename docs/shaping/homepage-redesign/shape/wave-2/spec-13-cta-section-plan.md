# Slice 2-12: Migrate CTA Section (Spec 13)

## Reference

- **Spec:** `13-migrate-cta-section.md`
- **File:** `src/components/landing/cta-section.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Ghost Token Migration

Replace all ghost tokens with `--al-*` equivalents.

| Old Ghost Token | New Token |
|---|---|
| `bg-bg-dark` | `--al-surface` |
| `via-primary-dark/20` | Remove or remap |
| `bg-accent-coral` | Navy gradient |
| `text-bg-dark` | `text-white` |
| `hover:bg-[#F09070]` | Navy hover variant |
| `focus-visible:ring-offset-bg-dark` | `ring-offset` |
| `text-text-muted` | `--al-on-surface-variant` |

### Raw Tailwind Migration (Booking Mockup)

Replace all raw Tailwind palette classes in the booking mockup.

| Old Class | New Token |
|---|---|
| `bg-gray-50` | `--al-surface-container` |
| `text-gray-*` | `--al-on-surface-*` variants |
| `border-gray-200` | `--al-outline-variant` |
| `bg-gray-100` | `--al-surface-container` |
| `green-*` | `--al-status-positive` |
| `bg-white` | `--al-surface` |

### Icon Migration

Swap Lucide icons to Material Symbols Outlined.

| Lucide | Material Symbol |
|---|---|
| `Check` | `check` |
| `CheckCircle` | `check_circle` |

Remove all Lucide imports from this file.

### Motion

Wire `useReducedMotion` to both `whileHover={{ scale: 1.02 }}` animations in the section.

### Copy

- Eyebrow: "Get started today"
- H2: "Your calendar deserves to stay full"
- Primary CTA: "Start Free Trial"
- Secondary CTA: "See How It Works" (links to `#how-it-works`)

### Eyebrow

Replace the eyebrow pill with the bare motif.

### Accessibility

Add `aria-label` and `id` to the section element.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/cta-section.tsx` |

---

## Acceptance Criteria

- Zero ghost tokens remain in the file.
- Zero raw Tailwind palette classes remain in the file.
- Zero Lucide imports remain in the file.
- CTA buttons use a navy gradient background.
- `useReducedMotion` is wired to both hover animations.
- Eyebrow uses the bare motif (no pill).
- `aria-label` and `id` are set on the section element.
