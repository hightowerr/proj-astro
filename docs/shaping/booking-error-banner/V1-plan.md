# V1 Plan — Banner Derives the Slot Error

**Use case:** [UC-6](../../use-cases/UC-6-booking-error-banner.md). **Criteria:** AC-39 to AC-44.
**Shape parts:** C1 to C5. **Depends on:** nothing.

## Structure

### Changed file: `src/components/booking/booking-form.tsx`

#### 1. Error state carries its own guidance (C2)

```ts
type BookingErrorState = {
  message: string;
  hint?: string;
};
```

`hint` is optional. Only the sites that have slot-specific advice set it.

#### 2. Module constant for the slot-required message (C4)

Beside `BookingErrorState`, above the component:

```ts
const SLOT_REQUIRED: BookingErrorState = {
  message: "Please select a time slot before confirming.",
};
```

No `hint` — the banner already sits beneath the slot grid, and the message is the instruction.

#### 3. `submitAttempted` state (C1)

Add beside the existing `error` state (currently line 445):

```ts
const [submitAttempted, setSubmitAttempted] = useState(false);
```

#### 4. `handleSubmit` stops storing the slot message (C1)

In the no-slot branch (currently lines 781-790), keep the `submit-without-slot` diagnostic exactly as it is
and replace `setError({ message: "Please select a time slot before confirming." })` with
`setSubmitAttempted(true)`. The early `return` stays. The `setError(null)` at the top of `handleSubmit`
(line 777) stays, and so does every other line of the function.

#### 5. Derived banner value (C3)

Computed in the component body, after `selectedSlot` and `submitAttempted` are declared:

```ts
const bannerError = error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null);
```

The stored `error` takes precedence, so a 409 conflict — which clears `selectedSlot` — shows the conflict
message rather than the slot-required one.

#### 6. Banner renders the derived value and its hint (C2)

Replace the block at lines 1445-1452. The wrapper `div`, its inline styles and the message `p` keep their
current markup and classes; only the source of the message changes and the hard-coded second line becomes
conditional.

```tsx
{bannerError ? (
  <div className="p-3.5" style={{ /* unchanged */ }}>
    <p className="text-sm font-semibold" style={{ /* unchanged */ }}>{bannerError.message}</p>
    {bannerError.hint ? (
      <p className="mt-1.5 text-sm opacity-85">{bannerError.hint}</p>
    ) : null}
  </div>
) : null}
```

The string "Please select a different time slot and try again." leaves the markup. It becomes a `hint` at
the conflict site only.

#### 7. The conflict site keeps its guidance (C2, BR-3)

At the 409 branch (currently line 828), add the hint to the existing `setError` call:

```ts
setError({
  message: data?.error ?? "That slot was just taken. Please pick another.",
  hint: "Please select a different time slot and try again.",
});
```

The `logBookingDiagnostic("submit-conflict")`, the `slot-cleared` diagnostic, `setSelectedSlot(null)` and
`setRefreshToken` lines are untouched.

The other `setError` sites — 620, 658, 674, 850, 900, 918 — are left exactly as they are. They set no hint,
so they render no slot guidance (AC-41).

#### 8. Corrective actions clear the stored error (C5)

Slot button `onClick` (line 1244), after the existing `logBookingDiagnostic("slot-selected")` call and
`setSelectedSlot(slot.startsAt)`:

```ts
setError(null);
```

Date input `onChange` (line 1196):

```tsx
onChange={(event) => {
  setDate(event.target.value);
  setError(null);
}}
```

`submitAttempted` is deliberately **not** reset here. The derived value already goes false the moment a slot
is selected, and leaving the flag set means a second empty confirmation still reports correctly.

### Unchanged (BR-6, R7)

- Every `logBookingDiagnostic` call, including the per-render `render` event (D3: keep all).
- The availability effect and its dependency list.
- `handleBookAgain` and `handleCancelBooking`, which already clear `error`.
- The submit, payment, resume and cancel paths beyond the two lines named above.

## Test

### New file: `tests/anchored/uc-6-booking-error-banner.test.tsx`

Follows `tests/anchored/uc-1-availability-form.test.tsx`: `// @vitest-environment jsdom`,
`@testing-library/react`, `@testing-library/jest-dom/vitest`, `afterEach(cleanup)`.

Render `BookingForm` with `paymentsEnabled={false}` so no Stripe element mounts and `loadStripe` is never
called. Two module mocks:

```ts
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
```

and a `global.fetch` stub that answers `/api/availability` with a two-slot payload and
`/api/bookings` with whatever the case under test needs.

| AC | Case |
|----|------|
| AC-39 | Submit with no slot, assert the message appears, click a slot, assert it is gone |
| AC-40 | Submit with no slot, assert the message appears |
| AC-41 | Make the create call fail, assert the failure message appears and the slot guidance does not |
| AC-42 | Make the create call return 409, assert both the conflict message and the guidance appear |
| AC-43 | Make the create call fail, change the date, assert the banner is gone |
| AC-44 | Select a slot and submit, assert the create call is made with that slot's `startsAt` |

Each test name starts with its AC ID so `-t "AC-39"` selects exactly one.

## Gates

`pnpm check`, `pnpm blocklist`, `pnpm test:anchored`. Two pre-existing import-order warnings in `pnpm check`
are known and are not introduced here.

## Risks

| Risk | Handling |
|------|----------|
| `BookingForm` is 1465 lines and imports Stripe at module scope | `loadStripe` runs inside `getStripePromise`, and `Elements` mounts only on the payment step. Rendering with `paymentsEnabled={false}` touches neither. If the import alone breaks jsdom, mock `@stripe/react-stripe-js` and `@stripe/stripe-js` and log it as friction. |
| The banner's wrapper markup is shared with the hint | Only the hint `p` becomes conditional. The wrapper and message `p` keep their exact current attributes, so no visual change when a hint is present. |
