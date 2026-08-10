# Sooner Alert — Shape Document

## Requirements

Extracted from all 12 specs analyzed together.

| # | Requirement | Source |
|---|-------------|--------|
| R0 | Top-tier customer registers a Sooner Alert preference on an existing future appointment via the manage page. | Spec 02, 03, ADR-0001 |
| R1 | One alert per appointment. Unique constraint on `appointmentId` prevents duplicates. | Spec 01 |
| R2 | Only top-tier customers can register. API returns 403 for non-top-tier. Manage page hides the section entirely for non-top-tier. | Spec 02, 03 |
| R3 | When a cancellation creates a slot opening matching an alert's event type and earlier than the holder's booking, the system matches them. Only one alert matched per opening. | Spec 04 |
| R4 | Matched alert sets a 30-minute priority window on the slot opening. General recovery skips openings with an active priority window. | Spec 05 |
| R5 | Priority SMS sent to the alert holder. SMS uses "swap" framing. SMS references the days-earlier benefit and original booking date. Virtual variant uses "video call" copy. | Spec 06 |
| R6 | Alert holder replies YES via inbound SMS. System creates a new appointment (source: `sooner_swap`), marks alert `accepted`. | Spec 07 |
| R7 | Original appointment auto-cancelled with event type `sooner_swap_vacated`. Original deposit refunded. Calendar event deleted. | Spec 08 |
| R8 | Sooner Swap cancellations do not impact reliability score. Scoring pipeline excludes `sooner_swap_vacated` appointments. | Spec 09 |
| R9 | Vacated slot enters general recovery with `excludeCustomerId` set. System does not offer the vacated slot back to the swap originator. | Spec 10 |
| R10 | Two expiry paths: (a) matched alerts expire after 30 minutes if unanswered, clearing the priority window; (b) active alerts expire when the original appointment date passes. | Spec 11 |
| R11 | Dashboard shows "⚡ SOONER SWAP" badge on swapped-in appointments, grey "VACATED · SWAPPED" badge on vacated appointments. Timeline block (new generic component). Recovery card integrates swap count. | Spec 12 |
| R12 | Manage page renders 10 states: off (1A), active (1B), matched (1C), hidden (1D), saving (2A), error (2B), cancelled (3A), past (3B), swap in progress (4A), swap landed (4B). | Spec 03 |

## Shape A: General Preference Model (selected)

Single shape. ADR-0001 rejected the alternative (slot watching). The general preference model:

1. Customer registers interest in "any earlier opening" for the same event type.
2. Registration happens post-booking on the manage page (booking flow untouched).
3. Matching is event-type-level, not slot-specific.
4. Non-top-tier customers cannot see the feature exists.
5. 30-minute priority window before general recovery.

### Why this shape

- **No booking flow changes** — registration is on the manage page, not during booking.
- **No fairness exposure** — non-top-tier customers do not know the feature exists.
- **No adverse selection** — no slot-specific watching that incentivises backfill hunting.
- **Plugs into existing infrastructure** — slot recovery loop, inbound SMS handler, offer/expiry cron.

## Fit Check

| R | Shape A | Status |
|---|---------|--------|
| R0 | Manage page toggle → POST/DELETE API → `soonerAlerts` row | ✅ |
| R1 | Unique constraint on `appointmentId` | ✅ |
| R2 | Tier gate in API (403) + section hidden in UI (1D) | ✅ |
| R3 | Matching query in cancellation handler. One alert per opening (latest original appointment wins). | ✅ |
| R4 | `priorityExpiresAt` on `slotOpenings`. General loop filters on this column. | ✅ |
| R5 | New SMS template function. Reuses `sendSms()`. Offer created with source `sooner_alert`. | ✅ |
| R6 | Inbound handler branches on offer source. New `acceptSoonerAlert()` function. Redis lock. | ✅ |
| R7 | New `executeSoonerSwap()` function. Reuses `processRefund()` and `deleteCalendarEvent()`. | ✅ |
| R8 | Scoring query adds WHERE NOT EXISTS for `sooner_swap_vacated` events. | ✅ |
| R9 | `excludeCustomerId` on `slotOpenings`. Eligibility filter extended. | ✅ |
| R10 | Extends `expire-offers` cron. Two queries: matched + stale active. | ✅ |
| R11 | Badge variants on `confirmation-status-badge`. New `timeline-block.tsx` component. Recovery card count pill. | ✅ |
| R12 | 10 states in manage-booking-view.tsx. Optimistic toggle. Inline error (no toast). | ✅ |

All requirements satisfied by Shape A.

## Architecture Mapping

| Spec | Architecture alignment | Flags |
|------|----------------------|-------|
| 01 | Schema follows Drizzle pattern. pgEnum for status. Foreign keys to shops, appointments, eventTypes, customers, slotOpenings. | None |
| 02 | Manage-token auth follows existing cancel route pattern. | Verify: does manage token resolution return customer tier? |
| 03 | UI follows existing manage-booking-view section pattern. Switch component from shadcn. | Verify: does manage page already load tier? |
| 04 | Cancellation matching inserts between slot opening creation and offer loop trigger. | Verify: exact code path in cancel route |
| 05 | `priorityExpiresAt` additive column on existing table. General loop guard additive. | Verify: how does getEligibleOpenings filter? |
| 06 | SMS reuses `sendSms()` from messages.ts. Offer created via slot-recovery.ts. | Verify: template function pattern |
| 07 | Inbound handler extends existing YES-reply branch. Redis lock pattern reused. | Verify: offer source branching |
| 08 | New module `sooner-swap.ts`. Reuses `processRefund()`, `deleteCalendarEvent()`. | Verify: processRefund params |
| 09 | Scoring pipeline filter additive. | Verify: scoring query structure |
| 10 | `excludeCustomerId` additive column. Eligibility filter additive. | None |
| 11 | Extends `expire-offers` cron (lock ID 482174). | Verify: cron structure |
| 12 | Dashboard + detail page additive UI. New generic timeline component. | Verify: appointment detail structure |

## Spike Findings

### Spike 1: Schema structure (direct reading)

1. **appointments.source** is `text("source").$type<"web" | "slot_recovery">()` at line 605 of schema.ts. Add `"sooner_swap"` to the union type. This is a text column, not an enum — no migration needed for the type change, just the TS type annotation.
2. **appointmentEventTypeEnum** (line 139) has 8 values: `created`, `payment_succeeded`, `payment_failed`, `outcome_resolved`, `cancelled`, `refund_issued`, `refund_failed`, `dispute_opened`. Add `sooner_swap_vacated` — this IS a pgEnum, so migration needed.
3. **slotOpenings** (line 807): does NOT have `priorityExpiresAt` or `excludeCustomerId`. Both need adding via migration.
4. **slotOffers** (line 844): does NOT have a `source` or `offerSource` column. Need to add to distinguish sooner_alert offers from general slot_recovery offers. This is a text column addition.
5. **Latest migration**: 0044. New migration will be 0045.

### Spike 2: Spec assumption corrections

- Spec 01 says "Add `sooner_swap` to appointment source" — this is a TS type annotation change, not a DB enum change. The `source` column is plain text with `$type<>()`.
- Spec 06 says "Add `sooner_alert` to `slotOfferSource`" — no such enum exists. Add a `source` text column to `slotOffers` instead.
- Spec 01 says "Add `soonerAlertStatus` pgEnum" — correct, this will be a new pgEnum.

### Spike 3: Integration points (from architecture context)

- Cancel route creates `slotOpenings` record then calls `/api/jobs/offer-loop` via internal secret. Sooner Alert matching inserts between these two steps.
- Inbound SMS handler at `/api/twilio/inbound` processes YES replies by looking up the latest open offer for the phone number.
- Scoring pipeline in `scoring.ts` aggregates appointment history in 180-day recency buckets.
- `expire-offers` cron runs daily at 01:00 UTC with advisory lock 482174.

### Spike 4: Full agent findings (completed post-implement)

All 4 parallel spike agents completed. Critical findings for remaining waves:

**Manage page (spec 03)**:
- Manage page does NOT load customer tier. The server query joins appointments, shops, policies, payments, eventTypes — but NOT customerScores. Tier query must be added to `manage/[token]/page.tsx`.
- No shadcn Switch component used anywhere. Email opt-in uses raw `<input type="checkbox">`. The sooner alert toggle should use the same pattern or add Switch import.
- Card separators use inline styles with `var(--al-ghost-border)`, not CSS utility classes.

**Inbound SMS handler (spec 07)**:
- Handler has NO branching on offer source. It calls `findLatestOpenOffer(phone)` then `acceptOffer()` unconditionally. A sooner-alert branch must check `offer.source === 'sooner_alert'` before dispatching to `acceptSoonerAlert()`.
- Redis lock pattern: `slot_lock:${shopId}:${startsAt.toISOString()}`, 30s TTL, Lua release script.

**Dashboard/appointment detail (spec 12)**:
- Confirmation status badge is at `src/components/dashboard/confirmation-status-badge.tsx` (not `settings/`). Variants: none, pending, confirmed, expired.
- Appointment detail page uses plain `<span className="capitalize">` for status — no reusable Badge component.
- Dashboard has no slot recovery section. Closest is SummaryCards grid (4 cards). Swap count would be a 5th card or metric row inside "This Month" card.

**Swap execution (spec 08)**:
- `processRefund()` already supports `reverse_transfer` (checks `intent.transfer_data?.destination`).
- `deleteCalendarEvent({ shopId, calendarEventId })` exists and returns boolean.
- `sooner-swap.ts` does not exist — create new module.

**Expiry (spec 11)**:
- `expire-offers` cron uses advisory lock 482174, batch size 25, queries sent offers with expired TTL, then re-triggers offer loop for the opening.

### Spec updates needed

1. **Spec 01**: The `source` column on appointments is text, not enum. RESOLVED — wave 1 handled correctly.
2. **Spec 06**: `slotOfferSource` does not exist. RESOLVED — `source` text column added to `slotOffers` in wave 1.
3. **Spec 03**: Manage page must add tier query (customerScores join). No Switch component in codebase — use raw checkbox or add Switch.
4. **Spec 07**: Inbound handler needs offer source branching (currently none).
5. **Spec 12**: Badge component is at `dashboard/` not `settings/`. Appointment detail has no reusable badge — may need inline or new component.

## Signals Applied

- **foundation-first-slicing**: Wave 1 is schema-only. All subsequent waves depend on it.
- **spike-before-shape**: 4 parallel spikes run against codebase before finalizing plans.
- **design-prototype-as-source-of-truth**: 5 HTML prototypes reviewed. Design review completed. Specs updated with exact states and copy.
- **design-enriched-specs**: Specs 03 and 12 enriched with 10-state and timeline detail from prototypes.
- **agent-skips-visual-polish**: Mitigated — design review already applied to specs. UI specs include exact copy, token references, and state tables.
- **modifier-over-enum**: Badge variants for sooner_swap and vacated_swap added to existing badge component (not a new component).
