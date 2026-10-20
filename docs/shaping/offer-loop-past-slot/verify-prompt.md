# VERIFY prompt — offer-loop past-slot guard (UC-3, #120)

Run this in a **fresh session**. You did not implement this slice. Verify it independently.
Do not fix anything. Record exit codes as the evidence, then write the verdict.

## Setup

1. Check out the branch under review: `shape/125-offer-loop-past-slot` (PR #126).
2. `pnpm install` if needed.
3. Export a working `POSTGRES_URL` before the human checks — without it the offer-loop
   route test **skips** and a skip is not a pass. The anchored UC-3 test needs no database.

## Spec

Read `docs/use-cases/UC-3-offer-loop-never-offers-a-past-slot.md`. Behaviour under test:
a slot whose start time is at or before now is never offered; it is expired, and the skip
reports `slot_passed`. A future slot is unaffected.

## Acceptance criteria — the exit code is the evidence

Each command must exit 0. Run each one and record the code.

| AC | Command |
|----|---------|
| AC-25 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-25"` |
| AC-26 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-26"` |
| AC-27 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-27"` |
| AC-28 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-28"` |

## Gates

- `pnpm check` — expect 0 errors (2 pre-existing import-order warnings in `actions.ts` and `messages.ts` are not from this slice).
- `pnpm blocklist` — expect pass.

## Human checks (need POSTGRES_URL)

Run `pnpm vitest run src/app/api/jobs/offer-loop/route.test.ts` and confirm it **ran**, not skipped.

| # | Check | Evidence |
|---|-------|----------|
| TC1 | A past-dated open slot run through the offer loop becomes `expired` and sends no SMS. | The test "expires a slot whose time has passed without sending an offer (UC-3, #120)" passes: status 200, `reason: slot_passed`, 0 offers, slot `expired`, Twilio mock not called. |
| TC2 | A future slot still sends an offer to an eligible customer. | The test "sends offer to first eligible customer" passes (regression, R3). |

## Adversarial checks

- Confirm AC-27 proves the guard returns **before** any database access: the db mock's
  `findFirst` is asserted not called. A guard placed after a query would still pass the
  behaviour but fail this assertion.
- Confirm the route guard sits **after** the status and priority-window checks, so a filled
  or priority-held slot keeps its existing skip reason, not `slot_passed`.
- Confirm no trigger bypasses the route: `expire-offers`, `expire-pending-recoveries`, the
  sooner-alert re-trigger, the in-process callers and the Stripe webhook all POST the
  `offer-loop` route (grep `offer-loop` under `src/`).

## Verdict

Write `docs/shaping/offer-loop-past-slot/verify.md`: PASS / PASS WITH FLAGS / FAIL, each AC's
exit code, gate results, the two human-check outcomes, and any trajectory flags. Then update
the loop contract and append a work-log entry. Flag any hallucinated dependency as a FAIL.
