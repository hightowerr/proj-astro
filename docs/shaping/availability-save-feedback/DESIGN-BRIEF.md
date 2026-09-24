# Design Brief: Availability Save Feedback

**Date:** 2026-09-24
**Triggered by:** Merchant onboarding test #40 (2026-08-16). The tester set a close time before the open time and saved. The page showed nothing. A refresh showed the old hours (#57). A valid save also showed nothing (#58).
**Use case:** [UC-1](../../use-cases/UC-1-save-availability-hours.md). **Shaping:** [shaping.md](./shaping.md), shape C.

---

## Problem

The availability page gives no feedback on save. The merchant cannot tell a saved change from a rejected one. A rejected save looks identical to a successful save until the page reloads.

---

## Current behaviour (all silent)

| Action | Outcome | What the merchant sees |
|--------|---------|------------------------|
| Type a close time before the open time | Row is invalid | Nothing. The day summary still reads the loaded hours. |
| Save with an invalid day | Server rejects, stores nothing | Button reads "Saving…", then "Save availability settings". Typed values stay. |
| Save with valid hours | Server stores the change | Same as above. No confirmation. |
| Save when the server fails | Nothing stored | Same as above. |

**Affected file:** `src/components/settings/availability-settings-form.tsx`: `handleSubmit` (lines 60–69), day summary (lines 295–297), Save button (lines 510–512).

---

## Proposed design

Four new states. All use Atelier Light `--al-*` tokens. No new components and no toast: sibling settings forms confirm inline, and this page does the same.

### 1. Invalid day row (V2 live, V1 after a server rejection)

```
┌─────────────────────────────────────────────────────────────────────┐
│ ● Monday          OPEN              CLOSE             ☐ Closed     │
│   INVALID HOURS   [ 17:00       ]   [ 09:00       ]                 │
│                   ⚠ Close time must be after open time              │
└─────────────────────────────────────────────────────────────────────┘
```

| Element | Treatment |
|---------|-----------|
| Day summary (eyebrow under the day name) | Text "Invalid hours" in `var(--al-error)`, opacity 1. Same 10px, 800 weight, uppercase eyebrow as "Closed". |
| Day dot | Unchanged: `var(--al-primary)`. The day is still open. |
| Open and close input boxes | Border `1px solid var(--al-error)`. Background unchanged. |
| Error text | Under the inputs, spanning the Open and Close columns. 12px, 600 weight, `var(--al-error)`. Leading `error` Material Symbol at 14px. Text: "Close time must be after open time". |
| Row background | Unchanged. No stripe, so the row does not read as closed. |

**Why it differs from a closed row:** a closed row has a hatched stripe, a grey dot, struck-through times and a red **pill**. An invalid row keeps the open look and adds a red **border and message**. Red on the input means "fix this". The red pill means "this day is off".

**Appears:** as soon as the close value is at or before the open value (UC-1 AC-12). **Clears:** as soon as the row becomes valid, or the merchant ticks Closed (AC-13).

**Accessibility:** both inputs get `aria-invalid="true"` and `aria-describedby` pointing to the error text. The row error has no live region, because it would announce on every keystroke.

### 2. Save blocked (V2)

The Save button stays enabled. A save with an invalid day sends nothing. Focus moves to the close input of the first invalid row, top to bottom (Sunday first). Browser focus scrolls the row into view. The screen reader reads the input label and its error text through `aria-describedby`. No extra message appears (AC-15).

### 3. Saved (V1)

```
[ Save availability settings ]   ✓ Saved
```

| Element | Treatment |
|---------|-----------|
| Indicator | Beside the button, 8px gap. 12px text "Saved" in `var(--al-status-positive)`, Size and colour match `reminder-timings-form.tsx:359–366`. This page adds a leading `check` Material Symbol at 14px. |
| Clears | On any edit to any field (AC-9) |
| Accessibility | `role="status"`, so a screen reader announces it once |

### 4. Save failed (V1)

```
[ Save availability settings ]   ⚠ Could not save. Try again.
```

| Element | Treatment |
|---------|-----------|
| Message | Same place as "Saved". 12px, 600 weight, `var(--al-error)`, leading `error` symbol. Text: "Could not save. Try again." |
| When | Unexpected server or network failure (AC-11). A server rejection for invalid days uses state 1 on those rows, not this message (AC-10). |
| Input | All values stay on screen |
| Accessibility | `role="alert"` |

### Button during save

Unchanged: label "Saving…" and disabled while the save runs. "Saved" and the failure text hide during a save.

---

## Copy

| Key | Text |
|-----|------|
| Row error | Close time must be after open time |
| Malformed time (server only) | Use HH:MM |
| Day summary, invalid | Invalid hours |
| Success | Saved |
| Failure | Could not save. Try again. |

---

## Out of scope

- Overnight hours, such as 18:00 to 02:00 (UC-1 BR-4)
- A toast. No settings page uses one.
- Moving the inline hairline `rgba(...)` literals to tokens. The page keeps its current inline style. New code uses `var(--al-*)` only.
- Timezone, slot length and buffer fields. They have no per-field error in this slice. A server rejection of them shows the failure message.
- Mobile layout. The page has no breakpoints today (`ui-context.md` §12).

---

## Reference

- **Component:** `src/components/settings/availability-settings-form.tsx`
- **Pattern for "Saved":** `src/components/settings/reminder-timings-form.tsx:359–366`
- **Tokens:** `--al-error` (#ba1a1a, 6.5:1 on white), `--al-status-positive` (#0e7a55, 5.3:1 on white). Forbidden: any Deep Ledger `--color-*` token (`pnpm blocklist`).
- **Icons:** Material Symbols Outlined, already loaded in `src/app/layout.tsx`
- **Tests:** UC-1 AC-8 to AC-15 check the copy and ARIA attributes in this brief
