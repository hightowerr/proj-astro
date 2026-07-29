# Spec 03: Migrate Site Footer to Atelier Light

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/site-footer.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace all `var(--color-*)` inline style references with `--al-*` equivalents. No icon or motion changes needed — footer has neither.

## Token remapping

| Deep Ledger `var()` | Atelier Light replacement |
|---------------------|--------------------------|
| `var(--color-surface-base)` | `var(--al-surface)` |
| `var(--color-border-default)` | `var(--al-outline)` |
| `var(--color-text-primary)` | `var(--al-on-surface)` |
| `var(--color-text-tertiary)` | `var(--al-on-surface-variant)` at reduced opacity |
| `var(--color-text-secondary)` | `var(--al-on-surface-variant)` |

Also fix: `hover:text-[var(--color-text-primary)]` → `hover:text-[var(--al-on-surface)]`

## Content from prototype

### Logo
`dashboard_customize` Material Symbol icon + "ShowUp" text. Matches header logo.

### Footer links
The v2 prototype adds 3 new links. Full nav: "How It Works", "Features", "Pricing", "FAQ", "Privacy Policy", "Terms of Service", "Contact". Copyright: "© 2026 ShowUp. All rights reserved."

`Privacy Policy`, `Terms of Service`, `Contact` links stay as placeholder `#` hrefs (separate work item per grilling decision). Do not remove or downgrade.

## Acceptance criteria

- [ ] 0 `var(--color-*)` references remain
- [ ] Footer renders on `--al-surface` background
- [ ] 7 footer nav links present (4 section anchors + 3 placeholder)
- [ ] Dead links preserved unchanged
- [ ] No ARIA regressions
