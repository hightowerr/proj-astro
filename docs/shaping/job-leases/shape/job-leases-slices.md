# Slices — job leases (#236)

**Shape:** C. **Use case:** UC-2 — Status Reviewed. **Waves:** 1. **Slices:** 1. **Critical path:** V1.

One slice: the lease table, the factory option and the 11 routes move together. A partial move would leave
some jobs on the stuck-lock path, which R3 forbids.

| Slice | Parts | Flows | Criteria | Depends on |
|---|---|---|---|---|
| [V1: Jobs run under a lease](wave-1/V1-plan.md) | C1–C5 | Main, 3a, 3b, 3c | AC-125 to AC-131 | — |

**Demo:** run `recompute-scores` twice at once — one works, one answers `locked`. Kill a run mid-way, wait
past the lease, run again — it works. `select * from job_leases` shows the holder while a run is live.

| Use case | Status | Gate |
|---|---|---|
| UC-2 | Reviewed | V1: shape:pending |
