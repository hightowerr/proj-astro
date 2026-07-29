# Slice 2-3: Migrate Page Assembler (Spec 04)

## Reference

- **Spec:** `04-migrate-page-assembler.md`
- **File:** `src/app/page.tsx`
- **Depends on:** Wave 1 (design-token foundation) + Slice 2-6 (new components)

---

## What to Do

### Token Migration

Replace the `bg-bg-dark` ghost token with the `--al-surface` equivalent.

### Fix Nested Main

Ensure exactly one `<main>` element exists in the rendered DOM. Assign `id="main-content"` to that element for the skip link target.

### Remove Old Sections

Delete all 3 `FeatureSection` instances and their stock photo URL props from the page.

### Add New Components

Import and render `IntegrationBar` between hero and how-it-works. Import and render `ThreeProtections` between how-it-works and features-carousel.

### Section Order

Render sections in this order:

1. Hero
2. Integration Bar
3. How It Works
4. Three Protections
5. Features Tabs
6. Pricing
7. FAQ
8. CTA

### Stock Photos

- Hero section uses Blake Wisz (Unsplash) per ADR-0002.
- Three Protections section uses Guilherme Petri (Unsplash) per ADR-0002.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/app/page.tsx` |

---

## Acceptance Criteria

- Zero ghost token references remain in the file.
- Exactly one `<main>` element exists in the rendered DOM.
- The `id="main-content"` attribute is present on `<main>`.
- Eight content sections render in the correct order.
- All old `FeatureSection` instances are removed.
- `IntegrationBar` and `ThreeProtections` are wired into the page.
