# Problem Definition: Google Meet Consultation Option

**Date:** 2026-07-29
**Status:** All product decisions resolved — ready for shaping
**Source:** Roadmap parked item + competitive gap analysis (2026-03-16)

---

## A) Goals

1. **Enable existing physical-service merchants to also offer virtual appointments** as a value-add — not a market expansion to pure-consulting businesses, but retention of merchants (like Kicksnare) who offer a mix of physical and virtual services.
   - Success: a merchant can mark a service as "virtual," and the customer receives a working Google Meet link in their booking confirmation, manage page, and calendar event.

2. **Maintain competitive parity on video conferencing auto-add** — classified as P1 in the competitive gap analysis (2026-03-16). Calendly and Cal.com both offer this; Timely does not (physical-location focus, like ShowUp today).
   - Success: feature parity with Calendly's video flow (link auto-generated on booking, included in calendar event + confirmation + manage page).

3. ~~**Avoid** entering this market prematurely before demand is validated~~ — **RESOLVED 2026-07-29.** Demand signal fired: Kicksnare confirmed they do virtual consultations and need ShowUp to support them. All second-order effects resolved via product decision session (see §J below).

---

## B) Barriers

| # | Barrier | Type |
|---|---------|------|
| B1 | No "consulting" or "coaching" business type exists in `business-types.ts` or `mcc-mapping.ts` — the platform cannot even identify whether a merchant is in a remote-service vertical. | **Technical limitation** |
| B2 | ~~No demand instrumentation~~ — **RESOLVED 2026-07-29.** Demand validated directly: Kicksnare confirmed they need virtual appointment support. Instrumentation unnecessary at current scale. | ~~Knowledge gap~~ → **Resolved** |
| B3 | `createCalendarEvent()` in `google-calendar.ts` does not pass `conferenceDataVersion` or `conferenceData` — Google Calendar events are created without a Meet link. | **Technical limitation** |
| B4 | Schema has no `isVirtual` on `eventTypes` and no `meetLink` on `appointments` — no way to mark a service as virtual or store a video URL. | **Technical limitation** |
| B5 | SMS templates and slot recovery copy assume physical location — "your appointment at [shop]." No conditional path for virtual-specific messaging. | **Technical limitation** |
| B6 | ~~Tier scoring treats virtual and physical no-shows identically~~ — **RESOLVED 2026-07-29.** Decision: equal weight. A no-show is a no-show regardless of delivery medium. The value prop is protecting the provider's time, not compensating for physical costs. No scoring changes needed. | ~~Knowledge gap~~ → **Resolved** |
| B7 | Virtual bookings require an active Google Calendar OAuth connection with zero graceful degradation — unlike in-person where the booking works and just doesn't sync. If Calendar disconnects, virtual bookings must be blocked. No guard exists. | **Technical limitation** |
| B8 | ~~Competitive positioning risk~~ — **RESOLVED 2026-07-29.** Decision: ship it, don't market it. Feature is a retention tool for existing merchants who need occasional virtual, not an acquisition play. Stays off the landing page and marketing surface. ShowUp remains positioned as physical-service no-show protection. | ~~Knowledge gap~~ → **Resolved** |

---

## C) Current Situation (facts only)

- `business-types.ts` defines 6 types: beauty, hair, spa-massage, health-clinic, personal-trainer, general-services. No consulting/coaching option. (Verified in codebase.)
- `mcc-mapping.ts` maps those same 6 types to Stripe MCCs. No consulting entry. (Verified in codebase.)
- `current-issues.md` has an open item: "Consultant use case: onboarding defaults 60-minute slots; no consulting business type" — gated on product decision "Is consulting a target market?"
- `createCalendarEvent()` (`google-calendar.ts:242-311`) creates events with `summary`, `description`, `location`, `start`, `end`. No `conferenceData` or `conferenceDataVersion` parameter.
- `appointments` schema has no `meetLink` column. `eventTypes` schema has no `isVirtual` column. (Verified via grep — zero codebase references to `isVirtual`, `meetLink`, `conferenceData`, `virtual.*appointment`.)
- No product analytics tool is installed (no PostHog, Amplitude, Mixpanel references in codebase). No instrumentation for `businessType` selection tracking.
- No support ticket tracking system is referenced in the codebase.
- Competitive gap analysis (2026-03-16) classifies "Video conferencing auto-add" as **P1** (high priority, not critical). Calendly and Cal.com have it; Timely does not.
- Roadmap trigger defined but not instrumented: "consultant or coaching verticals represent >10% of merchants, or when a merchant explicitly requests remote appointments."
- ~~**Needs evidence:**~~ **RESOLVED 2026-07-29.** Kicksnare confirmed they do virtual consultations and need ShowUp to support them. Direct merchant validation — no analytics instrumentation needed at current scale.
- Slot recovery SMS (`slot-recovery.ts`) and confirmation SMS (`messages.ts`) contain no virtual/location-conditional logic.
- Google Calendar OAuth integration is live and functional for event creation and conflict detection.

---

## D) Standard / Expectation

**Decision: MVP standard (option 2).** Resolved 2026-07-29.

Google Meet only, leveraging existing Calendar OAuth. `isVirtual` toggle per service (on `eventTypes`), Meet link stored as generic `meetLink: text` on `appointments` (platform-agnostic URL, preserves future Zoom/Teams support). Link included in confirmation SMS/email, manage page, and calendar event. Calendar OAuth disconnection hides virtual services from the booking page.

**Not chosen:** Calendly-parity (multi-provider video) — builds for a market ShowUp isn't targeting. **Not chosen:** Demand-gated — demand signal already fired (Kicksnare confirmation, 2026-07-29).

---

## E) Discrepancy

**Standard:** Existing physical-service merchants who also offer virtual services can mark a service as virtual, and a Google Meet link is auto-generated at booking time, included in confirmation messaging, manage page, and calendar event. Scoring treats virtual no-shows equally. Virtual services are hidden when Calendar OAuth is disconnected. **Current:** ShowUp has zero virtual appointment capability — no schema support, no video link generation, no virtual-aware messaging. **Discrepancy:** 100% of the capability is absent. Kicksnare (confirmed 2026-07-29) currently handles virtual consultations outside ShowUp.

---

## F) Extent

| Dimension | Status |
|-----------|--------|
| **When** | Active — Kicksnare confirmed they need virtual appointment support (2026-07-29) |
| **How often** | At least one merchant (Kicksnare) currently handling virtual consultations outside ShowUp |
| **Where** | Booking flow end-to-end: service config → booking page → payment → calendar event → confirmation → manage page → slot recovery |
| **How long** | Since inception — virtual appointments were never in scope |
| **Trend** | Unknown — no instrumentation to detect trend. Competitive gap analysis (2026-03-16) flagged it as P1, no follow-up measurement. |
| **What is affected** | Addressable market size (excludes consultants, coaches, remote therapists). Competitive positioning vs Calendly/Cal.com. |
| **Types** | Single type: absent capability. No partial implementation exists. |

---

## G) Point of Cause

**Obvious and intentional.** ShowUp was designed for physical-service businesses (hair, beauty, spa, health). Virtual appointments were explicitly excluded from the target audience (project-overview.md §2: "hair stylists, barbers, beauty salons, spas, massage studios, health clinics, personal trainers"). This is not a defect — it's a scope boundary that may or may not need to move.

The upstream product decision has been **resolved (2026-07-29)**: consulting/coaching is not a primary target market, but virtual appointments are a value-add for existing physical-service merchants who also offer virtual services. Physical services remain the primary audience and marketing focus. Virtual is a retention feature, not an acquisition play. All downstream barriers (B1-B7) are now unblocked for implementation.

---

## H) Draft Problem Statement

ShowUp's existing merchant Kicksnare offers virtual consultations alongside physical services but currently handles them outside ShowUp. The platform has no virtual appointment capability — no way to mark a service as virtual, no video link generation, and no virtual-aware messaging. This forces merchants with mixed service models to use a separate tool for virtual bookings, fragmenting their booking management and removing virtual no-shows from ShowUp's scoring and deposit protection. The competitive gap analysis (2026-03-16) classifies video conferencing auto-add as P1, with Calendly and Cal.com already offering it.

---

## I) Clarifying Questions

All questions resolved 2026-07-29 via product decision session.

| # | Question | Answer | Tied to |
|---|----------|--------|---------|
| 1 | **Has any merchant or prospective merchant ever asked for virtual appointments?** | **Yes.** Kicksnare confirmed they do virtual consultations and need ShowUp to support them (2026-07-29). | B2, F |
| 2 | **Is consulting/coaching a target market?** | **Not as a primary market.** Physical services remain primary. Virtual is a value-add for existing merchants who offer a mix of physical and virtual services. The product identity and marketing stay aimed at physical-service verticals. | G |
| 3 | **Is there any analytics or feature-request tracking outside the codebase?** | **Moot.** Demand validated directly via merchant conversation. No instrumentation needed at current scale. | B2 |
| 4 | **What is the current merchant count and their `businessType` distribution?** | **Moot.** Demand validated directly. Distribution question irrelevant when the signal is a specific merchant's confirmed need. | B2, F |
| 5 | **Which standard from section D do you want to target?** | **MVP standard (option 2).** Meet-only, generic `meetLink` storage, Calendar OAuth prerequisite. See §D. | D |
| 6 | **Should the scoring system differentiate virtual vs physical no-shows?** | **No. Equal weight.** A no-show is a no-show. The value prop is protecting the provider's time regardless of delivery medium. No scoring changes needed. | B6 |
| 7 | **Is the competitive gap analysis (2026-03-16) still the latest competitive assessment?** | **Not revisited**, but moot — the feature is justified by direct merchant demand, not competitive pressure. | D, F |

---

## J) Product Decisions (resolved 2026-07-29)

All decisions resolved in a structured grilling session before implementation.

| # | Decision | Resolution | Rationale |
|---|----------|------------|-----------|
| D1 | **Target market** | Physical services remain primary. Virtual is a value-add for existing merchants with mixed service models — not a market expansion to pure-consulting businesses. | Kicksnare does both physical and virtual. Prevents churn from merchants who'd otherwise need a second tool. |
| D2 | **Demand signal** | Fired. Kicksnare confirmed need (2026-07-29). | Direct merchant validation > analytics instrumentation at current scale. |
| D3 | **Standard** | MVP — Google Meet only, generic `meetLink` storage. | Existing Calendar OAuth makes Meet zero-cost to add. `meetLink: text` preserves future Zoom/Teams without building it now. |
| D4 | **Scoring** | Equal weight for virtual and physical no-shows. | The value prop is time protection, not physical-cost compensation. Differential scoring would imply virtual time is worth less. |
| D5 | **Calendar disconnection** | Hide `isVirtual` services from booking page when Calendar OAuth is disconnected. Physical services unaffected. **Existing virtual appointments are unaffected** — Meet links are denormalized on the appointment row and work independently of OAuth. Same pattern as soft lock: in-flight appointments complete their full lifecycle. | No graceful degradation for *new* virtual bookings — a virtual booking without a Meet link is broken. Clean fail > half-broken state. But existing bookings already have their links stored. |
| D6 | **Deposits** | No changes. Existing per-service deposit overrides are sufficient. | Merchants know their pricing. A coach charging £200/hr may want £50 deposit; a free initial consultation needs none. ShowUp shouldn't second-guess. |
| D7 | **Messaging** | Simple `isVirtual` conditionals in **all four messaging touchpoints**: (1) booking confirmation SMS, (2) 24h reminder SMS, (3) 24h reminder email, (4) slot recovery SMS. Plus the manage page. Meet link replaces location context in all. Note: no booking confirmation email exists today — "email" coverage is via the reminder email. | No new template system. Virtual copy variant in existing rendering paths. |
| D8 | **Calendar event** | Suppress `location` field when `isVirtual` is true. Let Google Calendar's native `conferenceData` UI handle Meet link display. | Showing both a physical address and a video link on a virtual event is confusing. |
| D9 | **`isVirtual` scope** | Per service (`eventTypes`), not per appointment. | If a merchant wants both virtual and physical variants, they create two services. Same pattern they already use for multiple services. Keeps booking flow zero-decision for the customer. |
| D10 | **Schema** | `isVirtual: boolean` on `eventTypes`. `meetLink: text` (nullable) on `appointments`. Fresh Meet link per booking, including slot recovery. | Denormalized — every downstream consumer reads the link from the appointment row. New link on recovery prevents two people sharing a URL. |
| D11 | **Competitive positioning** | Ship it, don't market it. No landing page feature, no "virtual appointments" section, no "Calendly alternative" positioning. | Retention tool for existing merchants, not an acquisition driver. Putting it on the homepage shifts perceived product category into Calendly territory. |
| D12 | **Implementation scope** | Feature loop, ~6-7 specs, 2 waves. All product decisions resolved — specs are execution, not discovery. **Wave 1** (end-to-end virtual booking): schema migration, calendar `conferenceData` change, transactional booking flow, service settings UI with OAuth gate, booking page query with OAuth guard + "Video call" indicator. Customer gets Meet link via Google's calendar invite. **Wave 2** (ShowUp-native surfaces): confirmation SMS virtual variant, reminder SMS/email virtual variants, manage page "Join call" link, slot recovery virtual copy + offer loop guard. | Second-order effects (scoring, deposits, positioning, messaging, guard) all resolved upfront. What remains is technical implementation with clear acceptance criteria. Wave 1 is testable end-to-end because Google Calendar natively sends Meet links to attendees. |

### Implementation surface (from decisions)

- **Schema**: migration adding `isVirtual boolean DEFAULT false` to `eventTypes`, `meetLink text` (nullable) to `appointments`
- **Calendar**: `createCalendarEvent()` — when `isVirtual`: (1) add `conferenceDataVersion: 1` query param, (2) include `conferenceData: { createRequest: { requestId: <unique> } }` in event body, (3) suppress `location` field, (4) extract `conferenceData.entryPoints[0].uri` from response → store as `meetLink` on appointment row, (5) add end-customer email as attendee (when email on file) — Google sends them a calendar invite with the Meet link. Physical bookings: no attendee added (current behaviour).
- **Booking flow**: generate Meet link at booking time via calendar event creation, store on appointment. **Calendar call is transactional for virtual bookings** — if `createCalendarEvent()` fails when `isVirtual`, the booking itself fails (no graceful degradation). Physical bookings keep current fire-and-forget calendar sync.
- **Service settings UI**: `isVirtual` toggle. **Gated on active Calendar OAuth** — toggle is disabled with inline message ("Connect Google Calendar to offer virtual services") when no calendar connection exists. Prevents dormant virtual services that silently don't appear on the booking page. **Disconnection banner**: when Calendar is disconnected and `isVirtual` services exist, show contextual banner on service settings page ("N virtual services are hidden — reconnect Google Calendar to restore them").
- **Booking page query**: exclude `isVirtual` services when Calendar OAuth is disconnected. Show "Video call" indicator (icon or label) on virtual service cards so customers know before booking.
- **Confirmation SMS/email**: virtual conditional — Meet link replaces location
- **Manage page**: "Join call" link replacing location section when virtual
- **Slot recovery**: virtual copy variant in recovery SMS, fresh Meet link on recovered booking. **Offer loop guard**: skip `isVirtual` slot openings when Calendar OAuth is disconnected — prevents offering a slot that can't produce a Meet link on acceptance.

---

## References

- Roadmap item: `docs/context/roadmap.md` (parked — "Google Meet consultation option")
- Related issue: `docs/context/current-issues.md` ("Consultant use case: no consulting business type")
- Competitive analysis: `docs/shaping/gap-analysis/competitive-table-stakes-p0-p1.md` (P1 #7)
- Mental models analysis: `mcp-go/Mental Models/WorkSpace/26-07-18_15-53-29_google_meet_consultation_option/analysis_report.md`
- Calendar integration: `src/lib/google-calendar.ts`
- Business types: `src/lib/business-types.ts`
- MCC mapping: `src/lib/mcc-mapping.ts`
