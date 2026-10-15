# Availability Save Feedback — Shaping (#57, #58)

**Rigor:** spec-anchored (availability). **Use case:** [UC-1](../../use-cases/UC-1-save-availability-hours.md). **Problem report:** [A3](../../output/a3-availability-save-feedback.md). **Design brief:** [DESIGN-BRIEF.md](./DESIGN-BRIEF.md).

---

## Source

> **#57** Set close time before open time → should show validation error.
> Steps: Availability settings → set a day's close time earlier than its open time → save.
> Expected: inline validation error, save blocked.
> Actual: no error or indicator; the change appears to save, and on refresh it has silently reverted.

> **#58** Availability page: no success toast after save.
> Saving on the Availability settings page shows no success toast, so the merchant cannot tell whether the save happened.

> **Owner, 2026-09-24:** "solve #57 and #58 together. a3 them". A3 decisions Q1–Q7 resolved: inline "Saved", error on change, save nothing on any invalid day, overnight hours out of scope.

---

## Frame

### Problem

- A save that the server rejects looks like a successful save. The merchant finds out only after a refresh.
- A successful save shows nothing, so the merchant cannot trust either outcome.
- The server rule exists, but its message never reaches the page. Next.js hides thrown Server Action messages in production.

### Outcome

- The merchant sees the result of every save: saved, invalid hours on named days, or a failure to retry.
- The merchant sees invalid hours on a day before they save.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Merchant knows the outcome of every save attempt | Core goal |
| R1 | **Invalid hours are visible on the day before a save** | Must-have |
| R1.1 | A day whose close time is at or before its open time shows an error on that day as the value changes | Must-have |
| R1.2 | The day summary reflects the typed hours, not the loaded hours | Must-have |
| R1.3 | A closed day is never flagged | Must-have |
| R2 | A save attempt with any invalid day does not reach the server, and focus moves to the first invalid day | Must-have |
| R3 | The server stays the authority: it rejects invalid hours, changes nothing, and names the invalid days to the page in production | Must-have |
| R4 | A save is all-or-nothing: settings and hours change together or not at all | Must-have |
| R5 | A successful save shows "Saved" next to the button until the next edit | Must-have |
| R6 | An unexpected failure shows "Could not save. Try again." and keeps all input on screen | Must-have |
| R7 | The fix follows the in-repo patterns: returned action results (services) and the inline "Saved" state (reminders, email template) | Must-have |
| R8 | Overnight hours (close after midnight) | Out |

---

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | Uncontrolled time inputs (`defaultValue`). Day summary reads loaded values. |
| CUR2 | `handleSubmit`: `try { await action } finally { reset button }`. No `catch`, no success path. |
| CUR3 | Server action validates, then `throw`s on the first invalid day. Message hidden in production. |
| CUR4 | Transaction upserts `booking_settings`, replaces `shop_hours`, then revalidates the page and the booking page. |

---

## A: Client check only, keep the server throw

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | Controlled day inputs. Row error computed from live values. Submit blocked while any row is invalid. | |
| A2 | `catch` around the action call: any rejection shows the generic failure text | |
| A3 | "Saved" state after the awaited call resolves | |

## B: Server returns results, errors shown after submit

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | Server action returns `ActionResult`: `{ ok: true }`, or `{ ok: false, fieldErrors }` keyed per day, or `{ ok: false, error }` | |
| B2 | Client reads the result: shows day errors, the generic failure, or "Saved" | |
| B3 | Controlled day inputs for the live summary only. No check before submit. | |

## C: One shared day rule, checked live on the client and again on the server

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **C1** | **Shared day-hours rule** | |
| C1.1 | Pure function: given the week, return an error per open day whose close is at or before its open, or whose time is malformed | |
| C1.2 | Client-safe module with no database import, so the form and the action import the same rule | |
| **C2** | **Server action returns results** | |
| C2.1 | Action returns `ActionResult`. Invalid days → `{ ok: false, fieldErrors }` from C1, collected for all days before any write | |
| C2.2 | Auth and ownership failures keep throwing (unexpected, not merchant-fixable) | |
| C2.3 | Transaction and revalidation unchanged (CUR4) | |
| **C3** | **Live row validation** | |
| C3.1 | Controlled open/close/closed state per day | |
| C3.2 | Row error from C1 on every change. Error text under the row, linked to both inputs with `aria-describedby` and `aria-invalid` | |
| C3.3 | Day summary reads live state. Invalid row shows the error state, not "open". | |
| **C4** | **Save outcome** | |
| C4.1 | `useTransition` save, as in the reminders form | |
| C4.2 | Submit with any C1 error: no call, focus the first invalid day's close input | |
| C4.3 | Result `ok` → "Saved" indicator (`savedKey` pattern). Any edit clears it. | |
| C4.4 | `fieldErrors` → merge into row errors. `error` or a rejection → "Could not save. Try again." with `role="alert"`. Input kept. | |

---

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | Merchant knows the outcome of every save attempt | Core goal | ✅ | ✅ | ✅ |
| R1.1 | A day whose close time is at or before its open time shows an error on that day as the value changes | Must-have | ✅ | ❌ | ✅ |
| R1.2 | The day summary reflects the typed hours, not the loaded hours | Must-have | ✅ | ✅ | ✅ |
| R1.3 | A closed day is never flagged | Must-have | ✅ | ✅ | ✅ |
| R2 | A save attempt with any invalid day does not reach the server, and focus moves to the first invalid day | Must-have | ✅ | ❌ | ✅ |
| R3 | The server stays the authority: it rejects invalid hours, changes nothing, and names the invalid days to the page in production | Must-have | ❌ | ✅ | ✅ |
| R4 | A save is all-or-nothing: settings and hours change together or not at all | Must-have | ✅ | ✅ | ✅ |
| R5 | A successful save shows "Saved" next to the button until the next edit | Must-have | ✅ | ✅ | ✅ |
| R6 | An unexpected failure shows "Could not save. Try again." and keeps all input on screen | Must-have | ✅ | ✅ | ✅ |
| R7 | The fix follows the in-repo patterns: returned action results (services) and the inline "Saved" state (reminders, email template) | Must-have | ❌ | ✅ | ✅ |

**Notes:**
- A fails R3: the server still throws, so production hides which day failed. A server rejection looks like an outage.
- A fails R7: it keeps the thrown-error pattern for an expected error.
- B fails R1.1 and R2: errors appear only after a server round trip.
- Two copies of the rule (client and server) would drift. C1 removes that risk, which is why C shares one rule.

**Selected: C.**

---

## Detail C: Breadboard

### Place: Availability settings page (`/app/settings/availability`)

**UI affordances**

| ID | Affordance | Wires out | Returns to |
|----|-----------|-----------|------------|
| U1 | Day open and close time inputs | N1 (on change) | |
| U2 | Day "Closed" toggle | N1 (on change) | |
| U3 | Day summary (duration, "Closed", or error state) | | ← N3 |
| U4 | Day error text | | ← N3 |
| U5 | Save button | N4 (on submit) | |
| U6 | "Saved" indicator | | ← N7 |
| U7 | Form failure text | | ← N7 |
| U8 | Timezone, slot length, buffer inputs (unchanged) | N4 (form data) | |

**Non-UI affordances**

| ID | Affordance | Wires out | Returns to |
|----|-----------|-----------|------------|
| N1 | Day-hours state (open, close, closed per day) | N3; clears N7 | |
| N2 | Shared day-hours rule (C1) | | → N3, N5 |
| N3 | Row errors: N2 over N1, merged with server `fieldErrors` | | → U3, U4, N4 |
| N4 | Save handler: if N3 has errors, focus first bad day and stop; else call N5 in a transition | N5 | |
| N5 | Server action: auth → N2 over form data → `fieldErrors` result, or N6 | N6 | → N4 result |
| N6 | Transaction: upsert booking settings, replace shop hours; revalidate page and booking page | | |
| N7 | Save status: idle, saved, failed | | → U6, U7 |

```mermaid
flowchart TB
    subgraph page["PLACE: Availability settings page"]
        U1["U1: open/close inputs"]
        U2["U2: Closed toggle"]
        U3["U3: day summary"]
        U4["U4: day error text"]
        U5["U5: Save button"]
        U6["U6: Saved indicator"]
        U7["U7: form failure text"]
        U8["U8: timezone/slot/buffer"]
        N1["N1: day-hours state"]
        N3["N3: row errors"]
        N4["N4: save handler"]
        N7["N7: save status"]
    end
    N2["N2: shared day-hours rule"]
    subgraph server["PLACE: Server"]
        N5["N5: updateAvailabilitySettings"]
        N6["N6: transaction + revalidate"]
    end

    U1 -->|change| N1
    U2 -->|change| N1
    N1 --> N3
    N1 -->|edit clears| N7
    N2 -.-> N3
    N3 -.-> U3
    N3 -.-> U4
    U5 -->|submit| N4
    U8 -->|form data| N4
    N3 -.-> N4
    N4 -->|no errors| N5
    N2 -.-> N5
    N5 --> N6
    N5 -.->|ActionResult| N4
    N4 --> N7
    N4 -->|fieldErrors| N3
    N7 -.-> U6
    N7 -.-> U7

    classDef ui fill:#ffb6c1,stroke:#d87093,color:#000
    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    class U1,U2,U3,U4,U5,U6,U7,U8 ui
    class N1,N2,N3,N4,N5,N6,N7 nonui
```

**Legend:**
- **Pink nodes (U)** = UI affordances (things users see and use)
- **Grey nodes (N)** = Code affordances (state, rules, handlers, data)
- **Solid lines** = Wires Out (calls, triggers, writes)
- **Dashed lines** = Returns To (return values, reads)

---

## Slices

Both slices change the same two files, so they run in sequence in one wave.

| Slice | Contains | Demo |
|-------|----------|------|
| **[V1: SAVE OUTCOME](./V1-plan.md)** | C1, C2, C4.1, C4.3, C4.4. Server returns results. Page shows "Saved", day errors from the server, or the failure text. | Save valid hours → "Saved". Save 17:00–09:00 → the day shows the server error, and a refresh shows the old hours. Closes #58 and the silent part of #57. |
| **[V2: LIVE ROW CHECK](./V2-plan.md)** | C3, C4.2. Controlled inputs, live row errors, live summary, submit blocked with focus. | Type 17:00–09:00 → the error appears at once. Save → no request, focus on the day. Closes #57. |

---

## Architecture Context Updates Needed (apply in RETRO)

1. `code-standards.md` § API Routes or § Next.js: Server Actions return expected errors as `ActionResult` values. They throw only for unexpected failures.
2. `architecture-context.md`: shared client-safe validation rules live in `src/lib/`, imported by both the form and the action.
