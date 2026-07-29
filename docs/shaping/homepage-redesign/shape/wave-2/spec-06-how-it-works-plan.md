# Slice 2-5: Migrate How It Works (Spec 06)

## Reference

- **Spec:** `06-migrate-how-it-works.md`
- **File:** `src/components/landing/how-it-works.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Ghost Token Migration

Replace all ghost tokens with `--al-*` equivalents.

| Old Ghost Token | New Token |
|---|---|
| `bg-bg-dark-secondary` | `--al-surface-container` |
| `bg-bg-dark` | `--al-surface` |
| `text-text-muted` | `--al-on-surface-variant` |
| `text-white` | `--al-on-surface` |
| `border-white/5` | `--al-outline-variant` |

### Icon Migration

Swap Lucide icons to Material Symbols Outlined.

| Lucide | Material Symbol |
|---|---|
| `BookOpen` | `menu_book` |
| `RefreshCw` | `sync` |
| `ShieldCheck` | `verified_user` |

Remove all Lucide imports from this file.

### Eyebrow

Replace the eyebrow pill with the bare motif.

### Motion

Motion is already compliant (0.5s duration, `useReducedMotion` at L39). Make no changes to motion code.

### Accessibility

Add `aria-label` to the section element. The section already has `id="how-it-works"`.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/how-it-works.tsx` |

---

## Acceptance Criteria

- Zero ghost tokens remain in the file.
- Zero Lucide imports remain in the file.
- Eyebrow uses the bare motif (no pill).
- `aria-label` is added to the section element.
- Motion code is unchanged from the current implementation.
