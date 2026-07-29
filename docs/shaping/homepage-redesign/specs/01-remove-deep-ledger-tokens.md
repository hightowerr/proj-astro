# Spec 01: Remove Deep Ledger Tokens from globals.css

**Status:** Not started
**Dependencies:** None — foundation spec, must ship first
**Files:** `src/app/globals.css`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Remove all 14 `--color-*` Deep Ledger custom properties from the `@theme inline` block (lines 8–32), plus the `DEFERRED — Landing page redesign` comment. Add a `@media (prefers-reduced-motion: reduce)` rule to disable the `float` keyframe (6s infinite) that currently runs unconditionally.

## Tokens to remove

| Token | Value |
|-------|-------|
| `--color-surface-base` | `#0e1420` |
| `--color-surface-raised` | `#161e2c` |
| `--color-text-primary` | `#edf2f7` |
| `--color-text-secondary` | `#8aa2bc` |
| `--color-text-tertiary` | `#485f74` |
| `--color-text-inverse` | `#070a0f` |
| `--color-text-light-muted` | `#8aa2bc` |
| `--color-brand` | `#3dd4c8` |
| `--color-brand-hover` | `#2abfb3` |
| `--color-brand-dim` | `#1a9990` |
| `--color-brand-subtle` | `rgba(61,212,200,0.08)` |
| `--color-brand-border` | `rgba(61,212,200,0.22)` |
| `--color-brand-glow` | `rgba(61,212,200,0.14)` |
| `--color-border-hairline` | `rgba(255,255,255,0.04)` |
| `--color-border-default` | `rgba(255,255,255,0.11)` |

## Add

```css
@media (prefers-reduced-motion: reduce) {
  .animate-float { animation: none; }
}
```

## Acceptance criteria

- [ ] 0 `--color-*` tokens remain in `globals.css`
- [ ] `DEFERRED` comment block removed
- [ ] `@media (prefers-reduced-motion: reduce)` rule exists for `float` keyframe
- [ ] App dashboard/booking pages render unchanged (they use `--al-*` tokens only)
- [ ] Landing page will break — expected, fixed by specs 02–08
