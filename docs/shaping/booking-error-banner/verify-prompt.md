# VERIFY prompt — booking error banner (UC-6, #84)

Run this in a **fresh session**. You did not implement this slice. Verify it independently.
Do not fix anything. Record exit codes as the evidence, then write the verdict.

## Setup

1. Check out the branch under review: `fix/84-booking-error-banner` (cut from `origin/master` at 6e02f26,
   2 commits, no PR).
2. `pnpm install` if needed.
3. No database is required. Every criterion runs in jsdom with `fetch` and `next/navigation` mocked.

## Spec

Read `docs/use-cases/UC-6-booking-error-banner.md`. Behaviour under test: the booking form reports that a
slot is needed only while no slot is selected, and shows guidance beneath a message only when that message
carries guidance. A taken-slot conflict keeps its pick-another guidance. Submit, conflict, payment and
resume behaviour do not change (BR-6).

Read the shaping doc's findings S1 to S6 **after** you have formed your own view of the component. The
issue #84 text proposes a cause that SHAPE rejected; do not let either account substitute for reading
`src/components/booking/booking-form.tsx` yourself.

## Acceptance criteria — the exit code is the evidence

Each command must exit 0. Run each one and record the code.

| AC | Command |
|----|---------|
| AC-39 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-39"` |
| AC-40 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-40"` |
| AC-41 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-41"` |
| AC-42 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-42"` |
| AC-43 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-43"` |
| AC-44 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-44"` |

## Gates

- `pnpm check` — expect 0 errors. Two pre-existing import-order warnings, in
  `src/app/app/settings/services/actions.ts` and `src/lib/messages.ts`, are not from this slice.
- `pnpm blocklist` — expect pass. Leave `BASE` unset; a stray `BASE` in the shell exits 2, which means the
  gate could not run, not that it found blocked lines.
- `pnpm test:anchored` — expect 45/45 across 7 files. 39 of those predate this slice; a drop is a regression.

## Adversarial checks

**1. Do the criteria discriminate?** Six green tests prove nothing if they would pass without the fix.
Stash the component change and re-run the suite:

```
git stash push src/components/booking/booking-form.tsx
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx
git stash pop
```

The implementer claims AC-39, AC-41 and AC-43 fail there — one per defect — and that AC-40, AC-42 and
AC-44 pass on both old and new code as deliberate BR-6 regression guards. **Treat that as a claim to
falsify, not a result to confirm.** If a criterion the implementer called discriminating passes pre-fix, it
is vacuous and the slice is under-covered; say so.

**2. Is the slot message reachable as stored state?** `grep -n "select a time slot" src/` must return
exactly one hit, the `SLOT_REQUIRED` constant. A second `setError` carrying that message anywhere would
reintroduce the defect behind a passing suite.

**3. Does the conflict still beat the derived message?** A 409 clears `selectedSlot`, so both the stored
conflict error and the derived slot-required condition are true at once. Confirm the stored error wins in
`bannerError`, and that AC-42 asserts the slot-required text is *absent*. Precedence the other way would
tell a customer to select a slot when the real problem is that someone took theirs.

**4. Is the guidance confined to the conflict?** `grep -n "select a different time slot" src/` must return
exactly one hit, inside the 409 branch. Confirm the six remaining `setError` sites — around lines 620, 658,
674, 850, 900, 918 — set no `hint`, so payment, resume and creation failures render no slot advice.

**5. Was BR-6 actually held?** `git show 4f8bc09 -- src/components/booking/booking-form.tsx` and read the
whole diff. Expect eight edits and nothing else: no change to the availability effect or its dependency
list, no `logBookingDiagnostic` call added, moved or removed (D3 was "keep all"), and no change to
`handleBookAgain` or `handleCancelBooking`, which already cleared the error.

**6. Hallucinated dependencies.** Confirm `@testing-library/react`, `@testing-library/jest-dom` and `jsdom`
are real dependencies in `package.json`, and that the test mocks only `next/navigation` and `global.fetch`.
Any mock of `@stripe/*` would mean the module-scope Stripe import broke jsdom — the implementer reports it
did not. A hallucinated symbol or dependency is a FAIL, not a flag.

## Human check — browser

Every criterion above is jsdom. #84 was reported from a real browser, so confirm the fix there.

Local needs a seeded shop with availability (`pnpm dev`, then `/book/<slug>`). If no bookable local shop
exists, deploy the branch to a preview and use that; if neither is available, record TC1 to TC3 as BLOCKED
rather than inferring them from the unit tests.

| # | Check | Expected |
|---|-------|----------|
| TC1 | Click **Confirm booking** with no slot selected, then click a time slot. Do **not** click Confirm again. | The banner appears on the first click and disappears the moment the slot is selected. This is the exact screen from the issue; before the fix the banner stayed. |
| TC2 | Click **Confirm booking** with no slot selected, then change the date. | The banner disappears. |
| TC3 | Select a slot and complete a booking. | The booking confirms, as before. |

TC1 is the one that matters. Read the screen without clicking Confirm a second time — a second click clears
the error on its own (`handleSubmit` calls `setError(null)` first), which is why four Playwright variants in
September could not reproduce the bug.

## Verdict

Write `docs/shaping/booking-error-banner/verify.md`: PASS / PASS WITH FLAGS / FAIL, each AC's exit code,
the three gate results, the six adversarial findings, the browser outcomes (or BLOCKED with the reason),
and any trajectory flags. Then update the loop contract and append a work-log entry.

A behaviour deviation on a spec-anchored slice is a decision owed: stop, log it to
`docs/context/current-issues.md`, and ask. Flag any hallucinated dependency as a FAIL.
