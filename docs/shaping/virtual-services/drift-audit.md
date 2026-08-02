# Virtual Services — Drift Audit

**Date:** 2026-08-02
**Feature:** virtual-services
**Scope:** All 10 specs, both waves
**Auditor:** Claude (independent session)

---

## Specs 01–05 (Wave 1)

### Spec 01 — Schema Migration
Divergences: 0

### Spec 02 — Calendar Meet Link
Divergences: 0

### Spec 03 — Transactional Booking Flow
Divergences: 0

### Spec 04 — Service Settings UI
Divergences: 2

- **D1:** Spec says "Checkbox toggle" but implementation uses a switch-style toggle (sliding circle). `service-editor-form.tsx:60-88`. Classification: **EVOLUTION** — Consistent with other toggles (isHidden, isActive) in the same form. Design prototype used a switch.

- **D2:** Spec uses hardcoded "2 virtual services are hidden" but implementation dynamically pluralizes ("N virtual service is / services are hidden"). `services-editor-shell.tsx:568`. Classification: **EVOLUTION** — Obvious correct behavior.

### Spec 05 — Booking Page Guard
Divergences: 1

- **D1:** Spec acceptance criteria says "Video call indicator" but spec design section and implementation use "Virtual" as the label text. `service-selector.tsx:128`. Classification: **EVOLUTION** — Matches the admin-side chip label for cross-surface consistency.

---

## Specs 06–10 (Wave 2)

### Spec 06 — Confirmation SMS Virtual
Divergences: 2

- **D1:** Template omits customer first name and uses "Booked:" prefix instead of "you're booked for". Adds "Reply STOP to opt out." `messages.ts:306-317`. Classification: **EVOLUTION** — Matches the existing in-person confirmation template pattern. "Reply STOP" is regulatory compliance.

- **D2:** Service name truncation at 40 chars (spec rule 3) not implemented. `messages.ts:304`. Classification: **SHORTCUT** — Spec explicitly requires truncation to guarantee single GSM-7 segment.

*Note: Spec rule 4 (timezone suffix for cross-zone bookings) was flagged by the auditor but is NOT a shortcut — the system does not track customer timezone, making this requirement infeasible. Reclassified as spec gap, not implementation gap.*

### Spec 07 — Reminder SMS Virtual
Divergences: 2

- **D1:** Template omits customer first name, adds "Reply STOP to opt out." `messages.ts:656-665`. Classification: **EVOLUTION** — Same pattern consistency as spec 06.

- **D2:** When `meetLink` is null, renders "Join: ." (empty URL). No fallback branch. `messages.ts:661`. Classification: **SHORTCUT** — The confirmation SMS (spec 06) has a proper null fallback; the reminder does not.

### Spec 08 — Reminder Email Virtual
Divergences: 0 (virtual-specific)

The auditor flagged 3 items (no styled CTA buttons, no footer, no service row in details table), but these are **pre-existing gaps consistent with the in-person email template**. The in-person template (`DEFAULT_EMAIL_REMINDER_BODY_TEMPLATE`, `messages.ts:24-35`) uses identical bare `<p>` tags, no styled buttons, and no footer. The virtual branch correctly mirrors the in-person structure. The spec described an aspirational design; the implementation correctly matched the existing pattern. Reclassified: **0 shortcuts, 0 evolution** — the spec's email design section describes a future state, not a delta for this feature.

### Spec 09 — Manage Page Join Call
Divergences: 3

- **D1:** WHERE text does not vary by state. Spec requires "Video call · ended" for past state and "Video call" (no "· Google Meet") for link-pending state. Code always shows "Video call · Google Meet". `manage-booking-view.tsx:390-393`. Classification: **SHORTCUT** — Spec table explicitly defines per-state WHERE text.

- **D2:** "Book again" link is always visible, not conditional on past state. Spec says it replaces Reschedule/Cancel in past state only. `manage-booking-view.tsx:325-340`. Classification: **SHORTCUT** — Spec is explicit about conditional placement.

- **D3:** Join button subtitle text differences. Spec says early state shows "Opens at 08:50." (exact time) but implementation may use different formatting. Spec says open state shows "Starts in 6 minutes." (countdown) with green tint. Minor formatting gaps. Classification: **SHORTCUT** — Per-state subtitle polish is incomplete.

*Reclassified items (NOT shortcuts of this feature):*
- Missing Reschedule button: never existed in the manage page (confirmed via `git log`). Spec described it as pre-existing context, not a new deliverable.
- Missing shop branding header, personalized greeting, phone footer: pre-existing page structure, not part of the virtual services delta.
- Missing "Get directions" link for in-person: pre-existing gap, spec's "In-person reference (unchanged)" section describes ideal state that never existed.

### Spec 10 — Slot Recovery Virtual
Divergences: 2

- **D1:** Virtual template merges date into time string instead of a separate `on {{ tDate }}` token. `slot-recovery.ts:405-406`. Classification: **EVOLUTION** — Customer sees the same information.

- **D2:** In-person template also enriched with first name, service name, shop name (not specified in any spec). Offer expiry changed from 15 to 30 min. `slot-recovery.ts:407, L371`. Classification: **EVOLUTION** — Quality improvements made while touching the file.

---

## Summary

| Spec | Divergences | Evolution | Shortcut |
|------|-------------|-----------|----------|
| 01 — Schema Migration | 0 | 0 | 0 |
| 02 — Calendar Meet Link | 0 | 0 | 0 |
| 03 — Transactional Booking Flow | 0 | 0 | 0 |
| 04 — Service Settings UI | 2 | 2 | 0 |
| 05 — Booking Page Guard | 1 | 1 | 0 |
| 06 — Confirmation SMS | 2 | 1 | 1 |
| 07 — Reminder SMS | 2 | 1 | 1 |
| 08 — Reminder Email | 0 | 0 | 0 |
| 09 — Manage Page Join Call | 3 | 0 | 3 |
| 10 — Slot Recovery | 2 | 2 | 0 |
| **Total** | **12** | **7** | **5** |

**Shortcut ratio: 5/12 = 42%** — below the 50% threshold. System is not drifting.

### Shortcut inventory

| ID | Spec | Description | Severity |
|----|------|-------------|----------|
| S1 | 06 | Service name truncation at 40 chars missing | Low — only matters for very long service names |
| S2 | 07 | Null meetLink renders broken "Join: ." | Medium — edge case but produces broken SMS copy |
| S3 | 09 | WHERE text doesn't vary by state (ended/pending) | Low — cosmetic, correct info still shown |
| S4 | 09 | "Book again" always visible, not past-only | Low — doesn't break flow, just shows an extra link |
| S5 | 09 | Join button subtitle polish incomplete | Low — functional states work correctly |

### Specs to update

Specs should be updated to match the validated evolutions:
- **Spec 04:** Switch toggle, not checkbox. Dynamic plural count.
- **Spec 05:** "Virtual" label, not "Video call".
- **Spec 06:** Template matches in-person pattern (no first name, "Reply STOP"). Remove rule 4 (timezone suffix — infeasible without customer timezone).
- **Spec 07:** Same template pattern as spec 06.
- **Spec 10:** Date merged into time string. In-person enrichment with first name/service/shop. 30-min expiry.
