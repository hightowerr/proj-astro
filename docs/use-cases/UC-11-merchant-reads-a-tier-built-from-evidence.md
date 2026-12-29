# UC-11 — Merchant reads a tier built from evidence

**Rigor:** spec-anchored. **Issue:** #230. **Shaping:** [free-booking-scoring-shape.md](../shaping/free-booking-scoring/shape/free-booking-scoring-shape.md).
**Status:** Complete. TC1 to TC3 passed on staging 2026-12-23. Shape B selected and the V1 gate approved by the owner on 2026-12-23. V2 added and approved the same day ("fix it"). DRIFT AUDIT 2026-12-23 added BR-11 and AC-124 (SPEC EVOLUTION, VERIFY flag F2), and the owner re-approved the V1 gate the same day. The gate line in `docs/loops/feature-loop-contract.md`
is authoritative.

## Overview

- **Goal:** the Merchant reads a customer tier and a no-show count that rest only on evidence of what the
  customer did.
- **Primary actor:** Merchant.
- **Supporting actors:** System (the outcome job, the scoring job, the dashboard). Customer (the person
  whose appointments the System scores).

## Scope

How the System counts an appointment that ends with no payment required (V1), and how it counts an
appointment after the outcome job resolves it (V2). The scoring weights, the tier thresholds and the deposit
rules do not change. Customer cancellations of free bookings and confirmation
expiry keep their current effect. Merchant outcome records are a later use case.

## Preconditions

- The shop has customers with appointments that have ended.
- The outcome job has resolved those appointments.

## Main Success Scenario

1. Customer attends an appointment that requires no payment, and the appointment ends.
2. System resolves the appointment as needing no payment and records no no-show (BR-2, BR-3).
3. System scores the customer and adds nothing for that appointment (BR-2).
4. System keeps the customer in the tier their other evidence gives, neutral if they have none (BR-5).
5. Merchant opens the dashboard and the customer history, and sees no no-show for that appointment (BR-4, BR-11).
6. Merchant reads the customer's tier, and it rests only on evidence.

## Alternative Flows

- **A1. Trigger: step 1, the appointment required a payment that the System did not take.** System records a
  no-show and applies the existing void penalty (BR-6). Resume at step 4.
- **A2. Trigger: step 3, the System stored the customer's score before this change.** System rescores the
  customer on its next scoring run and replaces the stored score, tier and figures (BR-7). Resume at step 5.
- **A3. Trigger: step 1, the customer cancelled the appointment.** System applies the current cancellation
  scoring, unchanged by this use case (BR-8). The use case ends.
- **A4. Trigger: step 1, the appointment required a payment that the System took.** System counts a completed
  visit in the score and in the no-show stats, after the outcome job resolves it (BR-9, BR-10). Resume at step 4.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | A free appointment is an appointment that ends with no payment required. |
| BR-2 | A free appointment that ends is no evidence: it adds no points, no void and no no-show. |
| BR-3 | A no-show is a booked appointment that required a payment the System did not take. |
| BR-4 | Every count of no-shows applies BR-3: the outcome job, its total and the dashboard. |
| BR-5 | A customer with no evidence holds the starting score of 50 and the neutral tier. |
| BR-6 | An appointment that required payment and ended unpaid keeps its existing penalty. |
| BR-7 | A rescore applies these rules to every appointment in the scoring window, past ones included. |
| BR-8 | Cancellations and confirmation expiry keep their current scoring until a later use case changes them. |
| BR-9 | An appointment the outcome job resolved still counts as kept, the same as one not yet resolved. |
| BR-10 | The no-show stats count completed visits and no-shows by the same rules as the score: BR-2, BR-3 and BR-9. |
| BR-11 | A label the Merchant reads applies BR-3: an ended free appointment never reads as a no-show. |

## Success Postconditions

- A customer whose only appointments are free holds score 50 and the neutral tier.
- The outcome job's no-show total excludes free appointments.
- The Merchant of a free shop sees no no-show count for appointments that required no payment.
- The customer history labels an ended free appointment "No payment taken", never "No-show".
- A paid visit that ended earns its settled credit, and the no-show stats count it as completed.
- The no-show stats count a resolved no-show and never a free appointment.

## Failure Postconditions

- An unpaid appointment that required payment still lowers the score by the existing penalty.
- The financial outcome stored on every appointment stays unchanged.
- A scoring run that fails for one customer leaves that customer's stored score unchanged, as today.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.
Criteria marked DB run against the test database.

| ID | Criterion | Flow | Verification command |
|----|-----------|------|----------------------|
| AC-113 | System scores a customer with one ended free appointment at 50, in the neutral tier. (DB) | Main 3–4 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-113"` |
| AC-114 | System keeps a customer with two ended free appointments in 90 days out of the risk tier. (DB) | Main 4 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-114"` |
| AC-115 | System records no no-show and counts none when the outcome job resolves a free appointment. (DB) | Main 2 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-115"` |
| AC-116 | System scores a customer with one recent unpaid paid appointment at 10, in the risk tier. (DB) | A1 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-116"` |
| AC-117 | System rescores a stored risk-tier customer whose only voids are free appointments to neutral. (DB) | A2 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-117"` |
| AC-118 | Merchant sees no no-show count on the Connect card of a free shop with ended appointments. (DB) | Main 5 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-118"` |
| AC-119 | System counts one dashboard no-show for a booked appointment that ended unpaid. (DB) | A1 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-119"` |
| AC-124 | Merchant sees no "No-show" label in the customer history for an ended free appointment. (DB) | Main 5 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-124"` |
| AC-120 | System adds the settled credit for a paid visit that the outcome job resolved. (DB) | A4 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-120"` |
| AC-121 | System counts a resolved paid visit as completed in the no-show stats. (DB) | A4 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-121"` |
| AC-122 | System counts a resolved unpaid paid appointment as a no-show in the no-show stats. (DB) | A1 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-122"` |
| AC-123 | System counts no free appointment as a no-show in the no-show stats, resolved or not. (DB) | Main 2 | `pnpm vitest run tests/anchored/uc-11-free-booking-scoring.test.tsx -t "AC-123"` |

No criterion covers A3: BR-8 keeps that behaviour as it is, and the existing scoring tests cover it.

## Human Checks (VERIFY)

| # | Check | Result |
|---|-------|--------|
| TC1 | On staging, run the scoring job by hand, then open the customers page. "Attended Once" and "Attended Twice" from run `202612220729` show neutral. | **PASS 2026-12-23** on shop `tc1-again` (the run `202612220729` shop no longer existed). Free visits resolved `voided / no_payment_required`; scores reset by hand to the #230 state (0, risk, 2 voids); after both jobs, both read 50, neutral, 0 voids, no-show count 0. History card "No payment taken"; dashboard shows no Connect no-show line. |
| TC2 | On staging, rerun recorder journey J6. The outcome job reports no detected no-show for the free bookings. | **PASS 2026-12-23**. A new free booking resolved with `noShowsDetected: 0`. The same step on the stale pre-fix build had reported 4. |
| TC3 | On staging, after both nightly jobs, a customer with two paid visits shows score 90 and the top tier on the customers page (two visits in the last 30 days, +20 each). | **PASS 2026-12-23**. Two Stripe test-mode deposits (£10 each) on the same customer as three free visits: resolved `settled / payment_captured`, no-show stats completed 2 / no-show 0, score 90, top, voids 0. Customers page and dashboard show the top tier. |
