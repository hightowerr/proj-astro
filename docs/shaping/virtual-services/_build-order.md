# Virtual Services — Build Order

## Dependency Graph

```
01 (schema migration)              — independent
├── 02 (calendar Meet link)        — depends on 01
│   └── 03 (transactional booking) — depends on 01, 02
│       ├── 06 (confirmation SMS)  — depends on 01, 03
│       ├── 07 (reminder SMS)      — depends on 01, 03
│       ├── 08 (reminder email)    — depends on 01, 03
│       ├── 09 (manage page)       — depends on 01, 03
│       └── 10 (slot recovery)     — depends on 01, 02, 03
├── 04 (service settings UI)       — depends on 01
└── 05 (booking page guard)        — depends on 01
```

## Phased Build Order

### Wave 1 — Schema + Calendar + Booking Flow (sequential chain + parallel UI)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 01 | Schema migration (`isVirtual` + `meetLink`) | none | `schema.ts`, `drizzle/migrations/` |
| 02 | Calendar Meet link generation + attendee | 01 | `google-calendar.ts` |
| 03 | Transactional booking flow for virtual | 01, 02 | `queries/appointments.ts` |
| 04 | Service settings UI — toggle + guards | 01 | `services-editor-shell.tsx`, `services/page.tsx` |
| 05 | Booking page — OAuth guard + "Video call" indicator | 01 | `event-types.ts`, `book/[slug]/page.tsx`, `service-selector.tsx` |

**Parallelism:** 04 and 05 can run in parallel with 02→03 (they only need 01). The 01→02→03 chain is sequential.

```
         ┌── 04 (settings UI)
01 ──┬───┤
     │   └── 05 (booking page)
     │
     └── 02 → 03 (calendar → booking flow)
```

### Wave 2 — ShowUp-Native Surfaces (all parallel)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 06 | Confirmation SMS — virtual variant | 01, 03 | `messages.ts` (L237-363) |
| 07 | Reminder SMS — virtual variant | 01, 03 | `messages.ts` (L498-619) |
| 08 | Reminder email — virtual variant | 01, 03 | `messages.ts` (L372-496) |
| 09 | Manage page — "Join call" link | 01, 03 | `manage/[token]/page.tsx`, `manage-booking-view.tsx` |
| 10 | Slot recovery — virtual copy + offer loop guard | 01, 02, 03 | `slot-recovery.ts`, offer loop route |

**Parallelism:** All 5 specs in Wave 2 can run in parallel — they share the same prerequisites (schema + booking flow) but touch different files with no overlap.

## Critical Path

```
01 (schema) → 02 (calendar) → 03 (booking flow) → 10 (slot recovery)
```

Longest sequential chain: **4 specs, across both waves**.

Alternate chain of same length: `01 → 02 → 03 → {06, 07, 08, 09}` (any of the messaging specs).

**Wave 1 wall clock** is gated by the 01→02→03 chain (04 and 05 finish earlier).
**Wave 2 wall clock** is gated by whichever of the 5 parallel specs takes longest.

---

## Design Briefs

### Pages impacted

| Page | Component | What changes | Spec |
|------|-----------|-------------|------|
| `/app/settings/services` | `ServicesEditorShell` (editor panel) | `isVirtual` toggle with Calendar OAuth gate + disabled state message | 04 |
| `/app/settings/services` | `ServicesEditorShell` (list panel) | Disconnection banner when Calendar off + virtual services exist | 04 |
| `/book/[slug]` | `ServiceSelector` | "Video call" badge/icon on virtual service cards | 05 |
| `/manage/[token]` | `ManageBookingView` | "Join call" button replacing location section for virtual | 09 |
| SMS (no page) | Confirmation SMS template | Virtual: Meet link replaces "at {{shop_name}}" | 06 |
| SMS (no page) | Reminder SMS template | Virtual: "video call" + Meet link | 07 |
| Email (no page) | Reminder email template | Virtual: "Join call" CTA + "video call" subject | 08 |
| SMS (no page) | Slot recovery offer SMS | Virtual: "video call" copy variant | 10 |

### Mockups needed (3 total)

**Mockup 1: Service editor — `isVirtual` toggle**
- Toggle switch below duration/buffer in the service editor (right pane)
- Label: "Virtual service" / subtitle: "Appointment via Google Meet instead of in-person"
- Disabled state: greyed toggle, "Connect Google Calendar to offer virtual services" with link
- Banner in list pane: warning-style, "N virtual services are hidden — reconnect Google Calendar"

**Mockup 2: Booking page — Video call indicator**
- Small badge on virtual service cards in the service selector
- Camera icon or "Video call" text label, same visual weight as the duration badge
- Physical services unchanged

**Mockup 3: Manage page — Join call**
- "Join call" button/link replacing shop location context for virtual appointments
- External link or video icon. Same visual weight as cancel button.
- Always visible (no time-gating)

---

## Document Updates Needed

> Do NOT apply yet — apply during Phase 5 (RETRO) of the feature loop.

### `docs/context/architecture-context.md`

**§ Schema — eventTypes table:**
Add `isVirtual` column to the documented schema.

**§ Schema — appointments table:**
Add `meetLink` column to the documented schema.

**§ Key Flows — NEW: Virtual Booking Flow:**
```
### Virtual Booking

1. Merchant creates a service with `isVirtual = true` (requires active Calendar OAuth)
2. Customer selects virtual service on booking page (shown with "Video call" indicator)
3. Booking flow calls `createCalendarEvent()` with `conferenceData` — this is TRANSACTIONAL
   for virtual (booking fails if calendar call fails; physical keeps fire-and-forget)
4. Calendar API returns Meet link in `conferenceData.entryPoints[0].uri`
5. Meet link stored on appointment row as `meetLink`
6. End-customer added as calendar event attendee → Google sends invite with Meet link
7. Confirmation SMS includes Meet link (replacing location)
8. Manage page shows "Join call" link (always visible)
9. Reminders (SMS + email) include Meet link
```

**§ Key Flows — Calendar Disconnection (update existing):**
Add: "When Calendar OAuth disconnects: virtual services hidden from booking page, settings toggle disabled, slot recovery skips virtual openings. Existing virtual appointments unaffected (Meet links denormalized on appointment row)."

**§ Invariants — NEW:**
```
N. **Virtual bookings require Calendar OAuth at three entry points** — service settings toggle,
   booking page query, and slot recovery offer loop all check for active calendar connection
   before allowing virtual service creation/display/offering. `src/lib/google-calendar.ts`,
   `src/lib/queries/event-types.ts`, `src/lib/slot-recovery.ts`.

N+1. **Calendar call is transactional for virtual, best-effort for physical** — when
     `isVirtual = true`, calendar event creation failure rolls back the booking.
     `src/lib/queries/appointments.ts`.
```

### `docs/context/progress-tracker.md`

After loop completion, add to **Completed** section:
```
- **Virtual Services (Google Meet)** — 10 specs, 2 waves. Wave 1: schema migration,
  calendar conferenceData + attendee, transactional booking flow, service settings UI
  with OAuth gate, booking page guard + "Video call" indicator. Wave 2: confirmation SMS,
  reminder SMS, reminder email, manage page "Join call", slot recovery virtual copy + 
  offer loop guard. Modified files: schema.ts, google-calendar.ts, queries/appointments.ts,
  services-editor-shell.tsx, services/page.tsx, event-types.ts, book/[slug]/page.tsx,
  messages.ts, manage-booking-view.tsx, manage/[token]/page.tsx, slot-recovery.ts.
```

### `docs/context/current-issues.md`

Move "Consultant use case: onboarding defaults 60-minute slots; no consulting business type" to **Resolved** with note: "Virtual services shipped as a delivery mode toggle (`isVirtual`) on event types — no new business type needed. Consulting is not a target market; virtual is a value-add for existing physical-service merchants."

### `docs/context/roadmap.md`

Move "Google Meet consultation option" from **Parked** to **Shipped** with implementation summary.
