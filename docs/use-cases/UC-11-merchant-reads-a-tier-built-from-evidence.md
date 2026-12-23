# UC-11 — Merchant reads a tier built from evidence

**Rigor:** spec-anchored. **Issue:** #230. **Shaping:** [free-booking-scoring-shape.md](../shaping/free-booking-scoring/shape/free-booking-scoring-shape.md).
**Status:** Approved. Shape B selected and the gate approved by the owner on 2026-12-23. The gate line in `docs/loops/feature-loop-contract.md`
is authoritative.

## Overview

- **Goal:** the Merchant reads a customer tier and a no-show count that rest only on evidence of what the
  customer did.
- **Primary actor:** Merchant.
- **Supporting actors:** System (the outcome job, the scoring job, the dashboard). Customer (the person
  whose appointments the System scores).

## Scope

How the System counts an appointment that ends with no payment required. The scoring weights, the tier
thresholds and the deposit rules do not change. Customer cancellations of free bookings and confirmation
expiry keep their current effect. Merchant outcome records are a later use case.

## Preconditions

- The shop has customers with appointments that have ended.
- The outcome job has resolved those appointments.

## Main Success Scenario

1. Customer attends an appointment that requires no payment, and the appointment ends.
2. System resolves the appointment as needing no payment and records no no-show (BR-2, BR-3).
3. System scores the customer and adds nothing for that appointment (BR-2).
4. System keeps the customer in the tier their other evidence gives, neutral if they have none (BR-5).
5. Merchant opens the dashboard and sees no no-show count for that appointment (BR-4).
6. Merchant reads the customer's tier, and it rests only on evidence.

## Alternative Flows

- **A1. Trigger: step 1, the appointment required a payment that the System did not take.** System records a
  no-show and applies the existing void penalty (BR-6). Resume at step 4.
- **A2. Trigger: step 3, the System stored the customer's score before this change.** System rescores the
  customer on its next scoring run and replaces the stored score, tier and figures (BR-7). Resume at step 5.
- **A3. Trigger: step 1, the customer cancelled the appointment.** System applies the current cancellation
  scoring, unchanged by this use case (BR-8). The use case ends.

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

## Success Postconditions

- A customer whose only appointments are free holds score 50 and the neutral tier.
- The outcome job's no-show total excludes free appointments.
- The Merchant of a free shop sees no no-show count for appointments that required no payment.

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

No criterion covers A3: BR-8 keeps that behaviour as it is, and the existing scoring tests cover it.

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | On staging, run the scoring job by hand, then open the customers page. "Attended Once" and "Attended Twice" from run `202612220729` show neutral. |
| TC2 | On staging, rerun recorder journey J6. The outcome job reports no detected no-show for the free bookings. |
