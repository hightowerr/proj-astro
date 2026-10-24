# V2 Plan — The Attempt Flag Cannot Latch

**Use case:** [UC-6](../../use-cases/UC-6-booking-error-banner.md). **Criteria:** AC-45, AC-46.
**Shape parts:** C1 (corrected). **Depends on:** V1. **Authorised by:** D4, answered 2026-10-23 by the owner.

## Why this slice exists

V1 FAILED VERIFY on coverage. `submitAttempted` was set in the submit guard and reset nowhere, so the
derived message `submitAttempted && !selectedSlot` survived a date change — UC-6 flow 3a and R4 unmet. On
that path the shipped shape C behaved exactly like the shape B that the shaping document rejected for this
very reason. A second finding: `handleBookAgain` cleared `error` but not the flag, so a fresh form could
open with the slot-required banner already on it (BR-7, added by D4).

The V1 plan stated the error explicitly: "`submitAttempted` is deliberately **not** reset here. The derived
value already goes false the moment a slot is selected." That is true only when the customer selects a
slot. It is false for every other way the selection goes away.

## Structure

### Changed file: `src/components/booking/booking-form.tsx`

#### 1. Clearing the selection and forgetting the attempt become one act

D4 authorised resetting the flag in the date `onChange` and in `handleBookAgain`. Patching the two named
sites would leave the mechanism that produced the defect: a latch that is correct only while every site
that clears the selection remembers to unlatch it. That is the failure mode the fit check used to reject
shape A on R3 ("correct only while every site that invalidates it remembers to clear it"), reappearing one
level up. So the reset goes behind one function instead:

```ts
const clearSlotSelection = useCallback(() => {
  setSelectedSlot(null);
  setSubmitAttempted(false);
}, []);
```

`useCallback` with no dependencies keeps the reference stable, so the availability effect can list it
without re-running on every render. `useCallback` joins the `react` import.

Every site that cleared the selection now calls it. There are four, and after this change no site clears
`selectedSlot` without also forgetting the attempt:

| Site | Why it matters |
|------|----------------|
| availability-reload effect | A date, service, duration or refresh change clears the selection |
| `handleBookAgain` | BR-7, flow 6a — the fresh form after a confirmed booking |
| `handleCancelBooking` | The same fresh form, reached by cancelling. Not named in D4, and it produces the screen BR-7 forbids |
| submit-conflict (409) | Nothing visible changes, because the stored conflict error takes precedence. Included so no site is an exception |

Each site keeps its own `logBookingDiagnostic` call and its `reason`, unchanged (D3).

#### 2. The date input forgets the attempt explicitly (D4)

```tsx
onChange={(event) => {
  setDate(event.target.value);
  setError(null);
  setSubmitAttempted(false);
}}
```

Redundant with the effect on the ordinary path, and not redundant while `shouldResume` is true, because the
availability effect returns early and never runs its clearing block. D4 names this site, so it is explicit
here rather than inferred from the effect.

### Changed file: `tests/anchored/uc-6-booking-error-banner.test.tsx`

#### 3. The describe block loses its AC range

`describe("UC-6 booking error banner (AC-39 to AC-44)")` contained two AC IDs, so `-t "AC-39"` and
`-t "AC-44"` matched the block name and ran all six tests. Both commands exited 0 only when every test
passed, which is not what the registry promises. Renamed to `describe("UC-6 booking error banner")`. The
registry commands do not change; they now select one test each.

#### 4. Two criteria

| AC | Case |
|----|------|
| AC-45 | Submit with no slot, assert the message, change the date, assert it is gone — the derived path AC-43 never reached, because AC-43 selects a slot first |
| AC-46 | Submit with no slot, select a slot, submit successfully, click "Book again", assert the fresh form carries no message |

## Gates

`pnpm check`, `pnpm blocklist`, `pnpm test:anchored`. The two pre-existing import-order warnings are not
from this slice. Confirm `pnpm check` reports no `react-hooks/exhaustive-deps` warning for the availability
effect's new dependency.

## Discrimination

AC-45 and AC-46 must fail against the V1 component (4f8bc09) and pass against V2. Revert the component with
`git checkout HEAD -- src/components/booking/booking-form.tsx` after copying the working tree aside — not
`git stash`, which finds nothing to save when the change under test is already committed.
