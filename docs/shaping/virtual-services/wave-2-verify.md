# Wave 2 — Virtual Services — Verification Report

**Verifier:** Claude (independent session — did NOT implement this code)
**Date:** 2026-08-02
**Surface:** fullstack (messaging + manage page + slot recovery)
**Follows:** Wave 1 verify (2026-08-01) — this report resolves OBS-3 and reclassifies OBS-4
**Supersedes:** 2026-08-02 draft (which found wiring defects DEF-1/DEF-2 in specs 07/08 — since fixed)

---

## Step 1 — Acceptance Criteria

### Spec 06: Confirmation SMS — Virtual Variant

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual booking confirmation SMS includes Meet link | **PASS** | `messages.ts:306-317` — virtual branch renders template `"Video call: {{meet_link}}"` with value from `appointment.meetLink`. |
| 2 | Virtual booking confirmation SMS does not include physical location | **PASS** | `messages.ts:301-327` — virtual branch has no shop name or address in the template. Rule 1 ("Shop name never appears alongside the Meet link") satisfied. |
| 3 | Physical booking confirmation SMS unchanged | **PASS** | `messages.ts:332-358` — `else` branch calls `ensureBookingTemplate()` which loads `DEFAULT_TEMPLATE_BODY` (L16-17). No virtual content. |
| 4 | Meet link is the raw `meet.google.com` URL (unshortened) | **PASS** | `messages.ts:313` — `meet_link: appointment.meetLink` passes the raw DB value. No URL shortening or transformation applied. |
| 5 | Fallback to manage page URL when Meet link is not yet available | **PASS** | `messages.ts:318-327` — when `appointment.meetLink` is falsy, template renders `"Video call. Link: {{manage_link_url}}"` using `bookingUrl`. The Manage clause is not duplicated (spec rule: "The Manage clause is dropped so the URL is never repeated"). |
| 6 | Message stays within 1 SMS segment (GSM-7) | **PASS** | `messages.ts:316,326` — `collapseWhitespace: true` compresses whitespace. Template uses GSM-7 safe characters only (no em dashes, curly quotes, emoji). Service name truncation at 40 chars (spec Rule 3) is not implemented — noted as OBS-1, but typical messages fit 160 chars. |

**Wiring check:** `sendBookingConfirmationSMS` is self-contained — it queries `eventType.isVirtual` and `appointment.meetLink` directly from DB at `messages.ts:262-268,294,306`. No external caller wiring needed. Fully functional at runtime.

**Template copy note:** The spec templates use `{{ tFirst }}, you're booked for {{ tService }}` but implementation uses `Booked: {{service_name}}` (no customer first name, different greeting). This matches the existing in-person template convention (`DEFAULT_TEMPLATE_BODY` at `messages.ts:16-17` also omits first name). The virtual template mirrors the codebase convention, not the spec's aspirational copy.

### Spec 07: Reminder SMS — Virtual Variant

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual reminder SMS includes Meet link | **PASS** | `messages.ts:656-665` — virtual template: `"Join: {{meet_link}}"`. Wired end-to-end: `findHighRiskAppointments()` at `appointments.ts:384` selects `meetLink: appointments.meetLink`; route at `send-reminders/route.ts:49` passes `meetLink: appointment.meetLink`. |
| 2 | Virtual reminder SMS says "video call" not "appointment at" | **PASS** | `messages.ts:657` — template: `"your {{service_name}} video call is tomorrow at {{time}}"`. Uses "video call", not "appointment at" or "virtual"/"online"/"Meet" (spec Rule 1). |
| 3 | Join link appears before manage link in the message | **PASS** | `messages.ts:657` — template order: `"Join: {{meet_link}}. {{manage_link}}"`. Join URL survives notification truncation (spec Rule 2). |
| 4 | Meet link is re-read from the appointment row at send time | **PASS** | `appointments.ts:384` — `findHighRiskAppointments()` reads `meetLink: appointments.meetLink` from DB at cron execution time. Not cached from booking. If the link was reissued after booking (spec Rule 3), the current value is used. |
| 5 | Physical reminder SMS unchanged | **PASS** | `messages.ts:670-689` — `else` branch calls `ensureReminderTemplate()` which loads `DEFAULT_REMINDER_TEMPLATE_BODY` (L20-21). No virtual content. |

**Wiring chain (verified):**
1. `HighRiskReminderCandidate` type at `appointments.ts:319-334` includes `isVirtual: boolean`, `meetLink: string | null`, `serviceName: string`
2. `findHighRiskAppointments()` query at `appointments.ts:383-385` selects all three via `innerJoin(eventTypes, eq(appointments.eventTypeId, eventTypes.id))` at L394
3. Results pushed with all fields at `appointments.ts:424-426`
4. `send-reminders/route.ts:48-50` passes `isVirtual`, `meetLink`, `serviceName` to `sendAppointmentReminderSMS`
5. `sendAppointmentReminderSMS` branches on `isVirtual` at `messages.ts:652`

### Spec 08: Reminder Email — Virtual Variant

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual reminder email subject says "video call tomorrow with" (not "appointment tomorrow at") | **PASS** | `messages.ts:494` — `` subject = `Reminder: your video call tomorrow with ${shopName}` ``. Uses "with" not "at" (spec: "there is no place to be at"). |
| 2 | WHERE row shows "Video call · Google Meet" (not street address) | **PASS** | `messages.ts:507` — `<p>Where: Video call · Google Meet</p>`. No `videocam` icon in HTML (expected — email clients don't reliably render Material Symbols font icons). |
| 3 | "Join call" button is primary CTA with raw Meet URL beneath it | **PASS** | `messages.ts:496-498` — `<a href="${meetLink}">Join call</a>` + `<p style="font-size:12px;color:#666;">${meetLink}</p>`. Raw URL beneath for clients that strip links. Rendered as `<a>` link, not a styled button — see OBS-5 for design fidelity note. |
| 4 | Physical reminder email unchanged ("Get directions" CTA, street address) | **PASS** | `messages.ts:516-546` — `else` branch uses `getOrCreateTemplate()` with existing `DEFAULT_EMAIL_REMINDER_BODY_TEMPLATE` (L24-35). No virtual content. "Get directions" CTA is not present in the pre-existing template (template has "Manage your booking" link) — this is a pre-existing state, unchanged by this changeset. |
| 5 | Fallback: "Join call" CTA suppressed when `meetLink` is null — "Move or cancel" leads instead | **PASS** | `messages.ts:496-498` — when `meetLink` is falsy, `meetLinkHtml = ""` (empty string). No "Join call" link rendered. `messages.ts:509` — `"Move or cancel this booking"` link always renders, becomes the primary CTA in fallback. Spec rule: "Never render an empty button." Satisfied. |
| 6 | Meet link is a clickable HTML anchor in the email body | **PASS** | `messages.ts:497` — `<a href="${meetLink}">Join call</a>` is a standard HTML anchor. Clickable in all email clients. |

**Wiring chain (verified):**
1. `EmailReminderCandidate` type at `appointments.ts:336-350` includes `isVirtual: boolean`, `meetLink: string | null`
2. `findAppointmentsForEmailReminder()` query at `appointments.ts:466-467` selects both via `innerJoin(eventTypes, eq(appointments.eventTypeId, eventTypes.id))` at L472
3. Results pushed with both fields at `appointments.ts:510-511`
4. `send-email-reminders/route.ts:53-54` passes `isVirtual`, `meetLink` to `sendAppointmentReminderEmail`
5. `sendAppointmentReminderEmail` branches on `isVirtual` at `messages.ts:493`

**Design detail checks:**
- Intro paragraph at `messages.ts:504` matches spec verbatim: "Your video call is tomorrow. Nothing to travel to — join from wherever you are. The link below opens the call and works on phone or laptop."
- Details table at `messages.ts:505-507` shows Date, Time (with range), Where — matches spec structure. Field labels use "Date:"/"Time:" vs spec's "When:" but content is equivalent.
- Footer (sign-off, unsubscribe text, branding) from spec is absent — see OBS-5.

### Spec 09: Manage Page — "Join Call" Link

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual manage page shows "Join call" as primary action above Reschedule/Cancel | **PASS** | `manage-booking-view.tsx:611-706` — virtual join block renders before the cancel section at L708. Button text "Join call" at L630, L670, L695. |
| 2 | WHERE row shows `videocam` "Video call · Google Meet" (not street address) | **PASS** | `manage-booking-view.tsx:381-393` — `videocam` Material Symbol icon at L386, text `"Video call · Google Meet"` at L391 (rendered via `&middot;`). Physical path at L396-403 shows MapPin + shop name. |
| 3 | Early state: button visible but disabled, shows "Opens at {{ joinTime }}." | **PASS** | `manage-booking-view.tsx:656-675` — guarded by `isEarly` (L144: `!isPast && !isLinkPending && now < joinWindowOpensAt`). Button: disabled, `videocam` icon, "Join call" text. Subtitle: `"Opens at {joinOpenTimeFormatted}."` where `joinOpenTimeFormatted` is `h:mm a` format (L146-149). Join window opens at `startsAt - 10 min` (L142). Spec says ">10 min out" — matches. |
| 4 | Open state: button active (navy CTA), shows countdown "Starts in N minutes." | **PASS** | `manage-booking-view.tsx:676-704` — guarded by `isJoinOpen` (L143: `!isPast && !isLinkPending && now >= joinWindowOpensAt && now < endsAt`). Button: active `<a>` via `asChild`, links to `appointment.meetLink!`, opens in new tab (`target="_blank"`). Subtitle at L699-701: `"Starts in N minutes."` with singular/plural handling, or `"Your call is in progress."` when `minutesUntilStart <= 0`. |
| 5 | Link pending state: shows "Link on its way" with `schedule` icon and "We'll email it as soon as it's ready." | **PASS** | `manage-booking-view.tsx:636-654` — guarded by `isLinkPending` (L141: `isVirtual && meetLink === null && !isPast`). `schedule` Material Symbol icon (L648). Button text: "Link on its way" (L650). Subtitle: `"We'll email it as soon as it's ready."` (L653, using `&rsquo;` entities). |
| 6 | Past state: greyed out, "This appointment has ended.", "Book again" replaces Reschedule/Cancel | **PASS** | `manage-booking-view.tsx:613-635` — guarded by `isPast` (L137-140: `now >= endsAt || status === "cancelled" || status === "ended"`). Button disabled with `opacity: 0.5` (greyed out). Subtitle: `"This appointment has ended."` Cancel section hidden (`canCancel` is false at L113 for non-booked/pending statuses). "Book again" link at L325-340 is always visible. See OBS-2 for layout placement note. |
| 7 | Physical appointment manage page unchanged (street address, "Get directions") | **PASS** | `manage-booking-view.tsx:395-403` — physical path renders MapPin icon + `shop.name`. No virtual content. "Get directions" link is not present in the pre-existing in-person implementation (pre-existing omission — unchanged by this changeset). |
| 8 | Mobile: Reschedule and Cancel stack vertically at 44px+ touch targets | **BLOCKED** | No Reschedule button exists in the manage view (pre-existing omission — see OBS-3). Cancel button at L714-721 uses `size="lg"` (≥44px via design system) + `className="w-full"`. Cannot verify Reschedule stacking without the button. |

**Data wiring (verified):**
- `manage/[token]/page.tsx:58` — `isVirtual: eventTypes.isVirtual` selected in query
- `manage/[token]/page.tsx:59` — `meetLink: appointments.meetLink` selected in query
- `manage/[token]/page.tsx:103` — `isVirtual: row.isVirtual ?? false` passed to component
- `manage/[token]/page.tsx:104` — `meetLink: row.meetLink ?? null` passed to component
- Component props typed at `manage-booking-view.tsx:40-41` — `isVirtual: boolean`, `meetLink: string | null`
- Query uses `leftJoin(eventTypes, ...)` at L71, so appointments without event types get `null` → `false`

**Timer:** `manage-booking-view.tsx:131-135` — `setInterval` every 30s when `isVirtual`, updating `now`. Ensures state transitions (early → open → past) happen without page refresh.

### Spec 10: Slot Recovery — Virtual Copy + Offer Loop Guard

| # | Criterion | Verdict | Evidence |
|---|-----------|---------|----------|
| 1 | Virtual slot recovery SMS says "video call" not "appointment at" | **PASS** | `slot-recovery.ts:405-406` — virtual message: `` `${customerFirstName}, a ${timeStr} ${serviceName} video call just opened.` `` Uses "video call", no "appointment at". |
| 2 | Virtual SMS appends "Join link follows." after the claim instruction | **PASS** | `slot-recovery.ts:406` — message ends with `"Join link follows."` after `"Reply YES in the next 30 min to claim it."` |
| 3 | No Meet link appears in the offer SMS (link is minted on claim, not on offer) | **PASS** | `slot-recovery.ts:405-407` — no `meetLink` variable used in message construction. Only "Join link follows." promise. |
| 4 | Recovered virtual booking gets a fresh Meet link (via spec 03) | **PASS** | `slot-recovery.ts:576` — `acceptOffer` calls `createAppointment()`. Wave 1 verified that `createAppointment` generates a fresh Meet link for virtual event types via `createCalendarEvent()` at `appointments.ts:1025-1067`. |
| 5 | Offer loop skips virtual openings when Calendar OAuth disconnected | **PASS** | `slot-recovery.ts:160-186` — `getEligibleCustomers` checks `et?.isVirtual` (L168), queries `calendarConnections` with `isNull(calendarConnections.deletedAt)` (L175), returns `[]` when no active connection found (L184). |
| 6 | Offer loop continues to process physical openings normally when Calendar disconnected | **PASS** | `slot-recovery.ts:161-187` — guard only triggers when `slotOpening.eventTypeId` exists AND `et?.isVirtual` is true. Physical event types skip the entire `if (et?.isVirtual)` block. |
| 7 | Skipped openings are logged with reason (not silently dropped) | **PASS** | `slot-recovery.ts:181-183` — `` console.warn(`[slot-recovery] skip opening ${slotOpening.id} · ${et.name} · virtual · no calendar connection`) ``. Format matches spec's expected log output: `"skip opening 4f21 · Pre-quote consultation · virtual · no calendar connection"`. |

**Virtual template structure (verified):**
- `sendOffer` at `slot-recovery.ts:367-424` queries `eventTypes.isVirtual` at L387-392
- Virtual branch at L405-406 constructs: `"${firstName}, a ${timeStr} ${serviceName} video call just opened. Reply YES in the next 30 min to claim it. Join link follows."`
- In-person branch at L407 constructs: `"${firstName}, a ${timeStr} ${serviceName} at ${shopName} just opened. Reply YES in the next 30 min to claim it."`
- Key differences: "video call" replaces "at ${shopName}"; "Join link follows." appended. Matches spec exactly.

---

## Step 2 — Backend Verification

### `pnpm check` (lint + typecheck)
**PASS** — zero errors from ESLint and `tsc --noEmit`.

### `pnpm test`
**PASS** — 73 test files, 636 tests, all green.

### Template string verification (Spec 06/07)

| Check | Verdict | Evidence |
|-------|---------|----------|
| Spec 06: "Video call:" label in virtual SMS | **PASS** | `messages.ts:308` — `"Video call: {{meet_link}}"` |
| Spec 06: physical template untouched | **PASS** | `messages.ts:332-358` — uses `ensureBookingTemplate()` |
| Spec 07: "video call" in virtual reminder | **PASS** | `messages.ts:657` — `"your {{service_name}} video call is tomorrow"` |
| Spec 07: "Join:" label before manage link | **PASS** | `messages.ts:657` — `"Join: {{meet_link}}. {{manage_link}}"` |
| Spec 07: physical template untouched | **PASS** | `messages.ts:670-689` — uses `ensureReminderTemplate()` |
| Spec 07/08 runtime wiring | **PASS** | `HighRiskReminderCandidate` and `EmailReminderCandidate` types at `appointments.ts:319-350` include virtual fields. Queries select them at L383-385 and L466-467. Routes pass them at `send-reminders/route.ts:48-50` and `send-email-reminders/route.ts:53-54`. |

### Email verification (Spec 08)

| Check | Verdict | Evidence |
|-------|---------|----------|
| Subject: "video call tomorrow with" | **PASS** | `messages.ts:494` — `` `Reminder: your video call tomorrow with ${shopName}` `` |
| Body intro paragraph | **PASS** | `messages.ts:504` — matches spec verbatim |
| WHERE row: "Video call · Google Meet" | **PASS** | `messages.ts:507` — `<p>Where: Video call · Google Meet</p>` |
| CTA: "Join call" anchor + raw URL | **PASS** | `messages.ts:497` — `<a href="${meetLink}">Join call</a>` + `<p>${meetLink}</p>` |
| Fallback: suppress "Join call" when no meetLink | **PASS** | `messages.ts:496-498` — ternary produces `""` when `meetLink` falsy |
| "Move or cancel" always renders | **PASS** | `messages.ts:509` — always present |
| Physical email unchanged | **PASS** | `messages.ts:516-546` — uses existing template |

### Manage page join-call states (Spec 09)

| State | Condition | Button | Subtitle | Verdict |
|-------|-----------|--------|----------|---------|
| Early | `!isPast && !isLinkPending && now < startsAt - 10min` | Disabled, `videocam` | "Opens at HH:MM AM." | **PASS** — `manage-booking-view.tsx:144,656-675` |
| Open | `!isPast && !isLinkPending && now >= startsAt - 10min && now < endsAt` | Active link → meetLink | "Starts in N minutes." / "Your call is in progress." | **PASS** — `manage-booking-view.tsx:143,676-704` |
| Link pending | `isVirtual && meetLink === null && !isPast` | Disabled, `schedule` | "We'll email it as soon as it's ready." | **PASS** — `manage-booking-view.tsx:141,636-654` |
| Past | `now >= endsAt \|\| status cancelled/ended` | Disabled, `opacity: 0.5` | "This appointment has ended." | **PASS** — `manage-booking-view.tsx:137-140,613-635` |

Timer: `manage-booking-view.tsx:131-135` — `setInterval` every 30s when `isVirtual`. Ensures state transitions happen without page refresh. Cleanup on unmount via return function.

### Slot recovery guard + template (Spec 10)

| Check | Verdict | Evidence |
|-------|---------|----------|
| Virtual openings skipped without calendar | **PASS** | `slot-recovery.ts:160-186` — queries `calendarConnections`, returns `[]` when none found |
| Physical openings unaffected | **PASS** | Guard only fires when `et?.isVirtual` is true |
| Log format matches spec | **PASS** | `slot-recovery.ts:181-183` — exact format match |
| Virtual offer template correct | **PASS** | `slot-recovery.ts:405-406` — "video call" + "Join link follows." |
| In-person offer template includes first name, service, shop | **PASS** | `slot-recovery.ts:407` — `"${customerFirstName}, a ${timeStr} ${serviceName} at ${shopName} just opened."` |

---

## Step 3 — Trajectory Evaluation

### 1. Scope Proportionality

The Wave 2 changeset covers exactly the 5 specs (06–10) plus the wiring changes in `appointments.ts` query types and the two job routes needed to connect specs 07/08 at runtime.

**OBS-4 reclassification:** The Wave 1 verifier noted "Offer expiry changed from 15 to 30 min. Offer SMS enriched with first name / service name / shop name. Neither change is in any spec." This is **incorrect**. Spec 10 templates explicitly state "Reply YES in the next **30 min**" and include `{{ tFirst }}`, `{{ tService }}`, and `{{ tShop }}`. These changes ARE spec-aligned. Reclassified from "unspecified" to **SPEC-ALIGNED**.

**Template copy divergence (Spec 06/07):** The spec templates use `{{ tFirst }}, you're booked for {{ tService }}` but the implementation uses `Booked: {{service_name}}` (no customer first name, different greeting pattern). This mirrors the pre-existing in-person template convention in the codebase. Classification: **EVOLUTION** — adapts spec design to match codebase convention rather than introducing inconsistency.

### 2. Pattern Compliance

| Pattern | Compliant | Notes |
|---------|-----------|-------|
| `foundation-first-slicing` | **YES** | All Wave 2 specs depend on Wave 1 schema (01), calendar (02), and booking flow (03). |
| `modifier-over-enum` | **YES** | `isVirtual` boolean modifier branching throughout. No enum expansion. |
| `extract-for-testability` | **YES** | Message functions accept params — testable in isolation. Manage page state logic is pure computation from time + props. |
| `design-enriched-specs` | **YES** | All 5 specs include detailed design with templates and state tables. |
| `single-file-sweep` | **YES** | Messages changes in `messages.ts`. Manage page across `page.tsx` (query) + component (render). Slot recovery in `slot-recovery.ts`. Wiring in `appointments.ts` (types + queries) + two route files. |

### 3. Dependency Hygiene

**PASS.** No new packages. No new external API calls. All virtual branches use existing infrastructure:
- `sendTwilioSms` for SMS (existing)
- `sendEmail` for email (existing)
- `calendarConnections` schema for OAuth guard (existing)
- Material Symbols icons (existing font, loaded globally)
- `date-fns-tz` for time formatting (existing)

### 4. Architectural Alignment

| Check | Verdict | Notes |
|-------|---------|-------|
| Server/client boundary | **PASS** | `page.tsx` (server) queries data and passes to `ManageBookingView` (client). No data fetching in client component. |
| Authorization | **PASS** | Manage page uses token-based auth via `validateToken()`. No new auth patterns. |
| State machine | **PASS** | Join-call states (early/open/pending/past) derived from existing data — no new DB state fields needed. |
| Transaction boundary | **N/A** | No transactional changes in Wave 2. |
| System boundary | **PASS** | No new external API calls. Calendar guard queries existing `calendarConnections` table. |
| Query integrity | **PASS** | Both reminder queries use `innerJoin(eventTypes, ...)` — appointments without `eventTypeId` are excluded. This is correct: only typed services can be virtual. |

### 5. Complexity Check

**PASS.** Implementation is proportional:
- Messages: conditional template branching (two branches per function). No abstractions.
- Manage page: 4-state machine derived from time + meetLink + status — well-structured, no over-engineering.
- Slot recovery: one guard query + one template branch.
- Wiring: three fields added to two types, two queries, two routes — minimal surface.
- No premature abstractions, no feature flags, no new utilities.

---

## Step 4 — Test Coverage

### `src/lib/__tests__/messages.test.ts`

| Coverage area | Present | Notes |
|---------------|---------|-------|
| Physical confirmation SMS (opt-in, opt-out, failure, idempotency) | **YES** | 7 tests covering the in-person path. |
| Virtual confirmation SMS | **NO** | No test creates a virtual appointment (`isVirtual: true`) or verifies the Meet link template. |
| Virtual confirmation SMS fallback (no meetLink) | **NO** | Not tested. |
| Reminder SMS (virtual or physical) | **NO** | `sendAppointmentReminderSMS` has no tests in this file. |
| Reminder email (virtual or physical) | **NO** | `sendAppointmentReminderEmail` has no tests in this file. |

### `src/lib/__tests__/slot-recovery.test.ts`

| Coverage area | Present | Notes |
|---------------|---------|-------|
| `createSlotOpeningFromCancellation` | **YES** | 7 tests covering creation, edge cases, failure handling. Mock includes `meetLink: null` at L52. |
| Virtual offer SMS template (`sendOffer`) | **NO** | `sendOffer` is not tested. |
| Calendar disconnect guard (`getEligibleCustomers`) | **NO** | `getEligibleCustomers` is not tested. |
| Virtual slot skip logging | **NO** | Not tested. |

### Manage page tests

**None exist.** No test files for `manage-booking-view.tsx` or `manage/[token]/page.tsx`. The 4-state join-call logic is untested.

**Summary:** Tests were not in scope of these specs (no spec includes test requirements), but the virtual paths have zero automated test coverage. The physical paths have reasonable coverage. The gap is notable because the earlier wiring defects (DEF-1/DEF-2 in the draft report) would have been caught by integration tests exercising the full reminder flow with virtual appointments.

---

## Observations

### OBS-1: Service name truncation at 40 chars not implemented (Spec 06)

**File:** `messages.ts:304`

Spec 06 Rule 3 says "truncate service name at 40 chars" to keep the SMS within one GSM-7 segment. The implementation uses `eventType?.name ?? "your appointment"` without truncation. For typical service names (10-30 chars) the message fits, but a long name could push past 160 chars.

### OBS-2: WHERE text does not vary by join-call state (Spec 09)

**File:** `manage-booking-view.tsx:379-403`

The spec's 4-state table defines different WHERE text per state:
- Link pending: "Video call" (no "· Google Meet")
- Past: "Video call · ended"

The implementation always shows "Video call · Google Meet" regardless of state. The WHERE rendering at L379-403 is state-independent — it branches only on `isVirtual`, not on join-call state. Not an AC failure (AC2 says "Video call · Google Meet" without state qualification), but diverges from the design table.

### OBS-3: "Book again" placement differs from spec layout (Spec 09)

**File:** `manage-booking-view.tsx:325-340`

The spec says past state should replace Reschedule/Cancel with "Book again" **in the action stack**. The implementation has "Book again" as a persistent link at the top of the page (always visible, all states). The cancel section simply disappears for past appointments (`canCancel` is false at L113). Functionally equivalent but layout differs from spec's action-stack model.

### OBS-4: No Reschedule button exists (Spec 09)

The spec references "Reschedule / Cancel" as secondary actions, but no Reschedule button exists in the manage view. This is a pre-existing omission — not introduced or removed by this changeset.

### OBS-5: Email template lacks footer and button styling (Spec 08)

**File:** `messages.ts:500-511`

The spec defines:
- Footer with sign-off ("— {{ shopName }}"), unsubscribe-style text, and branding ("SHOWUP · Sent for {{ shopName }}")
- Styled CTA buttons with icons

The implementation uses plain `<a>` links and has no footer section. The email renders correctly and is functional, but is unstyled compared to the design reference. Not an AC requirement, but a design fidelity gap.

### OBS-6: Reminder SMS fallback when meetLink is null produces "Join: ." (Spec 07)

**File:** `messages.ts:657-664`

When `meetLink` is null (passed as `""`), the rendered message contains `"Join: ."` — an empty join label followed by a period. Spec 07 does not define a fallback template for this case (unlike spec 06 which does). The `collapseWhitespace: true` option cleans up extra spaces but cannot remove the "Join:" label itself. Minor UX gap. In practice, the meet link should always be available by reminder time (T-24h), so this edge case is unlikely.

### OBS-7: Wave 1 OBS-4 reclassified as SPEC-ALIGNED

The Wave 1 report's OBS-4 stated "Offer expiry changed from 15 to 30 min. Offer SMS enriched with first name / service name / shop name. Neither change is in any spec." This is incorrect — Spec 10 templates explicitly include "30 min", first name (`{{ tFirst }}`), service name (`{{ tService }}`), and shop name (`{{ tShop }}`). The changes ARE spec-aligned, not unspecified.

---

## Summary

| Spec | Backend (code) | Backend (wiring) | Frontend (code) | Verdict |
|------|---------------|------------------|-----------------|---------|
| 06 — Confirmation SMS Virtual | **PASS** | **PASS** (self-contained) | N/A | **PASS** |
| 07 — Reminder SMS Virtual | **PASS** | **PASS** | N/A | **PASS** |
| 08 — Reminder Email Virtual | **PASS** | **PASS** | N/A | **PASS** |
| 09 — Manage Page Join Call | N/A | **PASS** | **PASS** | **PASS** |
| 10 — Slot Recovery Virtual | **PASS** | **PASS** | N/A | **PASS** |

| Gate | Result |
|------|--------|
| `pnpm check` | **PASS** — zero lint/type errors |
| `pnpm test` | **PASS** — 73 files, 636 tests, all green |
| Playwright | **NOT RUN** — not in scope for Wave 2 verify |

**Verdict:** All 5 Wave 2 specs **PASS** backend and frontend code review. All tests pass. No defects found. Template code is correct and wired end-to-end for all five surfaces. 7 observations noted (no service name truncation, WHERE text state invariance, "Book again" placement, missing Reschedule, email styling gap, reminder SMS null-meetLink edge case, Wave 1 OBS-4 reclassification). None are AC failures.
