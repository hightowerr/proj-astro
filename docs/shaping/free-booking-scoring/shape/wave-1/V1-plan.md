# V1 plan — free bookings are no evidence

**Implements:** UC-11 flows main, A1, A2. **Criteria:** AC-113 to AC-119. **Wave base:** set at TRIGGER.
**Branch:** `feat/230-free-booking-scoring`, worktree `../proj-astro-230`.

## Files to create

| File | Purpose |
|---|---|
| `src/lib/scoring-evidence.ts` | B1. `NO_PAYMENT_REQUIRED_REASON`; `isEvidentialVoid(financialOutcome, resolutionReason)`; `isNoShow(status, financialOutcome, resolutionReason)`; `noShowWhere()` returning a Drizzle SQL condition for the same rule |
| `tests/anchored/uc-11-free-booking-scoring.test.tsx` | AC-113 to AC-119. `// @vitest-environment node`. DB-backed through `requirePostgresUrl`, as UC-4 does. AC-118 renders `ConnectCard` with `react-dom/server` `renderToStaticMarkup` and asserts the text |
| `src/lib/__tests__/scoring-evidence.test.ts` | Unit cases for both predicates, every reason in the spike's S1 table |

## Files to modify

| File | Change |
|---|---|
| `src/lib/queries/scoring.ts` | B2. Void branch becomes `row.financialOutcome === "voided" && isEvidentialVoid(...)`. A free appointment falls through every branch and adds nothing; it still sets `lastActivityAt` |
| `src/app/api/jobs/resolve-outcomes/route.ts` | B3. `shouldRecordNoShow = isNoShow(appointment.status, financialOutcome, resolutionReason)` |
| `src/lib/queries/dashboard.ts` | B4.1. New `countShopNoShows(shopId)` using `noShowWhere()` |
| `src/app/app/dashboard/page.tsx` | B4.2. The Connect no-show query calls `countShopNoShows` |
| `docs/context/anchored-criteria.md` | Register AC-113 to AC-119 |
| `docs/context/progress-tracker.md`, `docs/loops/feature-loop-contract.md`, `docs/loops/work-log.md` | Loop bookkeeping |

`connect-card.tsx` does not change. Nothing changes in the schema, so no migration.

## Data shapes

- `isEvidentialVoid(outcome: string | null, reason: string | null): boolean` — true when the outcome is a void
  and the reason is not "no payment required".
- `isNoShow(status, outcome, reason): boolean` — `status === "booked" && isEvidentialVoid(outcome, reason)`.
- `noShowWhere(): SQL` — `status = 'booked' and financial_outcome = 'voided' and resolution_reason is distinct from 'no_payment_required'`.
  A null reason counts as evidence, which matches the current behaviour for any row with no reason.

## Test fixtures (AC-113 to AC-119)

- One shop, payment mode none, Connect not complete. Customers created through the existing queries, as UC-4 does.
- Appointments inserted directly with `endsAt` and `createdAt` in the last 30 days, then resolved by calling the
  `resolve-outcomes` route handler, so AC-113 to AC-115 exercise the real writer.
- AC-116: one appointment with `paymentRequired` true and payment status not succeeded, resolved by the job.
- AC-117: write a stale `customerScores` row (score 10, tier risk, `voidedLast90Days` 1) for a customer with one
  free void, then call `computeScoreAndTier` and read the row back.
- AC-118: free shop with two ended free appointments; `countShopNoShows` returns 0; render `ConnectCard` with
  that count at trial day 3 (renders nothing) and day 7 (renders, with no "no-show" text).
- AC-119: one booked appointment resolved unpaid, plus one cancelled void; `countShopNoShows` returns 1.

## Dependencies

None. One slice.

## Discrimination (for VERIFY)

- Revert `isEvidentialVoid` to return `outcome === "voided"` → AC-113, AC-114 and AC-117 go red. (Corrected
  by DRIFT AUDIT: AC-118 reads only the query form, so this mutation cannot reach it.)
- Drop the reason clause from `noShowWhere` → AC-118 goes red (VERIFY mutation 9).
- Drop the status check from `noShowWhere` → AC-119 goes red (the cancelled void is counted).
- Make `isEvidentialVoid` return false for every reason → AC-116 goes red. (Corrected: AC-119 reads only the
  query form.)

## Deviation table (IMPLEMENT fills)

| # | Planned | Built | Why | Pattern reused |
|---|---|---|---|---|
| 1 | `isNoShow` and `noShowWhere` test `status === "booked"` | They test status `booked` or `ended` | The outcome job moves a resolved appointment to `ended`, so a booked-only rule counted no resolved no-show. AC-119 caught it. Structural: BR-3 still says "booked, not cancelled" | — |
| 2 | Test files to modify: none outside the new tests | `src/app/api/jobs/resolve-outcomes/route.test.ts` changed | Its no-show case seeded a free booking, so it pinned the #230 defect. It now seeds a paid booking that ended unpaid | — |
| 4 | — (DRIFT AUDIT, VERIFY F1) | `src/app/app/appointments/page.tsx` Connect nudge count calls `countShopNoShows` | The spike missed this sixth reader; BR-4 covers it. SPEC SHORTCUT, fixed before the wave closes | guard-by-construction |
| 5 | — (DRIFT AUDIT, VERIFY F2, owner) | `customer-history-card.tsx` labels an ended free appointment "No payment taken"; a cancelled void keeps its label (BR-8) | BR-11 and AC-124 added; SPEC EVOLUTION, gate re-approval owed | — |
| 6 | — (DRIFT AUDIT, VERIFY F3) | `src/lib/__tests__/scoring-evidence-agreement.test.ts` pins `noShowWhere` to `isNoShow` over 28 status and reason rows | The rule has a TypeScript form and a query form; nothing tied them | — |
| 3 | AC-115 asserts the job total is 0 | It also narrows the job's history floor to the test's own window | The outcome job selects across every shop. The floor keeps older rows from other suites out of the total | extract-for-testability (env injection) |
