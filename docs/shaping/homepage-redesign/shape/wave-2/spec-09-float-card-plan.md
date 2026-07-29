# Slice 2-8: Migrate Float Card (Spec 09)

## Reference

- **Spec:** `09-migrate-float-card.md`
- **File:** `src/components/landing/float-card.tsx`
- **Depends on:** Slice 2-6 (feature-section deleted)

---

## What to Do

### Pre-flight Check

Grep for `FloatCard` and `float-card` across `src/` to find all consumers.

### If No Consumers Exist

Delete `float-card.tsx`. This is the expected path after Slice 2-6 removes `feature-section.tsx`.

### If Consumers Exist (Fallback)

Apply token migration to the file instead of deleting it.

| Old Token | New Token |
|---|---|
| `bg-bg-dark-secondary/90` | `--al-surface-container` |
| `text-text-light-muted` | `--al-on-surface-variant` |
| `border-white/10` | `--al-outline-variant` |
| `text-white` | `--al-on-surface` |

Add `aria-hidden="true"` to the root element.

---

## Files to Create / Modify

| Action | Path |
|---|---|
| Delete (expected) | `src/components/landing/float-card.tsx` |

---

## Acceptance Criteria

- `FloatCard` grep returns zero imports outside deleted feature sections.
- `float-card.tsx` is deleted from the codebase.
- No orphan references to `FloatCard` exist in any source file.
