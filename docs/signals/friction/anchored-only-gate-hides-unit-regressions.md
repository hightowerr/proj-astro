# Friction — the wave test gate runs `tests/anchored` alone, so unit regressions pass unseen

**Date**: 2026-11-21. **Feature**: manage-link (UC-9, #164). **Phase**: VERIFY.
**Root cause layer**: LOOP.

## What happened

The loop's per-slice test gate is `pnpm test:anchored`, which runs `tests/anchored` only. The
manage-link wave ran it and reported 105 of 105 across 13 files. The gate was honest, and it was green.

VERIFY then ran the unit tests for the three routes the wave modified:

```
pnpm vitest run src/app/api/bookings/create/route.test.ts \
  src/app/api/appointments/route.test.ts \
  "src/app/api/bookings/[bookingId]/route.test.ts" \
  src/lib/__tests__/manage-tokens.test.ts
```

Four tests failed. A `master` worktree ran the same four files and failed one, which pre-exists. Three
failures are new, and all three are one cause: the wave repointed the routes to `ensureManageToken` and
left their `vi.mock` factories stubbing `createManageToken` alone.

## Why it matters

Vitest's `include` covers `src/**/*.test.ts` as well as `tests/anchored`, so more than 300 unit tests
exist and no wave gate runs them. A wave can break any of them and show three green gates.

The escape is quiet in a particular way. The anchored test exercised the real module, so AC-86 proved
the resume route correct while the route's own unit test failed. Correct code and a red suite looked
identical to a gate that never ran.

The cost here was small, because the failures are mock staleness rather than route defects. The gate
gives no way to know that in advance.

## Fix for the loop

Rule 7 names `pnpm check` plus the blocklist grep after every slice. It should also name a test command
that covers the files the slice touched, not the anchored directory alone. Two shapes work:

- Run `pnpm vitest run` over the unit tests beside each path in the plan's Files-to-modify table.
- Run the whole suite once per wave, and record the `master` baseline beside it, because this repo
  already carries at least one pre-existing unit failure.

The second shape needs the baseline. Without it a verifier cannot separate a wave's regressions from
the failures it inherited, which is the comparison this run had to build by hand in a throwaway
worktree.

## Related

- Flags F1 and F3, with the failing test names and the `master` comparison:
  `docs/shaping/manage-link/verify.md`.
- `docs/context/current-issues.md`, entry "Three route unit tests fail on `feat/164-manage-link`".
