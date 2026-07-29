# Slice 2-6: Replace Feature Section (Spec 07)

## Reference

- **Spec:** `07-migrate-feature-section.md`
- **Files:**
  - DELETE `src/components/landing/feature-section.tsx`
  - CREATE `src/components/landing/integration-bar.tsx`
  - CREATE `src/components/landing/three-protections.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Pre-flight Check

Grep for `FeatureSection` across `src/` to verify no other pages import the component. Confirm all consumers are inside `page.tsx` (removed in Slice 2-3).

### Delete Old Component

Delete `src/components/landing/feature-section.tsx`.

### Create Integration Bar

Create `src/components/landing/integration-bar.tsx` as a static server component.

- Label: "Works with"
- Render 3 items with Material Symbols icons:

| Icon | Title | Description |
|---|---|---|
| `calendar_month` | Google Calendar | Two-way sync |
| `payments` | Stripe | PCI-compliant deposits |
| `sms` | SMS | Confirmations & offers |

- Trailing text: "Connected in one click during setup."
- Use a light surface background and full-width layout.
- Use only `--al-*` tokens. Use only Material Symbols icons.
- Add `aria-label` to the section element.

### Create Three Protections

Create `src/components/landing/three-protections.tsx`.

- Layout: Unsplash photo (Guilherme Petri) on the left half, text on the right half.
- Eyebrow: "Why it works" (bare motif).
- H2: "Three protections, working together"
- Sub text below the heading.
- Render 3 items with Material Symbols icons:

| Icon | Title | Description |
|---|---|---|
| `shield` | Clients are scored | (description per prototype) |
| `payments` | Deposits are held | (description per prototype) |
| `autorenew` | Gaps are re-sold | (description per prototype) |

- Include a photo credit line with Unsplash attribution links.
- Add `aria-hidden="true"` to the photo element.
- Use only `--al-*` tokens. Use only Material Symbols icons.
- Add `aria-label` to the section element.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Delete | `src/components/landing/feature-section.tsx` |
| Create | `src/components/landing/integration-bar.tsx` |
| Create | `src/components/landing/three-protections.tsx` |

---

## Acceptance Criteria

- Old `feature-section.tsx` is deleted from the codebase.
- `integration-bar.tsx` is created with 3 items.
- `three-protections.tsx` is created with photo and 3 items.
- All text matches the prototype copy exactly.
- "Why it works" eyebrow uses the bare motif (no pill).
- Photo credit line is present with attribution links.
- `aria-label` is set on both new section elements.
- Zero ghost tokens exist in either new file.
