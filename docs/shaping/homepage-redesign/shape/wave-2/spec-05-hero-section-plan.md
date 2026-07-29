# Slice 2-4: Migrate Hero Section (Spec 05)

## Reference

- **Spec:** `05-migrate-hero-section.md`
- **File:** `src/components/landing/hero-section.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Ghost Token Migration

Replace all ghost tokens with `--al-*` equivalents.

| Old Ghost Token | New Token |
|---|---|
| `bg-bg-dark` | `--al-surface` |
| `text-text-muted` | `--al-on-surface-variant` |
| `bg-accent-coral` | Navy gradient |
| `hover:bg-[#F09070]` | Navy hover variant |
| `focus-visible:ring-offset-bg-dark` | `ring-offset-[var(--al-surface)]` |

### Defined Token Migration

Replace `text-text-light-muted` with `--al-on-surface-variant`.

### Raw Tailwind Migration

Replace all `gray-*`, `teal-*`, `amber-*`, `rose-*` classes with `--al-surface-*`, `--al-on-surface-*`, or `--al-status-*` equivalents.

### Eyebrow

Replace the eyebrow pill with the bare motif: 10px / 800 weight / 0.2em letter-spacing / uppercase. Apply `text-[var(--al-on-surface-variant)]` at `opacity-55`.

Update eyebrow text to: "For service businesses that run on appointments".

### Hero Photo

Add the Blake Wisz / Unsplash hero photo. Include a credit line with attribution links.

### Dashboard Mockup

Update the dashboard mockup to show 4 cross-vertical services:

- Balayage refresh
- Boiler service
- EICR inspection
- Mobile valet (full)

Display stats: Booked 4/8, Revenue £462, At risk 1.

### CTA

Replace the coral CTA with a navy gradient button.

- Primary: "Start Free Trial"
- Secondary: "See How It Works" (links to `#how-it-works`)

### Trust Badges

Render two badges: "14 days / Free trial" and "No card / To start".

### Motion

Wire `useReducedMotion` to all `motion.*` hover animations.

### Accessibility

Add `aria-label` to the section element. Add `aria-hidden="true"` to the stock photo.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/hero-section.tsx` |

---

## Acceptance Criteria

- Zero ghost tokens remain in the file.
- Zero raw Tailwind palette classes remain in the file.
- CTA buttons use a navy gradient background.
- Eyebrow uses the bare motif (no pill).
- Dashboard mockup shows cross-vertical services.
- Photo credit line is present and links to Unsplash.
- `useReducedMotion` is wired to all hover animations.
- `aria-label` is set on the section element.
