# Spec 10: Migrate Phone Mockup to Atelier Light

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/phone-mockup.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace raw Tailwind gray palette on the phone frame. Mark as decorative for accessibility. This is a shared wrapper used by hero-section and features-carousel phone screens.

## Token remapping

- `border-gray-800` (L12) → `--al-outline` or navy border
- `bg-gray-900` (L12, L13) → `--al-surface` inverse or navy
- `bg-white` (L14) → stays or `--al-surface`

## ARIA

Add `aria-hidden="true"` and `role="presentation"` — the phone mockup is purely decorative chrome.

## Acceptance criteria

- [ ] 0 raw Tailwind gray classes
- [ ] `aria-hidden="true"` and `role="presentation"` added
- [ ] Phone frame renders correctly with new tokens
