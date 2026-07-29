# Slice 2-9: Migrate Phone Mockup (Spec 10)

## Reference

- **Spec:** `10-migrate-phone-mockup.md`
- **File:** `src/components/landing/phone-mockup.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Raw Tailwind Migration

Replace all raw Tailwind gray classes with `--al-*` equivalents.

| Old Class | New Token |
|---|---|
| `border-gray-800` | `--al-outline` or navy border |
| `bg-gray-900` | `--al-surface` inverse or navy |
| `bg-white` | Keep as-is or use `--al-surface` |

### Accessibility

Add `aria-hidden="true"` and `role="presentation"` to the phone frame element. The phone mockup is decorative chrome.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/landing/phone-mockup.tsx` |

---

## Acceptance Criteria

- Zero raw Tailwind gray classes remain in the file.
- `aria-hidden="true"` is added to the phone frame.
- `role="presentation"` is added to the phone frame.
- Phone frame renders correctly after token swap.
