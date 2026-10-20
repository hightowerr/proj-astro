# Offer Loop Past-Slot Guard — Shaping

**Status:** shape:approved 2026-10-19 (owner). V1 IMPLEMENTED 2026-10-19 (shape D). VERIFIED PASS 2026-10-20 (independent). DRIFT AUDITED (2/0, 0% shortcuts) + RETRO applied. UC-3 anchors AC-25 to AC-28. Merge PR #126 and lift UC-2 BR-6 remain.
**Selected shape:** D (route chokepoint guard + defensive candidate check)
**R6 lead-time:** deferred — ship `startsAt <= now` now; lead-time filed as a separate question
**Date:** 2026-10-19
**Issue:** #120
**Origin:** `docs/shaping/cron-execution/shape/cron-execution-shape.md:220` — "The offer loop's missing past-slot guard. The spike found it. It needs its own issue and its own slice." Held open by UC-2 BR-6.

---

## Frame

### Source

> The offer loop re-offers a slot whose time has passed — `getEligibleCustomers` (`src/lib/slot-recovery.ts:295`) reads `slotOpening.startsAt` only to test the slot against calendar events. No comparison against the current time exists in that path, and `offer-loop/route.ts:62-112` checks the opening's status and its priority window, not its time. (`docs/context/current-issues.md`, High)

### Problem

- The offer loop can send a "your slot is available" SMS for a slot whose start time has already passed.
- No code on the offer path compares `slotOpening.startsAt` against the current time.
- The defect is dormant only because no cron job ran (#118). The #118 fix shipped 2026-10-19, which arms it.
- UC-2 BR-6 therefore keeps `expire-offers` and `expire-pending-recoveries` off the schedule, so slot recovery and confirmation expiry stay dark.

### Outcome

- The offer loop never offers a slot whose start time has passed; it expires the opening instead.
- Every trigger of the offer loop is covered, present and future.
- Still-future slots keep working exactly as today.
- BR-6 lifts: `expire-offers` and `expire-pending-recoveries` can go on the schedule.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | System never sends a slot offer for an opening whose start time has passed. | Core goal |
| R1 | System expires a past-dated open slot opening rather than leaving it open. | Must-have |
| R2 | The guard applies to every path that can trigger the offer loop, present and future. | Must-have |
| R3 | Offers for still-future slots are unaffected — no regression to the live recovery flow. | Must-have |
| R4 | After the fix, `expire-offers` and `expire-pending-recoveries` can be scheduled (BR-6 lifts). | Must-have |
| R5 | A past-slot skip is distinguishable from a no-eligible-customers completion in the response and logs. | Must-have |
| R6 | A lead-time threshold (do not offer a slot starting within N minutes) applies. | Undecided — open question |

---

## Shapes (S)

### A: Route chokepoint guard

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | In `offer-loop/route.ts`, after the status and priority-window checks, compare `slotOpening.startsAt` against the current time. | |
| A2 | When `startsAt <= now`, set the opening to `expired` (reusing the existing `status = 'open'` guarded update) and return `{ success: true, skipped: true, reason: "slot_passed" }`. | |

Every trigger (`expire-offers`, `expire-pending-recoveries`, sooner-alert re-trigger, the in-process callers in `slot-recovery.ts` / `sooner-swap.ts`, the Stripe webhook) funnels through this one route, so one guard covers them all.

### B: Candidate-selection guard

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | In `getEligibleCustomers`, return `[]` when `slotOpening.startsAt <= now`, before selecting candidates. | |
| B2 | The route's existing empty-candidates path (`route.ts:91-99`) then expires the opening. | |

Reuses the empty-candidates expiry path, but reports `reason: "no_eligible_customers"` — fails R5.

### C: Trigger-side SQL filter

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | Add `slotOpenings.startsAt > now()` to the selection in `expire-offers` and `expire-pending-recoveries` so past openings are never passed to the loop. | |

Covers only those two triggers, and leaves past openings `open` forever — never expired. Fails R1, R2, R4.

### D: Chokepoint + defensive (A + B1)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| D1 | Shape A (authoritative guard + accurate `slot_passed` reason at the route). | |
| D2 | Shape B1 as defence in depth: `getEligibleCustomers` also returns `[]` for a past slot, guarding any future direct caller of the exported function. | |

---

## Fit Check

| Req | Requirement | Status | A | B | C | D |
|-----|-------------|--------|---|---|---|---|
| R0 | System never sends a slot offer for an opening whose start time has passed. | Core goal | ✅ | ✅ | ❌ | ✅ |
| R1 | System expires a past-dated open slot opening rather than leaving it open. | Must-have | ✅ | ✅ | ❌ | ✅ |
| R2 | The guard applies to every path that can trigger the offer loop, present and future. | Must-have | ✅ | ✅ | ❌ | ✅ |
| R3 | Offers for still-future slots are unaffected — no regression to the live recovery flow. | Must-have | ✅ | ✅ | ✅ | ✅ |
| R4 | After the fix, `expire-offers` and `expire-pending-recoveries` can be scheduled (BR-6 lifts). | Must-have | ✅ | ✅ | ❌ | ✅ |
| R5 | A past-slot skip is distinguishable from a no-eligible-customers completion in the response and logs. | Must-have | ✅ | ❌ | ❌ | ✅ |

**Notes:**
- C fails R0/R2: it filters only two triggers; the sooner-alert re-trigger inside `expire-offers`, the in-process callers and the webhook still reach the unguarded offer path.
- C fails R1/R4: filtered-out openings stay `open` indefinitely — never expired — so the underlying hazard persists and BR-6 cannot safely lift.
- B fails R5: it expires via the empty-candidates path, which reports `no_eligible_customers`, hiding the real reason from logs and operators.
- R6 (lead-time) is excluded from the fit check — it is an undecided open question, not yet a constraint. `startsAt <= now` is the baseline for every shape.

---

## Recommendation

**Shape D** — the route-level guard (A) is the single chokepoint every trigger passes through, with an accurate `slot_passed` reason; the defensive check in `getEligibleCustomers` (B1) protects any future direct caller of that exported function. Shape A alone is acceptable if we prefer the minimal change.

---

## Breadboard (mechanism)

```mermaid
flowchart TB
    subgraph triggers["TRIGGERS (all POST slotOpeningId)"]
        T1["expire-offers"]
        T2["expire-pending-recoveries"]
        T3["sooner-alert re-trigger"]
        T4["in-process: slot-recovery / sooner-swap"]
        T5["Stripe webhook"]
    end

    subgraph route["offer-loop/route.ts"]
        N1["status === 'open'?"]
        N2["priority window clear?"]
        N3["NEW A: startsAt <= now? → expire, reason slot_passed"]
        N4["getEligibleCustomers (NEW B1: [] if past)"]
        N5["sendOffer → SMS"]
    end

    T1 --> N1
    T2 --> N1
    T3 --> N1
    T4 --> N1
    T5 --> N1
    N1 --> N2 --> N3 --> N4 --> N5

    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    classDef newnode fill:#ffe082,stroke:#ffa000,color:#000
    class N1,N2,N4,N5 nonui
    class N3 newnode
```

**Legend:** grey = existing code; amber = new guard.

---

## Slices

One vertical slice — this is a single backend guard.

| Slice | Contents | Demo |
|-------|----------|------|
| V1: Past-slot guard | A1 + A2 (route guard, `slot_passed` reason, expire opening) + B1 (defensive `[]`) + anchored test | A past-dated open opening, triggered through the offer loop, expires and sends no SMS; a future opening still offers. |

Scheduling `expire-offers` and `expire-pending-recoveries` (lifting BR-6) is downstream of this slice landing and verifying — tracked separately, not inside V1.

---

## Open questions (human gate)

1. ~~**Shape**: D (chokepoint + defensive) or A (route guard only)?~~ **Decided 2026-10-19: D.**
2. ~~**R6 lead-time**~~ **Decided 2026-10-19:** ship `startsAt <= now` now; lead-time filed as a separate question (R6 stays Undecided for a later slice).
3. **Spec anchoring** (open): this is customer-facing offer behaviour — confirm it is written as a new use case (UC-3) with `AC-` criteria and an anchored test before IMPLEMENT. This is the remaining gate.
