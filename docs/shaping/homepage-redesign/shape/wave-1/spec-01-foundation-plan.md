# Slice 1-1: Remove Deep Ledger Tokens (Spec 01)

**Spec:** [01-remove-deep-ledger-tokens.md](../../specs/01-remove-deep-ledger-tokens.md)
**File:** `src/app/globals.css`
**Dependencies:** None — first slice in the feature

---

## What to do

1. Delete the entire `DEFERRED — Landing page redesign` comment block and all 14 `--color-*` token definitions from the `@theme inline` block (lines ~8-32).
2. Add a `@media (prefers-reduced-motion: reduce)` rule that disables the `float` keyframe animation.

## Tokens to remove

Remove these 14 tokens and the surrounding comment block:

```
--color-surface-base, --color-surface-raised,
--color-text-primary, --color-text-secondary, --color-text-tertiary,
--color-text-inverse, --color-text-light-muted,
--color-brand, --color-brand-hover, --color-brand-dim,
--color-brand-subtle, --color-brand-border, --color-brand-glow,
--color-border-hairline, --color-border-default
```

## Rule to add

```css
@media (prefers-reduced-motion: reduce) {
  .animate-float { animation: none; }
}
```

Place after the existing keyframe definitions.

## Files to modify

- `src/app/globals.css` — remove tokens, add motion rule

## Acceptance criteria

1. Zero `--color-*` tokens remain in globals.css.
2. The `DEFERRED` comment block is removed.
3. A `@media (prefers-reduced-motion: reduce)` rule exists for the `float` keyframe.
4. App dashboard and booking pages render unchanged (they use `--al-*` tokens only).
5. The landing page breaks visually — this is expected and fixed by wave 2.
