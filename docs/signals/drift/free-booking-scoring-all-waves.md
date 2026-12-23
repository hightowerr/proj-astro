# Drift — free-booking-scoring (#230), waves 1 and 2

Audited 2026-12-23 at `163e0fe` plus the VERIFY flags, against UC-11, the V1 and V2 plans and both deviation
tables. Source: `docs/shaping/free-booking-scoring/verify.md`.

| # | Spec or plan | What diverged | Layer | Classification | Action | Why |
|---|---|---|---|---|---|---|
| D1 | V1 plan | The no-show rule tests status booked or ended, not booked only. | PLAN | EVOLUTION | plan edit (deviation 1) | The outcome job sets a resolved appointment to ended. |
| D2 | V1 plan | An existing route test changed from a free booking to an unpaid paid booking. | PLAN | EVOLUTION | plan edit (deviation 2) | The old test pinned the defect this feature removes. |
| D3 | V1 plan | AC-115 narrows the job history floor to its own window. | PLAN | EVOLUTION | plan edit (deviation 3) | The outcome job selects across every shop in the test database. |
| D4 | V1 plan, verify prompt | Two discrimination predictions named criteria the mutation could not reach. | PLAN | SHORTCUT | plan edit | The plan did not check which form of the rule each criterion reads. |
| D5 | UC-11 BR-4 | The appointments page counted every void as a no-show for its Connect nudge. | SPEC | SHORTCUT | fix issue, fixed before close | The spike sorted grep hits by eye and missed this reader. |
| D6 | UC-11 | The customer history labelled an attended free visit "No-show". | SPEC | EVOLUTION | criterion edit + re-approval (BR-11, AC-124) | The owner extended UC-11 to labels the Merchant reads. |
| D7 | V1 plan | The rule exists as a predicate and a query condition with no link. | PLAN | EVOLUTION | plan edit, agreement test added | One test now pins both forms to the same answers. |

## Ratio

- PLAN: 5 divergences, 4 EVOLUTION, 1 SHORTCUT.
- SPEC: 2 divergences, 1 EVOLUTION, 1 SHORTCUT.
- All: 2 SHORTCUT of 7, 29 percent. Under the 50 percent flag.

## Follow-through

- D5 and D6 change code after VERIFY, so the wave returns to VERIFY (RE-VERIFY, fresh session).
- D6 resets the V1 gate to `shape:pending` until the owner re-approves UC-11.
