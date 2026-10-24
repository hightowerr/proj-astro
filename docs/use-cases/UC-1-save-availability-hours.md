# UC-1 — Merchant Saves Availability Hours

**Rigor:** spec-anchored. **Issues:** #57, #58. **Shaping:** [shaping.md](../shaping/availability-save-feedback/shaping.md). **Problem report:** [A3](../output/a3-availability-save-feedback.md). **Design brief:** [DESIGN-BRIEF.md](../shaping/availability-save-feedback/DESIGN-BRIEF.md).
**Status:** shape approved 2026-10-06. Wave 1 implemented, verified PASS (2026-10-07), drift audited, retro applied. Merged 2026-10-07 as PR #117. Staging TC1–TC6 remain.

## Actors

- **User**: a signed-in merchant who owns the shop.
- **System**: ShowUp, both the settings page and the server.

## Scope

The availability settings page: timezone, slot length, default buffer, and weekly hours. Other settings pages are out of scope.

## Preconditions

- The user is signed in and owns the shop.
- The page shows the stored settings and hours.

## Main Success Flow

1. User changes one or more settings or day hours.
2. System shows each day's summary from the values as typed.
3. User selects Save.
4. System checks every open day against BR-1.
5. System stores the settings and all hours together.
6. System shows "Saved" beside the Save button.
7. System shows the new hours on the booking page.

## Alternate Flows

- **3a. A day becomes invalid while the user types.** System shows an error on that day at once. The flow continues at step 1.
- **4a. The page finds one or more invalid days.** System sends nothing, keeps all input, and moves focus to the first invalid day.
- **4b. The server finds one or more invalid days.** System stores nothing, names every invalid day, and shows the error on each one. All input stays.
- **5a. The save fails for an unexpected reason.** System stores nothing and shows "Could not save. Try again." All input stays.
- **6a. User edits any value after a save.** System removes "Saved" until the next successful save.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | An open day's close time is later than its open time. An equal time is invalid. |
| BR-2 | A closed day has no hours. The system does not check the hours of a closed day. |
| BR-3 | A save is all-or-nothing. Settings and hours change together, or nothing changes. |
| BR-4 | Times use 24-hour `HH:MM`. A close time after midnight is not supported. |
| BR-5 | The server decides validity. The page check gives fast feedback only. |

## Success Postconditions

- The stored settings and hours match the values on the page.
- The booking page offers slots from the new hours.
- The page shows "Saved".

## Failure Postconditions

- The stored settings and hours do not change.
- The booking page does not change.
- The user's input stays on the page.
- The user sees which days are invalid, or sees that the save failed.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.

> **Corrected 2026-10-24.** The three suite names carried AC ranges — `(AC-1 to AC-7)`, `(AC-8 to AC-11)`,
> `(AC-12 to AC-15)` — and `-t` matches suite names too, so the commands for AC-1, AC-7, AC-8, AC-11, AC-12
> and AC-15 each ran their whole block rather than one test. Six of these fifteen rows were not evidence for
> the criterion they name. The ranges were removed and all fifteen commands verified to report
> `1 passed | N skipped`. The invariant is now held by `tests/anchored/criteria-isolation.test.ts`. Found
> while fixing the same defect in UC-6 (#84).

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-1 | System rejects a save when any open day closes at or before it opens. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-1"` |
| AC-2 | System changes no stored settings or hours when it rejects a save. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-2"` |
| AC-3 | System names every invalid day in a rejection, not only the first. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-3"` |
| AC-4 | System returns a rejection as a result the page can show, and does not raise an error. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-4"` |
| AC-5 | System accepts a closed day whose hidden close time is before its open time. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-5"` |
| AC-6 | System stores settings and hours together and reports success when every open day is valid. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-6"` |
| AC-7 | System refuses a save from a user who does not own the shop. | V1 | `pnpm vitest run tests/anchored/uc-1-save-availability.test.ts -t "AC-7"` |
| AC-8 | User sees "Saved" beside the Save button after a successful save. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-8"` |
| AC-9 | User sees "Saved" disappear after editing any value. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-9"` |
| AC-10 | User sees the server's error on each named day after a rejected save, with input kept. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-10"` |
| AC-11 | User sees "Could not save. Try again." after an unexpected failure, with input kept. | V1 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-11"` |
| AC-12 | User sees an error on a day as soon as its close time is at or before its open time. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-12"` |
| AC-13 | User sees no error on a closed day, whatever its hidden hours. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-13"` |
| AC-14 | User sees each day's summary change as they type its hours. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-14"` |
| AC-15 | System sends nothing and focuses the first invalid day when the user saves invalid hours. | V2 | `pnpm vitest run tests/anchored/uc-1-availability-form.test.tsx -t "AC-15"` |

## Human Checks (VERIFY, staging)

Run A3 test cases TC1–TC6 on staging after both slices merge. A PASS on each closes #57 and #58.
