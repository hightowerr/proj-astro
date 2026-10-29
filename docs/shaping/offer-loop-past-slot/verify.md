# VERIFY — Offer Loop Never Offers a Past Slot (UC-3, #120)

**Verdict: PASS**

Independent verification in a fresh session. Evidence is the exit code of each command.
The verifier did not implement the slice. POSTGRES_URL confirmed configured (Neon in
`.env.local`, dev in `.env`); vitest loads it via dotenv, so DB-backed tests ran and were
not skipped.

## Acceptance criteria

| AC | Criterion | Command | Exit code | Result |
|----|-----------|---------|-----------|--------|
| AC-25 | Slot at or before now is passed. | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-25"` | 0 | PASS |
| AC-26 | Future slot is not passed. | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-26"` | 0 | PASS |
| AC-27 | No eligible customer for a past-dated opening. | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-27"` | 0 | PASS |
| AC-28 | Past-dated open opening expired, no offer, reason slot_passed. | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-28"` | 0 | PASS |

## Gates

| Gate | Command | Exit code | Result |
|------|---------|-----------|--------|
| Lint + typecheck | `pnpm check` | 0 | PASS — 0 errors, 2 warnings (both pre-existing: import/order in `actions.ts` and `messages.ts`, not from this slice). |
| Blocklist | `pnpm blocklist` | 0 | PASS — 3 commits checked against origin/master. |

## Human checks (DB-backed)

`pnpm vitest run src/app/api/jobs/offer-loop/route.test.ts` — exit 0. RAN (not skipped):
8 tests passed.

- **TC1** — "expires a slot whose time has passed without sending an offer (UC-3, #120)":
  PASS. Status 200, reason `slot_passed`, 0 offers persisted, slot status `expired`,
  Twilio mock not called.
- **TC2** — "sends offer to first eligible customer" (future-slot regression, R3): PASS.
  Status 200, offer sent to the eligible customer, Twilio mock called once, offer row
  persisted with status `sent`.

## Adversarial checks

- **AC-27 proves no DB access before the guard.** `tests/anchored/uc-3-offer-loop-past-slot.test.ts:84`
  asserts `expect(findFirstMock).not.toHaveBeenCalled()`. Confirmed.
- **Guard ordering.** In `src/app/api/jobs/offer-loop/route.ts` the past-slot guard
  (line 92) sits AFTER the status check (lines 69–75) and the priority-window check
  (lines 78–87). A filled or priority-held slot keeps its existing skip reason
  (`slot_status_*` / `priority_window_active`), not `slot_passed`. Confirmed.
- **Every trigger reaches the guard.** `grep -rn "offer-loop" src/` shows all callers POST
  the offer-loop route, none bypasses it:
  - `src/lib/slot-recovery.ts:220` (in-process, cancellation) — POST
  - `src/lib/sooner-swap.ts:138` — POST
  - `src/app/api/jobs/expire-offers/route.ts:74` and `:109` (incl. sooner-alert re-trigger) — POST
  - `src/app/api/jobs/expire-pending-recoveries/route.ts:127` — POST
  - `src/app/api/stripe/webhook/route.ts:150` — POST
  Defence in depth: `getEligibleCustomers` (`src/lib/slot-recovery.ts:309`) early-returns
  `[]` for a passed slot before any DB access.
- **No hallucinated dependencies.** `slotHasPassed` and `getEligibleCustomers` exist in
  `src/lib/slot-recovery.ts` and are imported correctly by the route and tests; typecheck
  (`tsc --noEmit`) passed.

## Trajectory flags

- Non-blocking stderr in the DB-backed test: `[calendar-cache] Redis unavailable; falling
  back to Google API`. This is the test environment lacking Redis, not a slice defect. All
  tests still pass. Friction signal only.
