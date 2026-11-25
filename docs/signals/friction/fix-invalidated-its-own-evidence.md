# Friction — the F5 fix set the variable that silenced the tests it cited as evidence

**Date**: 2026-11-24. **Feature**: manage-link (UC-9, #164). **Phase**: RE-VERIFY.
**Root cause layer**: LOOP.

## What happened

The #164 VERIFY found F5: two new production guards read `process.env.NODE_ENV === "production"`, which
is true on Vercel Preview as well as production. Five existing unit tests failed at `6b9cdad` and named
the defect, which is strong evidence. The owner chose both halves of the fix:

1. Both guards call `isProductionRuntime()`.
2. `MANAGE_TOKEN_SECRET` stays set on Production, Preview and Development.

The fixing session then recorded: "All five tests pass with no test edited. That is the evidence the fix
matches the intent the repo already held."

The re-verify measured that sentence. Three mutations each restored the defect, including a wholesale
`git checkout 6b9cdad -- src/lib/env.ts`. All 15 env tests and all 16 anchored criteria stayed green.

The cause is half two of the fix. `vitest.config.mts:6` loads `.env.local`, and neither
`src/lib/__tests__/env.test.ts` nor `src/lib/__tests__/instrumentation.test.ts` stubs
`MANAGE_TOKEN_SECRET`. Once the owner set that variable locally, the guards' falsy branch stopped being
reachable in the test run, so the five tests could no longer see the defect they had detected.

## Why it matters

The five tests went green for two reasons at once, and the report attributed the pass to one of them.
The same 15 of 15 appears at `6b9cdad`, before any fix, so the gate did not distinguish fixed from
unfixed. The code is correct. The evidence for it was not.

This is a general shape, not a one-off. Where a fix changes the environment as well as the code, the
environment change can suppress the signal that justified the fix. A green run after such a fix proves
nothing until someone shows the same run red without it.

`src/lib/__tests__/instrumentation.test.ts:4` already states the rule that would have prevented this:
"Every key is stubbed explicitly so the tests do not depend on the contents of a local `.env`." The
wave added an environment variable and did not add it to either stub list.

## Fix for the loop

- When an existing failing test is cited as evidence that a fix works, show it red again. Restore the
  defect, re-run, and record the failure count beside the pass. A pass alone is not discrimination.
- When a slice adds an environment variable, add it to every test file's explicit stub list in the same
  slice. A test that reads an unstubbed variable reports the developer's machine, not the code.
- When a decision's fix has an environment half and a code half, verify the code half with the
  environment half absent. Otherwise the two halves cannot be told apart.

## Related

- Flags F6 and F7, with the three mutations and the present-against-absent table:
  `docs/shaping/manage-link/verify.md`, RE-VERIFY section.
- `docs/context/current-issues.md`, entry "Neither manage-token production guard is pinned by a test".
- `docs/signals/friction/anchored-only-gate-hides-unit-regressions.md` — the same wave, the same shape
  one layer out: behaviour that matters resting on tests no gate runs.
