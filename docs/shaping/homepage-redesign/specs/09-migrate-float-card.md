# Spec 09: Deprecate Float Card

**Status:** Not started
**Dependencies:** Spec 07 (feature deep-dives removed)
**Files:** `src/components/landing/float-card.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

The v2 prototype removes the 3 feature deep-dive sections that contained float cards (overlaid stat badges on stock photos — "90 days of history scored", "30 min offer window"). These sections are replaced by the "Three Protections" summary (Spec 07).

The `float-card.tsx` component is no longer rendered in the v2 page structure.

## Action

1. Verify no other pages import `float-card.tsx` (grep for `FloatCard` and `float-card` across `src/`).
2. If no other consumers: **delete** `float-card.tsx`.
3. If other consumers exist: apply the original token migration (see below) but do not block on this spec.

## Original token remapping (only if component is retained)

- `bg-bg-dark-secondary/90` (L23) → `--al-surface-container` with opacity
- `text-text-light-muted` (L27) → `--al-on-surface-variant`
- `border-white/10` (L23) → `--al-outline-variant`
- `text-white` (L26) → `--al-on-surface`
- Add `aria-hidden="true"` if retained.

## Acceptance criteria

- [ ] `FloatCard` grep returns 0 imports outside of deleted feature sections
- [ ] `float-card.tsx` deleted (or migrated if retained)
- [ ] No orphan references to `FloatCard` in the codebase
