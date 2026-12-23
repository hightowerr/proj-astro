# Slices — free bookings stop scoring as no-shows (#230)

**Shape:** B (one evidence rule, used by every reader). **Use case:** UC-11 — Status Approved.
**Waves:** 1. **Slices:** 1. **Critical path:** V1.

One slice, because every part of B depends on B1, and the four readers are each a few lines. A split would
leave a wave where the Connect card and the score disagree, which R4 forbids.

## Dependency graph

```
B1 evidence rule ──┬──> B2 scoring aggregate ──> B5 rescore (no code)
                   ├──> B3 outcome job
                   └──> B4 dashboard count ──> Connect card (unchanged)
```

## Wave 1

| Slice | Parts | Flows | Criteria | Depends on |
|---|---|---|---|---|
| [V1: Free bookings are no evidence](wave-1/V1-plan.md) | B1, B2, B3, B4, B5 | Main, A1, A2 | AC-113 to AC-119 | — |

**Demo:** seed a free shop with one customer and two ended free appointments, then run the outcome and
scoring jobs. The customer shows score 50, neutral. The Connect card shows no no-show line. Add one unpaid
paid appointment, and the customer drops to 10, risk.

## Status per use case

| Use case | Status | Gate |
|---|---|---|
| UC-11 | Approved | V1: shape:approved |
