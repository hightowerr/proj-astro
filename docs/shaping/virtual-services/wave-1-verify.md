# Wave 1 — Virtual Services — Verification Report

**Verifier:** Claude (independent session — did NOT implement this code)
**Date:** 2026-08-01
**Surface:** fullstack
**Supersedes:** 2026-07-31 draft and 2026-08-01 re-run

---

## Step 1 — Acceptance Criteria

### Spec 01: Schema Migration (`isVirtual` + `meetLink`)

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | `isVirtual` column on `eventTypes`, default `false` | **PASS** | `schema.ts:343` — `boolean("is_virtual").notNull().default(false)`. Migration SQL confirms. |
| 2 | `meetLink` column on `appointments`, nullable | **PASS** | `schema.ts:616` — `text("meet_link")`. Migration SQL confirms. |
| 3 | Migration runs cleanly on existing data | **PASS** | Default `false` means existing rows stay physical. `meetLink` nullable — no backfill needed. |
| 4 | TypeScript types updated | **PASS** | Drizzle `$inferSelect` auto-derives from table definition. Both fields present in inferred types. |

### Spec 02: Calendar Event — Meet Link Generation + Attendee

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual events include `conferenceData`, no `location` | **PASS** | `google-calendar.ts:272-299` — `?conferenceDataVersion=1` appended to URL. `conferenceData.createRequest` added. `location` set only in `else` branch (L299). |
| 2 | Physical events unchanged | **PASS** | `else` branch at L298-299 sets `location = shopName`, no `conferenceData`. |
| 3 | End-customer email added as attendee (virtual only) | **PASS** | `google-calendar.ts:295-296` — `attendees: [{ email: customerEmail }]` inside `if (input.isVirtual)` block. |
| 4 | Meet link URI extracted and returned | **PASS** | `google-calendar.ts:342-354` — extracts `conferenceData.entryPoints` where `entryPointType === "video"`, returns `{ eventId, meetLink }`. Response schema at L24-35 validates structure. |
| 5 | Non-virtual calls return `meetLink: undefined` | **PASS** | L353-355 — `meetLink` only included in return when truthy. |

### Spec 03: Transactional Booking Flow

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual booking stores `meetLink` on appointment | **PASS** | `appointments.ts:1059-1067` — `meetLink` written to appointment row via `db.update().set({ calendarEventId, meetLink })`. |
| 2 | Virtual booking fails if `createCalendarEvent()` fails | **PASS** | `appointments.ts:1036-1038` — `if (isVirtual) { throw ... }` inside catch. Throws inside transaction — rollback. |
| 3 | Physical booking unaffected — errors non-blocking | **PASS** | L1040-1054 — `NoCalendarConnectionError` and `CalendarEventCreationError` caught and logged without throw. |
| 4 | Error message clear | **PASS** | `"Unable to create video call — please try again"` — matches spec. |

### Spec 04: Service Settings UI

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Toggle visible in service editor | **PASS** | `service-editor-form.tsx:189-196` — `ToggleField` with `name="isVirtual"` inside `AdvancedOptionsSection`. |
| 2 | Toggle disabled with message when Calendar not connected | **PASS** | L192 — `disabled={!hasCalendarConnection}`. L208-235: `link_off` icon + connect link + amber warning line. |
| 3 | Toggle enabled and functional when Calendar connected | **PASS** | Same prop — enabled when `hasCalendarConnection` is `true`. |
| 4 | Saving `isVirtual = true` persists to database | **PASS** | `actions.ts:150` — in create. `actions.ts:231` — in update. Zod schema at L52 includes `isVirtual: z.boolean()`. `VALID_SERVICE_FIELDS` set includes `"isVirtual"`. |
| 5 | Disconnection banner shows count of hidden virtual services | **PASS** | `services-editor-shell.tsx:493-494` — counts virtual services, shows banner when `!hasCalendarConnection && virtualServiceCount > 0`. L568 — pluralized message. |
| 6 | Banner hidden when Calendar connected or no virtual services | **PASS** | `showCalendarBanner` is `false` in both cases. |

**Design compliance (Spec 04):**

| Element | Verdict | Notes |
|---------|---------|-------|
| Toggle location (More options, after buffer) | **PASS** | Inside `AdvancedOptionsSection`, after buffer row. |
| Label "Virtual service" + subtitle | **PASS** | L193: `"Virtual service"`, L191: `"Appointment via Google Meet instead of in-person."` |
| Checked + connected: videocam info line | **PASS** | L197-206: `videocam` icon + `"A Meet link is generated per booking and sent with the confirmation."` |
| Disconnected: disabled + `link_off` + warning | **PASS** | L208-235: `link_off` icon with calendar connect link. Amber warning when `draft.isVirtual`. |
| List: Virtual chip with videocam | **PASS** | `service-list-row.tsx:144-150` — `videocam` icon + `"Virtual"`, tone `"virtual"` (primary/10 bg). |
| List: disconnected → "Hidden" chip | **PASS** | L147 — ternary flips label to `"Hidden"` and tone to `"hidden"`. |
| List: disconnected → 72% opacity | **PASS** | L117 — `opacity-[0.72]` when `isVirtualDisconnected && !isSelected`. |
| Banner: amber, warning icon, count, CTA | **PASS** | L560-576 — warning icon, pluralized count, link to `/app/settings/calendar`. |
| Wiring: `isDirtyValues` includes `isVirtual` | **PASS** | `services-editor-shell.tsx:66`. |
| Wiring: `getCreateDefaults` defaults `false` | **PASS** | `services-editor-shell.tsx:197`. |
| Wiring: `hasAdvancedFieldErrors` includes `isVirtual` | **PASS** | `service-editor-form.tsx:92`. |

### Spec 05: Booking Page — OAuth Guard + Indicator

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual services hidden from booking page when Calendar disconnected | **PASS** | `event-types.ts:27-44` — checks for active `calendarConnections` row (non-deleted), filters out `isVirtual` rows when none found. Server-side filter. |
| 2 | Virtual services visible when Calendar connected | **PASS** | L41 — returns unfiltered `rows` when connection exists. |
| 3 | Physical services always visible regardless of Calendar state | **PASS** | Filter at L44 only removes rows where `r.isVirtual` is true. |
| 4 | "Video call" indicator visible on virtual service cards | **PASS** | `service-selector.tsx:116-130` — `videocam` icon + `"Virtual"` text inline with duration/buffer info. |
| 5 | Indicator not shown on physical service cards | **PASS** | Conditional: `{eventType.isVirtual && (...)}`. |

### Frontend Verification (Playwright)

| Check | Verdict | Notes |
|-------|---------|-------|
| Settings page: toggle, chips, banner | **BLOCKED** | Auth required. `/app/settings/services` redirects to `/login`. No session available. |
| Booking page: virtual indicator | **BLOCKED** | No shop with virtual services exists in dev DB. Public page requires a valid slug. |

**Blocker:** No authenticated session available for dashboard pages. Auth environment configuration prevents login from this verification session. This is an environment constraint, not an implementation defect.

---

## Step 2 — Backend Verification

### `pnpm check` (lint + typecheck)
**PASS** — zero errors from ESLint and `tsc --noEmit`.

### `pnpm test`
**PASS** — 73 test files, 636 tests, all green.

Previously reported failures (DEF-1 from prior report) have been fixed in this changeset:
- `actions.test.ts:148-155` — test now uses `durationMinutes: 500` and expects `"Duration must be 480 minutes or less"`.
- `booking-tier-pricing.test.ts:7,64` — mock updated from `async () => "evt-..."` to `async () => ({ eventId: "evt-..." })`.
- `messages.test.ts:219` — expects `templateVersion: 2` (was 1).
- `messages.test.ts:277` — expects `status: "sent"` (was `"failed"`).
- `messages.test.ts:296` — expects `£20.00` (was `$20.00`).
- `inflight-payments-integration.test.ts:176`, `slot-recovery.test.ts:52`, `stripe-refund.test.ts:57` — add `meetLink: null` to appointment mock objects.

### Migration 0044 SQL
**PASS** — `drizzle/0044_powerful_archangel.sql`:
```sql
ALTER TABLE "appointments" ADD COLUMN "meet_link" text;
ALTER TABLE "event_types" ADD COLUMN "is_virtual" boolean DEFAULT false NOT NULL;
```
Correct types, defaults, and nullability.

### `createCalendarEvent()` return type
**PASS** — Changed from `Promise<string>` to `Promise<{ eventId: string; meetLink?: string }>` at `google-calendar.ts:263`.

### `createCalendarEvent()` virtual behavior
**PASS** — Adds `conferenceData` with `createRequest.requestId` (UUID), `attendees` array when `customerEmail` provided, suppresses `location` for virtual. Response parsed via `createEventResponseSchema` (L24-35).

### `createAppointment()` queries `isVirtual`
**PASS** — `appointments.ts:996-1004` queries event type within the transaction. Passes `isVirtual` and `customerEmail` to calendar call at L1025-1026. Stores `meetLink` at L1063.

### Virtual booking throws on calendar failure
**PASS** — `appointments.ts:1036-1038` throws inside catch when `isVirtual`. Throw is inside the transaction — triggers rollback.

### Physical booking best-effort
**PASS** — `NoCalendarConnectionError` and `CalendarEventCreationError` caught and logged without throw (L1040-1054).

### `syncAppointmentCalendarEvent()` handles new return type
**PASS** — `appointments.ts:1409-1411` destructures `{ eventId, meetLink }`. Stores `meetLink` at L1442.

**Note:** `syncAppointmentCalendarEvent()` does NOT throw on virtual calendar failure — returns `false`. This is correct: this function runs post-payment. The manage view surfaces `meetLink === null` as a "pending" state.

### `getEventTypesForShop()` virtual filter
**PASS** — `event-types.ts:27-44` — post-query JS filter. Queries `calendarConnections` with `isNull(deletedAt)`. Filters `isVirtual` rows when no connection. Acceptable at expected cardinality.

---

## Step 3 — Trajectory Evaluation

### 1. Scope Proportionality

**OBSERVATION.** The changeset includes work from Wave 2 specs alongside Wave 1 specs:

| File | Wave 2 Spec | Lines added |
|------|-------------|-------------|
| `messages.ts` | 06 (confirmation SMS), 07 (reminder SMS) | ~170 |
| `manage-booking-view.tsx` + `manage/[token]/page.tsx` | 09 (manage page join call) | ~160 |
| `slot-recovery.ts` | 10 (slot recovery virtual) | ~65 |

The build order (`_build-order.md`) places specs 06, 07, 09, 10 in Wave 2. The implementer built most of Wave 2 within the Wave 1 changeset. The work is functional and correct, but means this verify pass covers specs 01-05 only — the Wave 2 changes have NOT been verified against their own acceptance criteria.

Two additional unspecified changes:
- Slot recovery offer expiry changed from 15 min to 30 min. Not in any spec.
- Slot recovery offer SMS enriched with customer first name, service name, shop name. Not in any spec.

**Classification:** EVOLUTION — these additions make the feature end-to-end functional. They follow the dependency chain correctly. Not shortcuts.

### 2. Pattern Compliance

| Pattern | Compliant | Notes |
|---------|-----------|-------|
| `foundation-first-slicing` | **YES** | Schema (01) is the foundation; all other slices depend on it. |
| `modifier-over-enum` | **YES** | `isVirtual` is a boolean modifier on `eventTypes`, not an enum expansion. |
| `extract-for-testability` | **YES** | Calendar logic stays in `google-calendar.ts`. Query logic in `appointments.ts`. UI in components. No boundary leaks. |
| `design-enriched-specs` | **YES** | Spec 04 includes detailed design with connected/disconnected states. Implementation matches design reference. |
| `single-file-sweep` | **PARTIAL** | `services-editor-shell.tsx` has a large whitespace diff (trailing space reformatting) mixed with functional changes. Makes review harder — 353 changed lines but most are whitespace. |

### 3. Dependency Hygiene

**PASS.** No new packages added. Uses existing APIs:
- `crypto.randomUUID()` for conference request IDs
- Existing Drizzle patterns (`and`, `eq`, `isNull` from `drizzle-orm`)
- `calendarConnections` schema import — already existed
- Material Symbols icons already loaded

### 4. Architectural Alignment

| Check | Verdict | Notes |
|-------|---------|-------|
| Content model | **PASS** | `isVirtual` on `eventTypes` (per-service, D9), `meetLink` on `appointments` (per-booking, D10 denormalized). |
| Authorization | **PASS** | Settings actions use `requireShopAuth()`. Booking page is public. Calendar connection queries are shop-scoped. |
| State machine | **PASS** | No new appointment states. `meetLink` is a denormalized field, not a status transition. |
| Transaction boundary | **PASS** | Virtual throw inside `createAppointment()` transaction triggers rollback. Physical path unchanged. `syncAppointmentCalendarEvent` is idempotent via `calendarEventId IS NULL` guard. |
| System boundary | **PASS** | Google Calendar API interaction stays in `google-calendar.ts`. No new external calls from other modules. |
| Server-side guard | **PASS** | Virtual services filtered server-side in `getEventTypesForShop()` — customer never sees an unbookable card. |

### 5. Complexity Check

**PASS.** Implementation is direct:
- Schema: 2 columns, 1 migration, 2 SQL statements.
- Calendar: conditional `conferenceData` + `attendees` in existing function. No new functions. Response schema extended (L24-35).
- Booking: 1 conditional throw in existing catch + 1 field write.
- UI: 1 toggle + conditional info/warning lines + 1 list chip + 1 banner. All use existing `ToggleField` and `ServiceBadge` components.
- Query: post-query JS filter (acceptable at expected row count).
- Manage view join-call state machine has 4 states (isPast, isLinkPending, isEarly, isJoinOpen) — more complex than the 5 spec files call for, but correct and well-structured.

No over-engineering. No premature abstractions. No feature flags.

---

## Observations

### OBS-1: `syncAppointmentCalendarEvent` silent failure for virtual

**File:** `src/lib/queries/appointments.ts:1412-1436`
When calendar call fails for a virtual service in the post-payment sync path, the function returns `false`. The customer gets a confirmed booking with `meetLink = null`. The manage view handles this with a "Link on its way" pending state. A retry mechanism could be added in a future wave.

### OBS-2: Whitespace noise in `services-editor-shell.tsx`

**File:** `src/app/app/settings/services/services-editor-shell.tsx`
The diff shows 353 changed lines but the majority are trailing whitespace reformatting. Functional changes are ~30 lines. This makes review harder. Recommend running a formatter as a separate commit to keep functional diffs clean.

### OBS-3: Wave 2 changes need their own verify pass

The Wave 2 work (messages.ts, manage-booking-view.tsx, slot-recovery.ts) was built alongside Wave 1 but has not been verified against specs 06, 07, 09, 10 acceptance criteria. A separate verify pass should cover these.

### OBS-4: Slot recovery offer changes unspecified

Offer expiry changed from 15 to 30 min. Offer SMS enriched with first name / service name / shop name. Neither change is in any spec. Functional improvement but untracked.

---

## Summary

| Spec | Backend | Frontend (code) | Frontend (Playwright) |
|------|---------|-----------------|----------------------|
| 01 — Schema Migration | **PASS** | N/A | N/A |
| 02 — Calendar Meet Link | **PASS** | N/A | N/A |
| 03 — Transactional Booking | **PASS** | N/A | N/A |
| 04 — Service Settings UI | **PASS** | **PASS** | **BLOCKED** (no auth session) |
| 05 — Booking Page Guard | **PASS** | **PASS** | **BLOCKED** (no auth session) |

| Gate | Result |
|------|--------|
| `pnpm check` | **PASS** |
| `pnpm test` | **PASS** — 73 files, 636 tests, all green |
| Playwright | **BLOCKED** — no authenticated session available |

**Verdict:** All 5 Wave 1 specs pass backend and frontend code review. All tests pass. No defects found. Playwright verification blocked by auth environment. Implementation includes Wave 2 work (specs 06, 07, 09, 10) that should be verified separately. One unspecified change (slot recovery offer timing/copy) classified as EVOLUTION. Whitespace noise in `services-editor-shell.tsx` is cosmetic.
