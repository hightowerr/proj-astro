# VERIFY prompt — booking error banner (UC-6, #84)

Run this in a **fresh session**. You did not implement this slice. Verify it independently.
Do not fix anything. Record exit codes as the evidence, then write the verdict.

## Setup

1. Check out the branch under review: `fix/84-booking-error-banner` (cut from `origin/master` at 6e02f26,
   6 commits, no PR). V1 is `4f8bc09`, V2 is `ef16ee9`; the rest are loop documents.
2. `pnpm install` if needed.
   **Read `verify.md` first.** V1 failed VERIFY on 2026-10-23 on coverage. V2 closes that finding, so you
   are verifying both slices together: AC-39 to AC-46.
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
| AC-45 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-45"` |
| AC-46 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-46"` |

Each command must select **one** test: expect `1 passed | 7 skipped`. A run that reports 8 passed means the
`-t` filter matched the describe block, and that criterion's exit code proves nothing on its own. V1 shipped
that defect; V2 renamed the block to fix it, so check the counts rather than trusting the rename.

## Gates

- `pnpm check` — expect 0 errors. Two pre-existing import-order warnings, in
  `src/app/app/settings/services/actions.ts` and `src/lib/messages.ts`, are not from this slice.
- `pnpm blocklist` — expect pass. Leave `BASE` unset; a stray `BASE` in the shell exits 2, which means the
  gate could not run, not that it found blocked lines.
- `pnpm test:anchored` — expect 47/47 across 7 files. 39 of those predate this slice; a drop is a regression.
- `pnpm check` must report no `react-hooks/exhaustive-deps` warning. V2 added `clearSlotSelection` to the
  availability effect's dependency list; if that function were not stable the effect would re-run every
  render.

## Adversarial checks

**1. Do the criteria discriminate?** Eight green tests prove nothing if they would pass without the fix.

The fix is **committed**, not sitting in the working tree, so `git stash` finds nothing to save and the
suite then runs against the fixed code and passes — which reads as "every criterion is vacuous". Revert by
ref instead:

```
cp src/components/booking/booking-form.tsx /tmp/booking-form.under-test.tsx
git checkout 4f8bc09^ -- src/components/booking/booking-form.tsx   # pre-V1
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx
git checkout 4f8bc09 -- src/components/booking/booking-form.tsx     # V1 only
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-45"
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-46"
cp /tmp/booking-form.under-test.tsx src/components/booking/booking-form.tsx
```

Confirm the tree is byte-identical afterwards (`git diff --stat`) and re-run the full suite.

The implementer claims: against pre-V1, AC-39, AC-41 and AC-43 fail — one per defect — while AC-40, AC-42
and AC-44 pass on both as deliberate BR-6 regression guards. Against V1, AC-45 and AC-46 fail, because V1
left `submitAttempted` latched. **Treat all of that as a claim to falsify, not a result to confirm.** If a
criterion the implementer called discriminating passes against the code it is supposed to indict, it is
vacuous and the slice is under-covered; say so. The last verifier found exactly that class of gap.

**2. Is the slot message reachable as stored state?** `grep -n "select a time slot" src/` must return
exactly one hit, the `SLOT_REQUIRED` constant. A second `setError` carrying that message anywhere would
reintroduce the defect behind a passing suite.

**3. Does the conflict still beat the derived message?** A 409 clears `selectedSlot`, so both the stored
conflict error and the derived slot-required condition are true at once. Confirm the stored error wins in
`bannerError`, and that AC-42 asserts the slot-required text is *absent*. Precedence the other way would
tell a customer to select a slot when the real problem is that someone took theirs.

**4. Is the guidance confined to the conflict?** `grep -n "select a different time slot" src/` must return
exactly one hit, inside the 409 branch (line 860 after V2). Confirm the six remaining `setError` sites — 651,
689, 705, 882, 932 and 950 after V2 — set no `hint`, so payment, resume and creation failures render no slot
advice. Find them with `grep -n "setError({" src/components/booking/booking-form.tsx` rather than trusting
these numbers; they moved once already between V1 and V2.

**5. Was BR-6 actually held?** Read both diffs:
`git show 4f8bc09 -- src/components/booking/booking-form.tsx` (V1) and
`git show ef16ee9 -- src/components/booking/booking-form.tsx` (V2). V1 should be eight
edits and nothing else: no change to the availability effect or its dependency
list, no `logBookingDiagnostic` call added, moved or removed (D3 was "keep all"), and no change to
`handleBookAgain` or `handleCancelBooking`, which already cleared the error. V2 should add `useCallback` to
the `react` import, add `clearSlotSelection` and its effect dependency, route four clearing sites through it,
and add one line to the date `onChange` — nothing else. Note that V2 touches `handleCancelBooking`, which D4
did not name; the drift audit flags it as a PLAN evolution, and you should judge whether a criterion is owed
for the cancel path.

**5b. Can the attempt flag still latch? (V2)** This is where V1 failed, so press on it. `grep -n
"setSubmitAttempted\|setSelectedSlot(null)" src/components/booking/booking-form.tsx`. Every site that
clears the selection must go through `clearSlotSelection`; a bare `setSelectedSlot(null)` anywhere is the
V1 defect returning. Then ask whether any path reaches `submitAttempted === true` with no slot selected on
a form the customer has not just confirmed — resume, cancel, service change, a 409 followed by a date
change. If you find one, it is a BR-7 finding whether or not a criterion covers it.

**6. Hallucinated dependencies.** Confirm `@testing-library/react`, `@testing-library/jest-dom` and `jsdom`
are real dependencies in `package.json`, and that the test mocks only `next/navigation` and `global.fetch`.
Any mock of `@stripe/*` would mean the module-scope Stripe import broke jsdom — the implementer reports it
did not. A hallucinated symbol or dependency is a FAIL, not a flag.

## Human check — browser

Every criterion above is jsdom. #84 was reported from a real browser, so confirm the fix there.

Local needs a seeded shop with availability (`pnpm dev`, then `/book/<slug>`). The last verifier found both
resolving shops (`trimz`, `kicksnare`) fail `isBookingBlocked`, so the form never mounts, and declined to
write to live Neon to unblock one — availability itself was fine at 8 slots a day. Expect the same wall.
The owner is holding a database-write authorisation for this pass; if you use it, name the shop and the
exact change before making it. If you cannot unblock a shop, record TC1 to TC3 as BLOCKED rather than
inferring them from the unit tests.

| # | Check | Expected |
|---|-------|----------|
| TC1 | Click **Confirm booking** with no slot selected, then click a time slot. Do **not** click Confirm again. | The banner appears on the first click and disappears the moment the slot is selected. This is the exact screen from the issue; before the fix the banner stayed. |
| TC2 | Click **Confirm booking** with no slot selected, then change the date. | The banner disappears. This is the path V1 got wrong; AC-45 now covers it, so TC2 is the browser confirmation of V2. |
| TC2b | Confirm with no slot, select a slot, complete the booking, then click **Book again**. | The fresh form carries no banner (BR-7, AC-46). |
| TC3 | Select a slot and complete a booking. | The booking confirms, as before. |

TC1 is the one that matters. Read the screen without clicking Confirm a second time — a second click clears
the error on its own (`handleSubmit` calls `setError(null)` first), which is why four Playwright variants in
September could not reproduce the bug.

## Verdict

Write `docs/shaping/booking-error-banner/verify-v2.md` (leave V1's `verify.md` in place as the record of the failure): PASS / PASS WITH FLAGS / FAIL, each AC's exit code,
the four gate results, the seven adversarial findings (1, 2, 3, 4, 5, 5b, 6), the browser outcomes (or BLOCKED with the reason),
and any trajectory flags. Then update the loop contract and append a work-log entry.

A behaviour deviation on a spec-anchored slice is a decision owed: stop, log it to
`docs/context/current-issues.md`, and ask. Flag any hallucinated dependency as a FAIL.
