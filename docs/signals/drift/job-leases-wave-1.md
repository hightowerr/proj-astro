# Drift — job-leases (#236), wave 1

Audited 2026-12-24 at `08b7dbf` plus the VERIFY flags (`docs/shaping/job-leases/verify.md`), against UC-2,
the V1 plan and its deviation table.

| # | Spec or plan | What diverged | Layer | Classification | Action | Why |
|---|---|---|---|---|---|---|
| D1 | V1 plan | The factory takes an optional `onSkipped` for two routes' fuller skipped answers. | PLAN | EVOLUTION | plan edit (deviation 1) | R5 required the old answers. |
| D2 | V1 plan | The `lease` option is required, not optional. | PLAN | EVOLUTION | plan edit (deviation 2) | A job route cannot be written without a lease. |
| D3 | V1 plan | `scan-calendar-conflicts` also dropped its `lockId` parser. | PLAN | EVOLUTION | plan edit (deviation 3) | Decision D4 covers every route. |
| D4 | V1 plan | The migration was renamed 0051 to 0053 after a prefix collision. | PLAN | EVOLUTION | plan edit (deviation 4) | drizzle-kit names by snapshot count. |
| D5 | V1 plan | The transport test mocks the lease module. | PLAN | EVOLUTION | plan edit (deviation 5) | AC-16 to AC-22 test authorization only. |
| D6 | V1 plan | Route tests mock the claim or insert a real lease row. | PLAN | EVOLUTION | plan edit (deviation 6) | Mocked tests had no database. |
| D7 | V1 plan | Three lock-id variables are no longer read. | PLAN | EVOLUTION | plan edit (deviation 7) | The lock ids are gone. |
| D8 | UC-2 BR-8 | AC-131 compared the expiry with the constant it measures, so no test pinned 15 minutes (F1). | SPEC | SHORTCUT | fix issue, fixed before close | The test asserted against the implementation, not the rule. |
| D9 | V1 plan | Two anchored suites kept a dead `lockId` and silently share the real lease (F4). | PLAN | SHORTCUT | fixed in the anchored suites; e2e specs parked as tech debt | The plan listed route tests, not every caller of the routes. |
| D10 | V1 plan | Two comments described the removed lock (F2, F3). | PLAN | SHORTCUT | fixed | The conversion script edited code, not prose. |
| D11 | Spike S3 | The spike named `ep-jolly-sun` as production; `.env.local` points at `ep-little-dream` (F6). | PLAN | SHORTCUT | spike corrected; production identity raised with the owner | The spike took the host from the October note, not the env file. |

## Ratio

- PLAN: 10 divergences, 7 EVOLUTION, 3 SHORTCUT.
- SPEC: 1 divergence, 1 SHORTCUT.
- All: 4 SHORTCUT of 11, 36 percent. Under the 50 percent flag.

## Follow-through

- D8 to D10 change tests and comments after VERIFY, so the wave returns to a narrow RE-VERIFY.
- F5 (architecture context still documents advisory locks, nine lines) is RETRO's (rule 11).
- Parked: the e2e specs `outcome-resolution`, `tier-system-edge-cases`, `tier-system-full-flow` still pass an ignored `lockId`.
