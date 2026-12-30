# Slices — a paid booking no longer depends on one webhook (#241)

**Shape:** B + C. **Use cases:** UC-8 (Reviewed), UC-2 (Reviewed). **Waves:** 2. **Critical path:** V1 → V2.

| Wave | Slice | Parts | Flows | Criteria | Depends on |
|---|---|---|---|---|---|
| 1 | [V1: One sync module, swept daily and on the dashboard](wave-1/V1-plan.md) | P1, P2, P5, P6, P7, P8 | 6, 6a, 6d | AC-132 to AC-136, AC-140 | — |
| 2 | [V2: The page waits for ShowUp before saying paid](wave-2/V2-plan.md) | P3, P4 | 6, 6b, 6c, 7 | AC-137 to AC-139 | V1 (P1) |

V1 first: it fixes the stranded booking (R0, R4) with no customer-facing change. V2 then changes what the
customer reads, and needs P1.

**Demo V1:** disable the webhook locally, pay, wait past 10 minutes, open the dashboard — the booking appears
and one confirmation is sent. **Demo V2:** pay with the webhook disabled — the page says confirmed after the
check; with a processing test method, it says processing.

| Use case | Status | Gate |
|---|---|---|
| UC-8 | Reviewed | V1: shape:approved · V2: shape:approved |
| UC-2 | Reviewed | (V1 adds the twelfth job) |
