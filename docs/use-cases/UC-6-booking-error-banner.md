# UC-6 — Booking Error Banner Tells the Truth

**Rigor:** spec-anchored. **Issue:** #84. **Shaping:** [booking-error-banner-shape.md](../shaping/booking-error-banner/booking-error-banner-shape.md).
**Status:** **shape:approved 2026-10-22 (owner).** Shape C selected. D1 to D4 answered. V1 implemented
2026-10-22, **FAILED VERIFY 2026-10-23 on coverage** (flow 3a / R4 unmet; `submitAttempted` never reset).
D4 answered 2026-10-23 and routed the slice back to IMPLEMENT. V2 implemented 2026-10-23 (AC-45, AC-46).
VERIFY owed in a fresh session for the whole slice — see
[verify-prompt.md](../shaping/booking-error-banner/verify-prompt.md) and
[verify.md](../shaping/booking-error-banner/verify.md).

## Actors

- **Customer**: a person booking an appointment on a shop's booking page.
- **System**: ShowUp's booking form, which reports why a confirmation did not proceed.

## Scope

What the booking form's error banner says, and when it stops saying it. The slot-selection state machine,
availability loading, submit, payment and resume behaviour are out of scope and do not change.

## Preconditions

- The Customer is on a shop's booking page.
- The page has loaded a day's slots.

## Main Success Flow

1. Customer confirms the booking without selecting a slot.
2. System reports that a slot is needed.
3. Customer selects a slot.
4. System stops reporting that a slot is needed.
5. Customer confirms the booking.
6. System submits the booking, as today.

## Alternate Flows

- **3a. Customer changes the date instead.** System stops reporting the previous attempt's error, whether the
  System stored that error or derived it.
- **5a. The slot was taken in the meantime.** System reports the conflict and directs the Customer to pick a
  different slot, as today.
- **5b. Booking creation, payment initialisation or resume fails.** System reports that failure alone, with no
  guidance about slots.
- **6a. Customer books again after a confirmed booking.** System reports no error on the fresh form.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | The System reports that a slot is needed only while no slot is selected. |
| BR-2 | The System shows guidance beneath a message only when that message carries guidance. |
| BR-3 | A taken-slot conflict carries the guidance to pick a different slot. |
| BR-4 | A date change clears an error from a previous attempt, whether the System stored it or derived it. |
| BR-5 | A slot selection clears an error stored by a previous attempt. |
| BR-6 | The System does not change its submit, conflict, payment or resume behaviour. |
| BR-7 | A fresh booking form reports no error until the Customer confirms. |

## Success Postconditions

- A Customer with a slot selected reads no instruction to select a slot.
- Each banner carries only guidance that fits the message above it.

## Failure Postconditions

- The System never renders a slot-selection error while a slot is selected.
- The System never renders slot guidance beneath a payment, resume or creation failure.
- A taken-slot conflict never renders without the pick-another guidance.
- The System never renders an error on a form the Customer has not confirmed.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-39 | System hides the slot-selection error when the Customer selects a slot. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-39"` |
| AC-40 | System shows the slot-selection error when the Customer confirms with no slot selected. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-40"` |
| AC-41 | System shows no slot guidance beneath an error that is not about slots. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-41"` |
| AC-42 | System shows the pick-another guidance when a slot is already taken. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-42"` |
| AC-43 | System clears a stored error when the Customer changes the date. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-43"` |
| AC-44 | System submits the booking when the Customer confirms with a slot selected. | V1 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-44"` |
| AC-45 | System hides the slot-selection error when the Customer changes the date. | V2 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-45"` |
| AC-46 | System reports no error on the form the Customer reaches by booking again. | V2 | `pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx -t "AC-46"` |

## Notes

AC-45 and AC-46 exist because V1 passed all six of its criteria while leaving flow 3a unmet. `submitAttempted`
was set and never reset, so the derived message survived a date change and a book-again. AC-43 could not catch
it, because AC-43 selects a slot before submitting and the flag never latches. Name the describe block without
AC identifiers, so a `-t "AC-39"` filter selects one test rather than the whole block.

The issue's stated cause — slot state tied to the original date — was disproved at SHAPE. The highlight is
derived from the same state the submit guard reads, so the two cannot disagree. The spike findings are
recorded in the shaping document.

## Architecture Context Updates Needed (apply in RETRO)

1. `architecture-context.md` §10: a new invariant — a message shown to a user is derived from the condition it
   describes, never stored independently of that condition.
2. `code-standards.md`: a rule that per-message guidance travels with the message, never hard-coded into the
   component that renders it.
