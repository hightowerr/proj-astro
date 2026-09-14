# Friction: noUncheckedIndexedAccess breaks mock.calls[0][0] in tests

- Date: 2026-09-13
- Spec: resend-emails / auth-emails slice (specs 05, 06)
- Description: `tsconfig` sets `noUncheckedIndexedAccess`, so `mock.calls[0][0]` fails `tsc` with TS2532 in new test files.
- Root cause: CODEBASE
- Suggested fix: Add a typed `firstCall(mock)` helper under `src/lib/__tests__/` and reference it from code-standards for new tests.
- Note: `email.test.ts` hides the problem by only using `toHaveBeenCalledWith`, so the reference test did not show the pattern.
