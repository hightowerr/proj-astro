# Slice 2-2: Migrate Site Footer (Spec 03)

## Reference

- **Spec:** `03-migrate-site-footer.md`
- **File:** `src/components/site-footer.tsx`
- **Depends on:** Wave 1 (design-token foundation)

---

## What to Do

### Token Migration

Replace 5 `var(--color-*)` references with `--al-*` equivalents.

| Old Token | New Token |
|---|---|
| `var(--color-surface-base)` | `var(--al-surface)` |
| `var(--color-border-default)` | `var(--al-outline)` |
| `var(--color-text-primary)` | `var(--al-on-surface)` |
| `var(--color-text-tertiary)` | `var(--al-on-surface-variant)` at reduced opacity |
| `var(--color-text-secondary)` | `var(--al-on-surface-variant)` |
| `hover:text-[var(--color-text-primary)]` | `hover:text-[var(--al-on-surface)]` |

### New Footer Links

Add 3 new links with placeholder `#` hrefs: "Privacy Policy", "Terms of Service", "Contact".

### Full Navigation

Render all 7 footer nav links in this order:

1. "How It Works"
2. "Features"
3. "Pricing"
4. "FAQ"
5. "Privacy Policy"
6. "Terms of Service"
7. "Contact"

### Copyright

Set copyright text to: "(c) 2026 ShowUp. All rights reserved."

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Modify | `src/components/site-footer.tsx` |

---

## Acceptance Criteria

- Zero `var(--color-*)` references remain in the file.
- Footer renders on `--al-surface` background.
- Seven footer nav links are present in the DOM.
- Dead links with `#` hrefs are preserved unchanged.
