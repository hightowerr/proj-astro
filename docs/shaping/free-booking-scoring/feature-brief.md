# Feature brief — free bookings stop scoring as no-shows (#230)

**Issue:** hightowerr/proj-astro#230 (labels: bug, go-live). **Date:** 2026-12-23.

## Source

> In a shop that takes no payment, every booked appointment that ends is resolved as `voided` with reason
> `no_payment_required`, and scoring counts every `voided` as a no-show penalty. A customer who turns up to
> one free appointment drops from score 50 to 10 — risk tier. Two visits take them to 0.
> — #230, reproduced on staging, recorder run `202612220729`, journey J6.

> Risk tier is accurate. Customers treated fairly, no confounding scores without accurate facts.
> — Owner, 2026-12-23, on what the merchant pays for here.

## Goal

A merchant's risk tier reflects evidence of customer behaviour. An appointment that ends with no payment
required is no evidence, so it moves no score and counts as no no-show anywhere.

## Actors

- **Merchant**: reads customer tiers, the dashboard and the Connect card. Holds the true attendance facts.
- **Customer**: the person who booked. Gains or loses deposit terms and slot offers by tier.
- **System**: the outcome job, the scoring job and the dashboard.

## Flows (feature level)

1. A free appointment ends. The System resolves it and records no no-show.
2. The scoring job runs. The customer keeps the neutral starting score.
3. A paid appointment ends unpaid. The System still penalises it.
4. After deploy, the scoring job rescores every existing customer.
5. The Merchant of a free shop opens the dashboard. The Connect card shows no no-show count.

## Criteria (feature level)

- A customer whose only appointments are free keeps score 50 and the neutral tier.
- The outcome job reports no free appointment as a detected no-show.
- An unpaid paid appointment still counts against the score.
- Existing customers with free-appointment voids are rescored.
- The Connect card counts the same no-shows as the scoring rule (Owner decision, option A, 2026-12-23).

## Non-goals

- **Customer cancellations of free bookings.** These still score as voids today. Owner decision owed on how
  they score (Perfect-few detail 2). A separate change.
- **Merchant outcome records** (Attended, No-show, Rebooked for 14 days). Owner decided 2026-12-23. Weights
  are owed, so it is a later feature (Perfect-few detail 4).
- **The Connect card's amber trigger on unprotected bookings.** Issue #232.
- **Changes to the scoring weights or tier thresholds.** The fault is the count, not the weights.
- **Labels for free appointments in the appointments table and history card.** Cosmetic. Later.

## Evidence

- `docs/shaping/free-booking-scoring/spike.md` — every reader of a void outcome.
- Mental-models analysis of the Connect card (Goodhart's Law, Asymmetric Information, Trust):
  `Mental Models/WorkSpace/26-12-23_08-39-22_showup_connect_card_false_no_show_count/analysis_report.md`.
- Slice 7 pitch: a void is "payment required but not captured". The code counts every void. The pitch is the
  intended rule.
