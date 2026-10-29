# A3 Problem Report — Availability Save Feedback (#57, #58)

## A) Goals

- **G1:** When a merchant enters a close time at or before the open time, the page shows the error on that day before any save.
- **G2:** When a save succeeds, the page tells the merchant that it saved.
- **G3:** When a save fails for any reason, the page tells the merchant, and keeps their input on screen.
- **Avoid:** Partial saves of the weekly grid. Hours that the booking page cannot use. A silent failure on any path.

## B) Barriers

| # | Barrier | Type |
|---|---------|------|
| B1 | The form's `handleSubmit` has `try/finally` and no `catch`. A rejected server action goes nowhere. | Process obstacle: error path never built |
| B2 | The server action reports failure only by `throw`. Next.js strips the message of a Server Action error in production builds, so the client cannot show the reason. | Knowledge gap: expected errors must be returned as values |
| B3 | The time inputs are uncontrolled (`defaultValue`). The form has no live values, so it cannot check a row before submit. | Design constraint |
| B4 | No success path exists. Sibling forms show an inline "Saved" state. This form was never given one. | Process obstacle: inconsistent pattern |

## C) Current Situation (facts only)

- The server action `updateAvailabilitySettings` (`src/app/app/settings/availability/actions.ts:79`) already rejects `open >= close` with `throw new Error("Open time must be earlier than close time")`.
- The check runs before the transaction (`actions.ts:93`). A bad row rejects the whole save. The database does not change. Valid edits to other days, timezone, slot length and buffer are lost too.
- `handleSubmit` (`src/components/settings/availability-settings-form.tsx:60-69`) awaits the action inside `try/finally`. On rejection, the button returns from "Saving…" to "Save availability settings". Nothing else changes on screen.
- The inputs keep the typed values after the failed save, so the page looks saved. A refresh loads the old database values. This matches the #57 report exactly: "appears to save, and on refresh it has silently reverted".
- On success, the action calls `revalidatePath`. The form shows nothing. This is #58.
- The day label (`durationLabel`, line 33) reads the initial values, not the typed values. For an invalid row it would show "open", not an error.
- `actions.test.ts` has no test for the open/close rule. It tests buffer values and authorisation only.
- Sibling settings forms (`reminder-timings-form.tsx`, `email-template-form.tsx`) show an inline "Saved" indicator after a save. They use `useTransition` and a `savedKey` counter. No settings page uses a toast. `<Toaster>` (sonner) is mounted in `src/app/layout.tsx:77`, and dashboard components use it.
- `src/app/app/settings/services/actions.ts:14-20` defines `ActionResult<T>` = `{ ok: true, data }` | `{ ok: false, fieldErrors }` | `{ ok: false, error }`. This is the in-repo pattern for returning expected errors.
- The rule and the silent submit date from the first build (`95b3429`, 2026-02-19). The submit handler last changed in `aba0dd0` (2026-04-03, buffer time).

## D) Standard / Expectation

- **In-repo standard:** a settings save shows an inline "Saved" state on success (reminder and email template forms). A server action returns expected errors as `ActionResult` values (services form).
- **Form UX standard:** a validation error appears next to the field that caused it, before submit, and blocks the save. The server repeats the check as the authority.
- **Next.js standard:** return expected errors from Server Actions as values. Thrown errors are for unexpected failures, and their message is hidden in production.

## E) Discrepancy

**Standard:** the merchant sees a per-day error before saving, a clear failure message if the server rejects, and a "Saved" state on success. **Current:** the merchant sees no signal in any case. A rejected save looks like a successful one. **Discrepancy:** the form has no feedback channel at all, for success or failure.

## F) Extent

| Dimension | Value |
|-----------|-------|
| **When** | Since the first build (2026-02-19) |
| **How often** | Every save. Every failed save is silent, and every successful save gives no confirmation. |
| **Where** | `/app/settings/availability` only. Other settings forms have feedback. |
| **What is affected** | Merchants during onboarding and later edits. A merchant who believes a failed save worked keeps the old hours on the booking page. Customers then book against hours the merchant thinks they changed. |
| **Trend** | Static. Impact grows with each new merchant, because onboarding test #40 hit it on the first run. |

## G) Point of Cause (POC)

The validation rule exists and works. The defect is the missing feedback path between the server and the merchant.

1. `availability-settings-form.tsx:63-68`: no `catch`, so a rejection is invisible (#57).
2. `actions.ts:94`: the action throws instead of returning an error value, so production cannot show the reason even with a `catch` (#57).
3. `availability-settings-form.tsx:65`: nothing runs after a successful `await action(formData)` (#58).

Both issues share one root cause: the form treats the save as fire-and-forget. One fix, a returned `ActionResult` plus client-side row checks, closes both.

## H) Draft Problem Statement

A merchant who saves availability hours on ShowUp gets no feedback. If a close time is at or before its open time, the server rejects the whole save, but the page shows nothing. The typed values stay on screen, so the save looks successful until a refresh reverts it. A successful save also shows nothing. This has been true since the first build, and it affects every save on the page.

## I) Clarifying Questions — Resolved (owner, 2026-09-24)

| # | Question | Decision |
|---|----------|----------|
| Q1 | Success feedback: toast or inline "Saved"? | Inline "Saved" next to the button, cleared on the next edit. Matches the reminder and email template forms. |
| Q2 | When does the per-day error appear? | On change, per row. Save stays enabled. Submit with an invalid row focuses the first bad row and sends nothing. |
| Q3 | Is open time equal to close time valid? | No. Close must be later than open. Default kept, not asked. |
| Q4 | Overnight hours (for example 18:00 to 02:00)? | Out of scope. The error says "Close time must be after open time." |
| Q5 | One day invalid: save the valid parts, or nothing? | Save nothing. Flag every invalid row at once. Keep all input on screen. |
| Q6 | Unexpected server failure? | Show "Could not save. Try again." near the button. Keep all input. Default kept, not asked. |
| Q7 | Fix the day label that ignores typed values? | Yes, in this slice. The error state needs live values. Default kept, not asked. |

## J) Rigor

CLAUDE.md classes availability as **spec-anchored**. After the owner resolves section I, the slice needs:

1. SHAPE with the `/shaping` skill: a use case `UC-<n>` in `docs/use-cases/`, with `BR-` rules, failure postconditions, and `AC-` criteria that each have a verification command.
2. A persisted test under `tests/anchored/`.
3. `shape:approved` in `docs/loops/feature-loop-contract.md` before IMPLEMENT.

---

## K) Staging Test Cases

**Prerequisites:**
- A merchant account with a shop on staging.
- Note the current hours on `/app/settings/availability` and on `/book/<slug>` before each test.

### TC1 — Close time before open time (#57)

| Step | Action |
|------|--------|
| 1 | On Monday, set Open 17:00 and Close 09:00 |
| 2 | Click Save |

| Check | Expected |
|-------|----------|
| Error before save | Monday shows "Close time must be after open time" as soon as the value changes |
| Save blocked | No server request. The Monday row receives focus. |
| Refresh | Monday still shows the previous saved hours |
| Booking page | No change |

### TC2 — Close time equal to open time

| Step | Action |
|------|--------|
| 1 | On Tuesday, set Open 10:00 and Close 10:00 |
| 2 | Click Save |

| Check | Expected |
|-------|----------|
| Result | Same as TC1 |

### TC3 — Several invalid days

| Step | Action |
|------|--------|
| 1 | Make Monday and Thursday invalid. Change the timezone too. |
| 2 | Click Save |

| Check | Expected |
|-------|----------|
| Errors | Both rows show the error |
| Saved data | Nothing saves, including the timezone |
| Input | All typed values stay on screen |

### TC4 — Fix and save

| Step | Action |
|------|--------|
| 1 | From TC3, correct both rows |
| 2 | Click Save |

| Check | Expected |
|-------|----------|
| Errors | Both errors clear as each row becomes valid |
| Success (#58) | The page shows "Saved" next to the button |
| Refresh | The new hours and timezone persist |
| Booking page | Slots match the new hours |

### TC5 — "Saved" clears on the next edit

| Step | Action |
|------|--------|
| 1 | After TC4, change any value |

| Check | Expected |
|-------|----------|
| Indicator | "Saved" disappears until the next successful save |

### TC6 — Closed day with invalid hidden times

| Step | Action |
|------|--------|
| 1 | On Wednesday, set Open 17:00 and Close 09:00, then tick Closed |
| 2 | Click Save |

| Check | Expected |
|-------|----------|
| Error | None. A closed day has no hours to check. |
| Result | Saves. Wednesday is closed on the booking page. |

### TC7 — Server rejects (bypass the client check)

| Step | Action |
|------|--------|
| 1 | Unit test: call the action with `open >= close` form data |

| Check | Expected |
|-------|----------|
| Result | The action returns `{ ok: false }` with a field error for that day. It does not throw. |
| Database | No change to `shop_hours` or `booking_settings` |
