# Booking Error Banner — Shaping

**Issue:** #84 (Slot selection state not updating after date change). **Rigor:** spec-anchored (proposed).
**Surface:** frontend. **Status:** SHAPE complete. Shape C selected. D1, D2 and D3 answered by the owner
2026-10-22. Awaiting `shape:approved`. **Use case:** [UC-6](../../use-cases/UC-6-booking-error-banner.md).

---

## Frame

### Source

Issue #84, verbatim:

> After changing the date via the date picker on the booking page, selecting a time slot (e.g., 12:00 PM)
> does not update the form state. Clicking "Confirm booking" shows:
> **Please select a time slot before confirming.** / Please select a different time slot and try again.

> **Likely cause:** The slot selection state is probably tied to the original date and gets cleared or not
> re-bound when the date changes. The selected slot's visual state (highlighted) doesn't match the form's
> internal state.

Owner comment, 2026-09-09 (could not reproduce):

> Ran the issue steps and three variants with Playwright against `proj-astro-git-staging`. Every run ended
> in "Your booking is confirmed." ... For the reported symptom (highlighted slot but empty form state) one
> of those must change *after* the click, which none of the above paths trigger.

### Spike findings

The investigation that opened this session read `src/components/booking/booking-form.tsx` and found the
reported symptom has a different cause than the issue proposes.

| # | Finding | Evidence |
|---|---------|----------|
| S1 | The highlight is derived from form state, not stored separately. The two cannot disagree. | `booking-form.tsx:1241` — `const selected = selectedSlot === slot.startsAt` |
| S2 | The slot button clears no error. Selecting a slot leaves the banner on screen. | `booking-form.tsx:1244-1254` — `onClick` calls `logBookingDiagnostic` and `setSelectedSlot` only |
| S3 | The date input clears no error. | `booking-form.tsx:1196` — `onChange={(event) => setDate(event.target.value)}` |
| S4 | The stored error clears only on the next submit, book-again, or cancel. | `setError(null)` at lines 600, 705, 762, 777 |
| S5 | The banner appends a fixed second line to every error, whatever the error says. | `booking-form.tsx:1445-1452` — `Please select a different time slot and try again.` is hard-coded outside `{error.message}` |
| S6 | Twelve `setError` sites share that one banner, including payment, resume and create failures. | `setError(` at 620, 658, 674, 788, 828, 850, 900, 918 |

**Therefore the real defect is a stale banner, not lost state.** The reported screen is produced by:

1. The customer clicks **Confirm booking** with no slot selected (the issue's step 2 puts them on a date
   with no slots, so no slot can be selected). `error` becomes "Please select a time slot before confirming."
2. The customer changes the date. The banner stays (S3).
3. The customer clicks 12:00 PM. The slot highlights, and the banner stays (S2).
4. The screen now shows a highlighted slot **and** "Please select a time slot before confirming. / Please
   select a different time slot and try again." — the contradiction in the issue's screenshot.

This also explains the failed reproduction. `handleSubmit` calls `setError(null)` before it checks the slot
(`booking-form.tsx:777`), so any run that actually clicks Confirm after selecting books successfully. The
bug is visible but never blocking, which is why four Playwright variants all ended in a confirmed booking.

### Problem

- A customer who has selected a slot is told to select a slot. They believe the form is broken.
- The banner's second line contradicts the message above it, and gives slot advice for payment, resume and
  booking-creation failures that have nothing to do with slots.
- Nothing clears the banner when the customer does the thing the banner asks for.
- The defect survived a dedicated reproduction attempt because the state it accuses is in fact correct.

### Outcome

- A customer never reads a slot-selection error while a slot is visibly selected.
- Every banner's guidance matches the message it carries.
- The error cannot be rendered when the condition that produced it is false.
- One criterion proves each of the above without a browser.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Customer never sees a slot-selection error while a slot is visibly selected | Core goal |
| R1 | Banner guidance matches the message the banner carries | Must-have |
| R2 | A taken-slot conflict still directs the customer to pick a different slot | Must-have |
| R3 | The error cannot be rendered when the condition that produced it is false | Must-have |
| R4 | 🟡 Changing the date clears an error left by the previous attempt | 🟡 Must-have (D2 answered yes) |
| R5 | Submit, conflict, payment and resume behaviour stay unchanged | Must-have |
| R6 | One criterion proves the fix without a browser | Must-have |
| R7 | 🟡 The #84 slot diagnostics stay available after the fix | 🟡 Must-have (D3 answered keep all) |

**Notes:**
- R3 is a structural requirement, not a behavioural one. It asks whether the wrong screen is *expressible*,
  which is what let this defect live for six weeks behind a correct-looking state machine.
- R6 is satisfiable: component test infrastructure now exists and is proven by
  `tests/anchored/uc-1-availability-form.test.tsx` (jsdom, `@testing-library/react`). `paymentsEnabled`
  defaults to `false` and `loadStripe` is called lazily, so `BookingForm` renders without Stripe.

---

## CURRENT: how the banner works today

| Part | Mechanism |
|------|-----------|
| CUR1 | `error: {message} \| null` state, written by twelve `setError` sites |
| CUR2 | Banner renders `error.message`, then a hard-coded "Please select a different time slot and try again." |
| CUR3 | `handleSubmit` clears `error`, then stores the slot-required message when `selectedSlot` is null |
| CUR4 | Slot click and date change write no error state |

---

## A: Clear the stored error at each corrective action

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | Slot button `onClick` also calls `setError(null)` | |
| A2 | Date input `onChange` also calls `setError(null)` | |
| A3 | `BookingErrorState` gains optional `hint`; banner renders `error.hint` only when present; the 409 conflict site sets the pick-another hint | |

## B: Derive the slot error, give the banner its own guidance

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | New `submitAttempted` state. `handleSubmit` sets it true and returns early when no slot is selected, storing no message | |
| B2 | `BookingErrorState` gains optional `hint`; banner renders `error.hint` only when present; the 409 conflict site sets the pick-another hint | |
| B3 | Banner reads one derived value: `error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null)`. The stored error takes precedence, so a conflict shows the conflict message, not the slot-required one | |
| B4 | Slot-required guidance lives in the `SLOT_REQUIRED` constant beside its message, never in the banner markup | |

## C: B plus A — derive the slot error and clear the stored one on corrective action — **SELECTED**

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | = B1 | |
| C2 | = B2 | |
| C3 | = B3 | |
| C4 | = B4 | |
| C5 | Slot click and date change also call `setError(null)`, clearing a stored server error from a prior attempt | |

---

## Fit Check

| Req | Requirement | Status | A | B | **C** |
|-----|-------------|--------|---|---|---|
| R0 | Customer never sees a slot-selection error while a slot is visibly selected | Core goal | ✅ | ✅ | ✅ |
| R1 | Banner guidance matches the message the banner carries | Must-have | ✅ | ✅ | ✅ |
| R2 | A taken-slot conflict still directs the customer to pick a different slot | Must-have | ✅ | ✅ | ✅ |
| R3 | The error cannot be rendered when the condition that produced it is false | Must-have | ❌ | ✅ | ✅ |
| R4 | 🟡 Changing the date clears an error left by the previous attempt | 🟡 Must-have | ✅ | ❌ | ✅ |
| R5 | Submit, conflict, payment and resume behaviour stay unchanged | Must-have | ✅ | ✅ | ✅ |
| R6 | One criterion proves the fix without a browser | Must-have | ✅ | ✅ | ✅ |

**Notes:**
- A fails R3: the slot-required message stays stored state. It is correct only while every site that
  invalidates it remembers to clear it. The availability-reload effect already clears `selectedSlot`
  without clearing `error`, which is the shape of the original defect.
- B fails R4: after a date change with no slot selected, the derived slot error is still *accurate*, so it
  stays on screen; and a stored server error from the previous attempt also stays.
- C passes both by paying for two mechanisms. R4 decides whether that second mechanism is wanted.
- 🟡 **C selected 2026-10-22.** The owner answered D2 yes, which makes R4 a must-have and leaves C as the
  only shape that passes every requirement.

---

## Breadboard (Detail C)

### UI Affordances

| ID | Affordance | Place | Wires Out |
|----|------------|-------|-----------|
| U1 | Date input | Booking form | N1 `setDate`, N2 `setError(null)` [C5] |
| U2 | Slot button | Booking form | N3 `setSelectedSlot`, N2 `setError(null)` [C5] |
| U3 | Confirm booking button | Booking form | N4 `handleSubmit` |
| U4 | Error banner | Booking form | — (reads N5) |

### Non-UI Affordances

| ID | Affordance | Place | Wires Out |
|----|------------|-------|-----------|
| N1 | `date` state | Booking form | triggers availability effect |
| N2 | `error: {message, hint?}` state | Booking form | N5 |
| N3 | `selectedSlot` state | Booking form | N5, U2 highlight |
| N4 | `handleSubmit` | Booking form | N6 when no slot; N2 on conflict/failure |
| N5 | `bannerError` derived value — `error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null)` | Booking form | U4 |
| N6 | `submitAttempted` state | Booking form | N5 |
| N7 | `SLOT_REQUIRED` constant — message and hint together | Booking form module | N5 |

```mermaid
flowchart TB
    subgraph bookingForm["PLACE: Booking Form"]
        U1["U1: date input"]
        U2["U2: slot button"]
        U3["U3: confirm button"]
        U4["U4: error banner"]
        N1["N1: date state"]
        N2["N2: error state (message, hint?)"]
        N3["N3: selectedSlot state"]
        N4["N4: handleSubmit"]
        N5["N5: bannerError (derived)"]
        N6["N6: submitAttempted state"]
        N7["N7: SLOT_REQUIRED constant"]
    end

    U1 -->|change| N1
    U1 -->|change C5| N2
    U2 -->|click| N3
    U2 -->|click C5| N2
    U3 -->|submit| N4
    N4 -->|no slot| N6
    N4 -->|409 / failure| N2
    N2 --> N5
    N3 --> N5
    N6 --> N5
    N7 --> N5
    N5 -.->|renders| U4
    N3 -.->|highlight| U2

    classDef ui fill:#ffb6c1,stroke:#d87093,color:#000
    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    class U1,U2,U3,U4 ui
    class N1,N2,N3,N4,N5,N6,N7 nonui
```

**Legend:**
- **Pink nodes (U)** = UI affordances
- **Grey nodes (N)** = code affordances
- **Solid lines** = Wires Out
- **Dashed lines** = Returns To / reads

---

## Slices

One vertical slice. Every part touches the same component and the same banner; splitting them would ship a
screen that is half-corrected, and no part is demonstrable on its own.

| Slice | Scope | Demo |
|-------|-------|------|
| V1 | C1 to C5 | Confirm with no slot, pick a slot: the banner disappears. Payment and resume failures show no slot advice. A taken slot still says pick another. |

Plan: [V1-plan.md](./V1-plan.md). Criteria AC-39 to AC-44.

---

## Decisions owed

| ID | Decision | Options | Recommendation |
|----|----------|---------|----------------|
| D1 | Rigor | spec-anchored (UC-6, AC- IDs, anchored test, approval gate) / light | 🟡 **Answered: spec-anchored.** UC-6 written, AC-39 to AC-44 registered |
| D2 | R4 — does a date change clear a stored error from the previous attempt? | yes (shape C) / no (shape B) | 🟡 **Answered: yes.** R4 is a must-have, shape C selected |
| D3 | R7 — keep the #84 diagnostics? | keep all / keep slot events, drop the per-render `render` event / drop all | 🟡 **Answered: keep all.** No diagnostic call is added, moved or removed |
| D4 | Flow 3a / R4 — must a date change also clear the **derived** slot-required message, not only a stored error? | yes (reset `submitAttempted` in the date `onChange` and in `handleBookAgain`, and add a criterion for the empty-confirm-then-date-change path) / no (amend flow 3a to say "stored", and record why rejected shape B's first clause no longer counts against it) | 🟡 **Answered 2026-10-23: yes, flow 3a governs.** Shape C must reset `submitAttempted` in the date `onChange` and in `handleBookAgain`. UC-6 BR-4 amended to cover a derived error, BR-7 and flow 6a added, AC-45 and AC-46 registered. V1 raised it as a VERIFY failure; V2 closes it. See `verify.md` |

## Not in scope

- The slot-selection state machine. The spike found it correct; the issue's "likely cause" is wrong.
- Any change to availability loading, submit, payment or resume behaviour (R5).
- The `/api/diagnostic` endpoint.
- The `logBookingDiagnostic` calls, including the per-render event (D3: keep all).
