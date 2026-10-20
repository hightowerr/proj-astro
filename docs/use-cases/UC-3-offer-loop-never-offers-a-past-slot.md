# UC-3 — Offer Loop Never Offers a Slot That Has Passed

**Rigor:** spec-anchored. **Issue:** #120. **Shaping:** [offer-loop-past-slot-shape.md](../shaping/offer-loop-past-slot/offer-loop-past-slot-shape.md).
**Status:** shape approved 2026-10-19 (owner). V1 implemented 2026-10-19. VERIFIED PASS 2026-10-20 (independent fresh session; AC-25 to AC-28 exit 0, TC1/TC2 pass). DRIFT AUDITED + RETRO applied. Merge PR #126 and lift UC-2 BR-6 remain.

## Actors

- **System**: ShowUp's offer loop, which selects a customer for a released slot and sends an offer.
- **Trigger**: any caller that starts the offer loop for a slot opening — `expire-offers`, `expire-pending-recoveries`, the sooner-alert re-trigger, the in-process callers in slot recovery and sooner swap, and the Stripe webhook.
- **Customer**: a person who could receive a slot offer by SMS.

## Scope

Whether the offer loop offers a slot whose start time has passed. The loop's customer selection,
ordering and messaging are otherwise out of scope and do not change for a future slot.

## Preconditions

- A slot opening exists with status `open`.
- A trigger starts the offer loop for that opening.

## Main Success Flow

1. Trigger starts the offer loop for a slot opening.
2. System reads the opening's start time.
3. System finds the start time is in the future.
4. System selects an eligible customer and sends the offer, as today.

## Alternate Flows

- **3a. The start time is at or before the current time.** System expires the opening, sends no offer, and reports the skip as `slot_passed`.
- **3b. The opening is not `open`.** System skips, as today (prior guard).
- **3c. A priority window is still active.** System skips, as today (prior guard).

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | A slot whose start time is at or before the current time has passed. |
| BR-2 | The System offers no slot that has passed, through any trigger. |
| BR-3 | The System expires a passed open slot rather than leaving it open. |
| BR-4 | The System reports a passed-slot skip distinctly from a no-eligible-customers completion. |
| BR-5 | The System does not change its behaviour for a slot whose start time is still in the future. |

## Success Postconditions

- A future slot still produces an offer to an eligible customer.
- A passed slot is `expired` and produces no offer.

## Failure Postconditions

- A passed slot sends no SMS to a customer.
- A passed open slot does not remain `open` after the loop processes it.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-25 | System treats a slot whose start time is at or before the current time as passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-25"` |
| AC-26 | System treats a slot whose start time is in the future as not passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-26"` |
| AC-27 | System returns no eligible customer for a past-dated slot opening. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-27"` |
| AC-28 | System expires a past-dated open slot opening and sends no offer, reporting the skip as slot_passed. | V1 | `pnpm vitest run tests/anchored/uc-3-offer-loop-past-slot.test.ts -t "AC-28"` |

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | A seeded past-dated open slot, run through the offer loop, becomes `expired` and sends no SMS. |
| TC2 | A seeded future slot, run through the offer loop, still sends an offer to an eligible customer. |

## Downstream (not in this slice)

Once V1 lands and verifies, UC-2 BR-6 can lift: `expire-offers` and `expire-pending-recoveries`
can go on the cron schedule. That scheduling change is separate work, tracked in the loop contract
backlog.

## Open questions

- A lead-time threshold (do not offer a slot starting within N minutes) is deferred (R6 in the shaping doc). This use case guards only on `startsAt <= now`.
