# Shaping — free bookings stop scoring as no-shows (#230)

**Status:** SHAPE complete 2026-12-23. **Shape B selected.** Gate `shape:approved` 2026-12-23.
**Rigor:** spec-anchored. Reason: the tier sets deposit amounts and payment mode, which is payment state.
**Surface:** fullstack. Two jobs change, and one dashboard card changes what it shows.
**Brief:** [feature-brief.md](../feature-brief.md) · **Spike:** [spike.md](../spike.md) ·
**Use case:** [UC-11](../../../use-cases/UC-11-merchant-reads-a-tier-built-from-evidence.md)

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A customer whose only appointments are free keeps the neutral starting score and tier | Core goal |
| R1 | The outcome job does not report a free appointment as a detected no-show | Must-have |
| R2 | An unpaid appointment that required payment still counts against the score, as today | Must-have |
| R3 | Existing customers scored on free-appointment voids get the corrected score with no backfill script | Must-have |
| R4 | Every surface that counts no-shows uses one definition, the Connect card included (Owner, option A) | Must-have |
| R5 | No schema migration, and the financial outcome ledger keeps its current values | Must-have |
| R6 | Customer cancellations of free bookings and confirmation expiry score as they do today | Must-have (scope fence) |
| 🟡 R7 | A visit the outcome job has resolved counts in the score and the no-show stats, as an unresolved one would | Must-have (added 2026-12-23, IMPLEMENT finding, owner: "fix it") |

R6 is a fence, not a goal. Detail 2 changes those rules later, with its own decision.

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | Outcome resolver writes a void with reason "no payment required" for every free appointment that ends |
| CUR2 | Scoring aggregate counts every void into the void bucket and the 90-day void count, any reason |
| CUR3 | Outcome job records a no-show for every booked void and counts it in its total |
| CUR4 | Dashboard query counts every void in an unconnected shop as a no-show for the Connect card |
| CUR5 | Scoring job rescores every customer nightly and on a manual call |

## A: Filter the reason in each reader

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | Add "reason is not no payment required" to the scoring aggregate's void branch | |
| A2 | Add the same check to the outcome job's no-show condition | |
| A3 | Add the same check to the dashboard Connect query | |

## B: One evidence rule, used by every reader

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **B1** | **Evidence rule module** | |
| B1.1 | Predicate: a void counts as evidence unless its reason is "no payment required" | |
| B1.2 | Predicate: a no-show is a booked appointment with an evidential void | |
| B1.3 | Query fragment: the same no-show rule for counting in the database | |
| **B2** | **Scoring** | |
| B2 | Scoring aggregate counts a void only when B1.1 holds; a free appointment falls through to no bucket → calls B1.1 | |
| **B3** | **Outcome job** | |
| B3 | Outcome job records and counts a no-show only when B1.2 holds → calls B1.2 | |
| **B4** | **Connect card count** | |
| B4.1 | Extract the dashboard no-show count into a query function → uses B1.3 | |
| B4.2 | Dashboard page calls B4.1; the card itself does not change | |
| **B5** | **Rescore** | |
| B5 | No new code. The nightly scoring job rescores everyone after deploy; staging gets a manual call | |
| 🟡 **B6** | 🟡 **Resolved visits count (V2)** | |
| 🟡 B6.1 | Evidence rule gains a kept-status rule (booked or ended) and a completed-visit predicate → B1 | |
| 🟡 B6.2 | Scoring aggregate counts a settled visit through the completed-visit predicate → calls B6.1 | |
| 🟡 B6.3 | No-show stats aggregate counts completed visits and no-shows through B1 and B6.1; an unresolved past appointment counts as a no-show only when payment was required | |

## C: Change the writer — free appointments get their own outcome

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | Add a new financial outcome value for "no payment required" | |
| C2 | Migrate existing rows from void to the new value | |
| C3 | Update every reader of the outcome enum, the appointments filter and billing types | ⚠️ |

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | A customer whose only appointments are free keeps the neutral starting score and tier | Core goal | ✅ | ✅ | ✅ |
| R1 | The outcome job does not report a free appointment as a detected no-show | Must-have | ✅ | ✅ | ✅ |
| R2 | An unpaid appointment that required payment still counts against the score, as today | Must-have | ✅ | ✅ | ✅ |
| R3 | Existing customers scored on free-appointment voids get the corrected score with no backfill script | Must-have | ✅ | ✅ | ❌ |
| R4 | Every surface that counts no-shows uses one definition, the Connect card included (Owner, option A) | Must-have | ❌ | ✅ | ❌ |
| R5 | No schema migration, and the financial outcome ledger keeps its current values | Must-have | ✅ | ✅ | ❌ |
| R6 | Customer cancellations of free bookings and confirmation expiry score as they do today | Must-have | ✅ | ✅ | ✅ |
| 🟡 R7 | A visit the outcome job has resolved counts in the score and the no-show stats, as an unresolved one would | Must-have | ✅ | ✅ | ❌ |

**Notes:**
- A fails R4: three copies of the rule drift apart. Detail 2 and merchant records will both edit the rule.
- 🟡 R7 was added after the fit check chose B. A and B both take the status fix; C would need it too, and stays rejected.
- C fails R3 and R5: it needs an enum migration and a row migration. C3 is flagged: the reader list for a new
  enum value is unknown.

**Selected: B.** It is A with the rule stated once, so later changes edit one module.

## Decisions

| ID | Decision | Answer | By |
|----|----------|--------|----|
| D1 | A free appointment that ends scores neutral, not as a credit | Neutral | Owner, 2026-12-23 |
| D2 | The Connect card counts the same no-shows as the rule (option A); amber on unprotected bookings is #232 | Option A | Owner, 2026-12-23, after the mental-models run |
| D3 | A no-show requires a booked appointment, so a cancellation is never a Connect card no-show | Yes — follows from B1.2 and the card's own word "no-show" | Shape, for Owner approval at the gate |

D3 changes the card in one more case: today a cancelled appointment with no payment counts as a card no-show.
In an unconnected shop that is a customer cancellation. After B, it is not counted. Approving the gate approves D3.

## Detail B: Affordances

### UI Affordances

| # | Place | Affordance | Wires Out |
|---|-------|-----------|-----------|
| U1 | Dashboard | Connect card no-show line "You had N no-shows with no deposit collected" | — |
| U2 | Dashboard | Connect card amber variant, shown when N > 0 | — |
| U3 | Customers page, dashboard tables | Tier and 90-day void figures | — |

### Non-UI Affordances

| # | Place | Affordance | Wires Out | Returns To |
|---|-------|-----------|-----------|-----------|
| N1 | Evidence rule module | void-is-evidence predicate (B1.1) | — | N3 |
| N2 | Evidence rule module | no-show predicate and query fragment (B1.2, B1.3) | — | N4, N5 |
| N3 | Scoring aggregate | count voids that pass N1 | → N1 | N6 |
| N4 | Outcome job | record no-show when N2 holds | → N2, → stats table | — |
| N5 | Dashboard query | count no-shows in the shop | → N2 | U1, U2 |
| N6 | Scoring job | score, tier, stats per customer | → N3, → score table | U3 |

```mermaid
flowchart TB
  subgraph rule["PLACE: Evidence rule module"]
    N1["N1: void is evidence"]
    N2["N2: no-show rule + query fragment"]
  end
  subgraph jobs["PLACE: Background jobs"]
    N4["N4: outcome job — record no-show"]
    N6["N6: scoring job"]
    N3["N3: scoring aggregate"]
  end
  subgraph dash["PLACE: Dashboard"]
    N5["N5: no-show count query"]
    U1["U1: no-show line"]
    U2["U2: amber variant"]
    U3["U3: tier + void figures"]
  end
  N3 --> N1
  N4 --> N2
  N5 --> N2
  N6 --> N3
  N5 -.-> U1
  N5 -.-> U2
  N6 -.-> U3
  classDef ui fill:#ffb6c1,stroke:#d87093,color:#000
  classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
  class U1,U2,U3 ui
  class N1,N2,N3,N4,N5,N6 nonui
```

**Legend:** pink = UI affordances; grey = code affordances; solid = calls; dashed = returns and reads.

The `/breadboarding` skill is not installed in this environment. The tables follow the shaping skill's
breadboard format by hand.

## Heuristic checks

- **H1 (every surface):** the spike found four readers. The issue named two. The Connect card is the third
  surface, and the aggregate's tier rule is the fourth. All four are in B.
- **H2 (environment half):** none. No variable, secret or provider setting changes.
- **H3 (persisted copy of a message):** none. No message changes.
- **Every place a number is read:** the no-show count shows once (U1). The 90-day void count shows on three
  surfaces, all from stored stats, so the rescore (B5) fixes them together.
- **Grill from the customer's outcome:** AC-118 is a "Merchant sees" criterion on the rendered card.

## Architecture Context Updates Needed (RETRO applies)

- `docs/context/project-overview.md` feature 7: "Voided outcomes increment no-show stats" becomes "A void
  counts as evidence only when payment was required."
- `docs/context/architecture-context.md` tier scoring: name the evidence rule module as the one place the
  no-show rule lives.
