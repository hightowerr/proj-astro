# Problem Definition: Top-Tier Customer Backfill Booking

## A) Goals

| # | Goal | Measurable success criteria |
|---|------|-----------------------------|
| G1 | Top-tier customers get seen sooner than their booked date when earlier capacity exists | Reduction in average wait time (days between booking and appointment) for top-tier customers |
| G2 | Top-tier customers feel prioritised over non-top-tier for scarce appointment slots | Top-tier satisfaction/retention metrics remain at or above current levels |
| G3 | Existing bookings for non-top-tier customers are not disrupted without a replacement plan | Non-top-tier customers whose slots are reassigned still receive service (original appointment holder impact -- undefined in description) |
| G3-avoid | Do not create a system where non-top-tier customers are visibly or frequently bumped, damaging trust | Complaint rate from displaced customers stays below a threshold (TBD) |

---

## B) Barriers

| Barrier | Type |
|---------|------|
| No current mechanism to identify which occupied slots could serve a top-tier customer's same product/service need | **Technical limitation** |
| No opt-in/notification workflow exists to offer short-notice backfill slots and capture confirmation | **Technical limitation** |
| Unclear what happens to the non-top-tier customer whose slot is taken -- displaced? rescheduled? cancelled? | **Knowledge gap** |
| Short-notice confirmation requires near-real-time comms (SMS) and a tight response window -- neither defined nor built | **Process obstacle + technical limitation** |
| Risk of customer confusion: two bookings in flight, one cancelled on short notice, possible no-shows | **People/coordination** |

---

## C) Current Situation (facts only)

- Top-tier customers booking today must accept the next available slot, which may be 7+ days out.
- Slots closer to today may be occupied by non-top-tier customers for the same product/service.
- No priority queue or backfill mechanism currently exists for top-tier customers. *(Needs evidence -- is this confirmed in the codebase or business process?)*
- The system already knows customer tier status at time of booking. *(Needs evidence)*
- SMS/text capability exists or is planned. *(Needs evidence)*

---

## D) Standard / Expectation

None explicitly provided. Candidate standards:

1. **"Top-tier customers should be offered any same-service slot that opens within their booking window, with confirmation required within X minutes."** -- prioritises speed-to-seat.
2. **"Top-tier customers should wait no more than N days for their preferred service, provided a lower-priority slot can be ethically reassigned."** -- prioritises maximum wait-time SLA.
3. **"Backfill offers are best-effort; no guarantee of earlier slot, no displacement of existing customers -- only naturally freed slots."** -- prioritises fairness/no-bump.

**Which of these (or a blend) matches your intent?**

---

## E) Discrepancy

**Standard:** Top-tier customers should be able to access earlier appointments when same-service capacity is held by lower-priority bookings.
**Current:** All customers compete equally for slots; tier status confers no scheduling advantage after initial availability is exhausted.
**Discrepancy:** Top-tier customers wait the same duration as everyone else despite being the highest-value segment.

---

## F) Extent

| Dimension | Best available info |
|-----------|---------------------|
| When it happens | Every time a top-tier customer books and their preferred date is unavailable |
| How often | **Unknown** -- frequency depends on booking volume and slot saturation |
| Where | Booking flow (point of booking) |
| How long it has been happening | **Unknown** |
| Trend | **Unknown** |
| What is affected | Top-tier customer wait time, satisfaction, retention |
| Types of occurrences | New top-tier bookings; existing top-tier re-bookings |

---

## G) Point of Cause

**Most likely POC:** The booking system treats all customers identically once slots are filled -- there is no tier-aware queue or reallocation logic. The defect (from a business-priority perspective) first appears at the moment a top-tier customer is shown "next available: 7+ days" with no alternative path.

**Track-back plan if deeper investigation needed:**

1. Confirm how slots are allocated today (FCFS? any priority logic?).
2. Confirm whether slot occupant tier is stored and queryable.
3. Confirm what "same product/service" matching requires (service type, provider, location).
4. Confirm whether any cancellation/reassignment flow exists for non-top-tier bookings.

---

## H) Draft Problem Statement

Top-tier customers who book appointments are forced to accept the next available slot (often 7+ days out) even when closer time slots are occupied by non-top-tier customers for the same service. No mechanism exists to identify eligible earlier slots, offer them on short notice, or manage the resulting rebooking -- meaning the business's highest-value customers experience the same wait times as all other customers, with no way to leverage their priority status for faster access.

---

## I) Clarifying Questions

| # | Question | Tied to |
|---|----------|---------|
| 1 | **What happens to the non-top-tier customer whose slot is taken?** Are they cancelled, rescheduled to a later slot, or does the backfill only trigger if that person cancels naturally? This is the biggest ambiguity in the description. | B (knowledge gap), G3 |
| 2 | **How is "same product/service" defined?** Exact service ID match, or same category/duration? Does provider (e.g., specific stylist, therapist) matter? | C, G1 |
| 3 | **What is "very short notice"?** Minutes? Hours? A specific window (e.g., 24h before the backfill slot)? | B (process obstacle), D |
| 4 | **What is the confirmation timeout?** If the top-tier customer doesn't respond to the text, how long before the offer expires and the original booking stays? | B (process obstacle) |
| 5 | **Can a customer opt in to multiple backfill offers simultaneously**, or only one at a time? | F (types of occurrences) |
| 6 | **Is there volume data on how often top-tier customers book 7+ days out** vs. getting a slot they're happy with? This determines whether the feature addresses a frequent pain or a rare edge case. | F (how often) |
| 7 | **Does SMS/text infrastructure already exist** in the platform, or is that a net-new dependency? | B (technical limitation), C |
