# Friction — the verify prompt's discrimination method cannot work on a committed fix

**Date**: 2026-10-23. **Feature**: booking-error-banner (UC-6, #84). **Phase**: VERIFY.
**Root cause layer**: LOOP.

## What happened

The verify prompt told the verifier to prove the criteria discriminate by stashing the component change:

```
git stash push src/components/booking/booking-form.tsx
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx
git stash pop
```

The fix was committed in `4f8bc09`, not held in the working tree. The command returned
`No local changes to save`. The suite then ran against the fixed component and passed 6 of 6.

## Why it matters

The result reads as "every criterion passes without the fix", which means "all six criteria are vacuous and
the slice is untested". That is the opposite of the truth. A verifier who trusted the instruction would have
reported a false FAIL, and the three genuinely discriminating criteria would have been rewritten for no
reason.

The prompt also warned the verifier to treat the implementer's claim as a claim to falsify. That warning
pointed attention at the right place, and the broken method pointed the evidence the wrong way.

## What the verifier did instead

```
git checkout 4f8bc09^ -- src/components/booking/booking-form.tsx
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx
git checkout HEAD -- src/components/booking/booking-form.tsx
```

Result: `Tests 3 failed | 3 passed (6)`. AC-39, AC-41 and AC-43 fail pre-fix, one per defect. AC-40, AC-42
and AC-44 pass against both versions, as the implementer described. The tree was restored byte-identical and
re-tested at 45/45.

## Fix for the loop

A verify prompt states the discrimination method from the slice's delivery shape:

- Work committed on a branch: `git checkout <fix-commit>^ -- <path>`, then restore with
  `git checkout HEAD -- <path>` and confirm the restore.
- Work left in the working tree: `git stash push <path>`, then `git stash pop`.

The prompt author knows which shape applies, because the same session wrote the commit. The prompt should
also require the verifier to confirm the revert took effect before reading the result, so a no-op cannot pass
as evidence.

## Related

- Second flag from the same run: `-t "AC-39"` and `-t "AC-44"` match the describe block name
  `UC-6 booking error banner (AC-39 to AC-44)`, so both commands run all six tests rather than one. A
  describe block should not carry AC identifiers when criteria are selected with `-t`.
- Verdict and full evidence: `docs/shaping/booking-error-banner/verify.md`.
