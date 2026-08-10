# Spec 03: Manage Page UI — Sooner Alert Toggle

**Wave:** 2 | **Depends on:** 02 (register/cancel API)
**Design:** [`design/Manage Sooner Alert (standalone).html`](design/Manage%20Sooner%20Alert%20(standalone).html) — states 1A–1D
**Design (extended):** [`design/Manage Sooner Alert (standalone) (2).html`](design/Manage%20Sooner%20Alert%20(standalone)%20(2).html) — states 2A–2C (saving/error), 3A–3B (cancelled/past), 4A–4B (swap accepted)

## What

Add a "Get seen sooner" section to the manage booking page. Only visible to top-tier customers. Shows alert status and allows toggle on/off.

## Why

ADR-0001: "The booking flow is entirely untouched — registration happens post-booking on the manage page." Non-top-tier end-customers cannot tell that Sooner Alerts exist — the feature is invisible to them.

## Behaviour

### Visibility gate

Server-side: load customer tier. If tier !== `top`, omit the section entirely — no empty state, no "upgrade" prompt, nothing. The feature is invisible. (Design state **1D**.)

Same rule applies to cancelled appointments (state **3A**) and past/settled appointments (state **3B**) — the "Get seen sooner" block is omitted server-side. Any active alert on the booking is ended silently when the booking is cancelled; the page doesn't mention it.

### States

#### Core states (1A–1D)

| State | Design ref | Header | Subtitle | Control | Body copy | Status indicator |
|-------|-----------|--------|----------|---------|-----------|-----------------|
| No alert (top-tier) | **1A** | Get seen sooner | Text me if something opens up | Toggle OFF | "If an earlier {service} slot opens, we'll text you first." | — |
| Alert active | **1B** | Get seen sooner | Text me if something opens up | Toggle ON (checked) | "We'll text you if a {service} slot opens before {originalDate}." | "WATCHING FOR EARLIER SLOTS" (green dot + uppercase label, `--al-status-positive`) |
| Matched (offer sent) | **1C** | Get seen sooner | Check your texts | SMS icon (`sms`) + "Sent" pill (green bg) — no toggle | "We've found an earlier slot for you. Reply to the text to take it — this booking stays as it is until you do." | — |
| Alert accepted | — | _(section hidden)_ | — | — | — | — |
| Not top-tier | **1D** | _(section absent)_ | — | — | — | — |

#### Saving and error states (2A–2C)

| State | Design ref | Description | Control | Feedback |
|-------|-----------|-------------|---------|----------|
| Saving (optimistic) | **2A** | Toggle flips instantly and locks during round-trip | Switch checked + `disabled` | "Saving…" line with recovery spinner, holds the spot where the status line will land. No blocking spinner. |
| Error (inline) | **2B** | API call failed, toggle snaps back to previous position | Switch reverted, interactive | Inline rose error under the switch: error icon (`error`) + "Couldn't save that just now. Try again." in `--al-error`. Clears on next successful toggle. |
| Error (toast) | **2C** | _Alternative — not recommended_ | Switch reverted, interactive | Toast pinned to top of card: error icon + "Couldn't save. Try again." + close button. Auto-dismisses. |

**Resolved: use inline error (2B).** The failure belongs to the control the customer just touched, so the message reads best directly under it, inside the card's own hairline rhythm, and clears on the next good toggle. The app has no toast component today, so 2C would be net-new work for a message that doesn't need to float. Keep the toast option only if a shared toast primitive is coming for other reasons.

#### Cancelled and past appointment states (3A–3B)

| State | Design ref | Status pill | Deposit line | Action | Sooner Alert section |
|-------|-----------|-------------|--------------|--------|---------------------|
| Cancelled | **3A** | Rose "Cancelled" pill | "£25 · refunded" | Single "Book again" button | Absent (same rule as 1D) |
| Past / settled | **3B** | Green "Settled" pill | "£25 · settled" | Single "Book again" button | Absent (same rule as 1D) |

These states affect the whole manage card, not just the alert section. "Reschedule" and "Cancel booking" collapse to a single "Book again" button. The hairline spacing closes up and the card reads as if the feature doesn't exist.

#### Swap accepted states (4A–4B)

| State | Design ref | Description |
|-------|-----------|-------------|
| Swap in progress | **4A** | Shown when the SMS acceptance lands while the page is open (or on first load from the confirmation text, before the refetch resolves). The detail rows and action buttons yield to one centred confirmation block: green check icon (`check_circle`) + "You're moving to an earlier slot" + old time struck through + new time in ink + "Updating your booking…" spinner. Nothing is tappable. |
| Landed (new appointment) | **4B** | What the refetch resolves into: the ordinary happy path on the new appointment. A one-line dismissible green note ("Moved from {originalDate} — you're all set for the earlier slot.") with a close button (`close`). Deposit reads "£25 · carried over". The alert section returns in its OFF state (1A), ready to be used again. Greeting updates to reference the new day. |

### Section layout

The section is a hairline-separated block, using the same `--al-hairline` separator as other rows in the card. Position: below appointment details (When / Where / Deposit), above the action row (Reschedule / Cancel booking). It reads as a setting, not a primary action.

### Toggle interaction

- Toggle ON → `POST /api/manage/[token]/sooner-alert` → optimistic update (state 2A → 1B)
- Toggle OFF → `DELETE /api/manage/[token]/sooner-alert` → optimistic update (state 2A → 1A)
- Error → revert toggle, show inline error (state 2B)

### Design decisions

- **Toggle track colour:** Navy (`--al-primary`) when on — the design system's switch has one colour. Green is reserved for the status indicator line and the matched-state "Sent" pill — those are the elements where state actually needs reading.
- **Matched state replaces toggle:** The switch is removed entirely and replaced by an SMS icon (`sms` from Material Symbols) + "Sent" pill (green background), preventing toggling mid-offer. Once the swap is accepted, the section disappears and the page reloads on the new appointment.
- **Copy references only service name and original date.** No tier, no score, no mention of other customers.
- **Error feedback is inline (2B), not toast (2C).** Resolved from design prototypes — the app has no toast primitive, and inline error clears naturally on the next toggle.
- **Status indicator uses uppercase label:** "WATCHING FOR EARLIER SLOTS" with green dot prefix (matches `--al-status-positive` / `#0e7a55`).
- **Swap-in-progress (4A) is a takeover state:** The detail rows and actions yield entirely to a confirmation block during the refetch. This prevents the user from taking actions on an appointment that's about to change.
- **Landed state (4B) shows deposit as "carried over":** Not "paid" or "refunded" — the deposit moved with the customer to the new slot.

### Resolved open questions

1. **Error feedback pattern → Inline (2B).** The failure belongs to the control the customer just touched, so the message reads best directly under it, inside the card's own hairline rhythm, and clears on the next good toggle. No new primitives needed.
2. **Matched state — show offered time? → No (keeping current design).** The matched state points the customer to their texts with "Check your texts" subtitle and "Reply to the text to take it" copy. The SMS contains the offered time. This keeps the manage page as a read-only status display in the matched state, not a second acceptance surface.

## Files

| File | Change |
|------|--------|
| `src/app/manage/[token]/page.tsx` | Pass tier + alert data to view component |
| `src/components/manage-booking-view.tsx` | Add Sooner Alert section (conditionally rendered) |

## Acceptance criteria

- [ ] Section hidden for non-top-tier customers (state 1D — no trace)
- [ ] Section hidden for cancelled appointments (state 3A — rose "Cancelled" pill, "Book again" only)
- [ ] Section hidden for past/settled appointments (state 3B — green "Settled" pill, "Book again" only)
- [ ] Toggle creates/cancels alert via API (states 1A ↔ 1B)
- [ ] Active state shows "WATCHING FOR EARLIER SLOTS" green status indicator with dot prefix
- [ ] Matched state replaces toggle with SMS icon + "Sent" pill (state 1C)
- [ ] Matched state subtitle reads "Check your texts" (not "Text me if something opens up")
- [ ] Matched state copy includes "Reply to the text to take it — this booking stays as it is until you do."
- [ ] No mention of tiers, scoring, or other customers in any copy
- [ ] Optimistic update: toggle flips instantly and locks, "Saving…" with spinner (state 2A)
- [ ] Error rolls back toggle and shows inline error: "Couldn't save that just now. Try again." (state 2B)
- [ ] Swap-in-progress shows confirmation takeover block with old time struck through and new time (state 4A)
- [ ] Swap landed shows dismissible green note "Moved from {date}" and deposit reads "carried over" (state 4B)
- [ ] After swap lands, alert section resets to OFF state (1A), ready for reuse
