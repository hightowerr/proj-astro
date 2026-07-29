# Slice 2-7: Migrate Features Carousel (Spec 08)

## Reference

- **Spec:** `08-migrate-features-carousel.md`
- **File:** `src/components/landing/features-carousel.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Ghost Token Migration

Replace all ghost tokens with `--al-*` equivalents.

| Old Ghost Token | New Token |
|---|---|
| `bg-bg-dark-secondary` | `--al-surface-container` |
| `text-text-muted` | `--al-on-surface-variant` |

### Defined Token Migration

Replace all defined tokens with `--al-*` equivalents.

| Old Defined Token | New Token |
|---|---|
| `bg-primary/15` | `--al-primary` at 15% opacity |
| `bg-primary` | `--al-primary` |
| `bg-white/10` | `--al-surface` at 10% opacity |
| `border-white/10` | `--al-outline-variant` |

### Raw Tailwind Migration

Replace all `gray-*`, `teal-*`, `amber-*`, `rose-*` classes in phone mockup screens with `--al-surface-*`, `--al-on-surface-*`, or `--al-status-*` equivalents.

### Icon Migration

Swap Lucide icons to Material Symbols Outlined.

| Lucide | Material Symbol |
|---|---|
| `CalendarDays` | `calendar_month` |
| `Check` | `check` |
| `RefreshCw` | `sync` |
| `ShieldAlert` | `shield` |

Remove all Lucide imports from this file.

### ARIA Tab Pattern (Critical)

Add the full ARIA tab pattern to the tab interface.

- Add `role="tablist"` on the tab container element.
- Add `role="tab"`, `aria-selected`, `aria-controls`, and `id` on each tab button.
- Add `role="tabpanel"`, `id`, and `aria-labelledby` on the content area.

### Motion

Replace the spring physics with a tween transition.

- Remove: `{ type: "spring", stiffness: 300, damping: 30 }`
- Add: `{ duration: 0.3, ease: "easeInOut" }`
- Apply tween to exit animations as well.
- Verify that `useReducedMotion` and `reducedMotionVariants` are applied.

### Content

Render 4 tabs: No-show protection, Deposits, Slot recovery, Calendar.

For the No-show protection tab:

- Checklist includes: "New clients start Neutral until they build history."
- Risk monitor badge: "90-day history"
- Policy text: "Applied once a client has booking history"

### Eyebrow

Replace all eyebrow pills with the bare motif (section eyebrow and per-slide kickers).

### Accessibility

Add `aria-label` to the section element.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/features-carousel.tsx` |

---

## Acceptance Criteria

- Zero ghost tokens remain in the file.
- Zero raw Tailwind palette classes remain in the file.
- Zero Lucide imports remain in the file.
- Four tabs render in the carousel.
- ARIA tab roles (`tablist`, `tab`, `tabpanel`) are present.
- `aria-selected` updates on tab change.
- Spring physics are replaced with tween transitions.
- `useReducedMotion` is wired to all animations.
- Eyebrow kickers use the bare motif (no pill).
- `aria-label` is set on the section element.
