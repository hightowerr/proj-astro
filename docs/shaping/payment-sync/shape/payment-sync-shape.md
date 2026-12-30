# Shaping — a paid booking no longer depends on one webhook (#241)

**Status:** SHAPE complete 2026-12-29. **Shape B + C selected by the owner** after a mental-models run. Gate `shape:pending`.
**Rigor:** spec-anchored. Reason: payment state. **Surface:** fullstack.
**Brief:** [feature-brief.md](../feature-brief.md) · **Spike:** [spike.md](../spike.md) ·
**Use cases:** UC-8 (edited: step 6, new step 7 and flows 6a–6d), UC-2 (edited: twelve jobs)

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Every payment Stripe takes becomes a booked appointment, whether or not the webhook arrives | Core goal |
| R1 | The Customer is told the deposit is paid only once ShowUp has recorded it | Must-have |
| R2 | One confirmation per booking, whichever path records the payment first | Must-have |
| R3 | The Customer never sees an error for a payment Stripe accepted | Must-have |
| R4 | A booking stranded by a lost webhook is repaired without the Merchant pressing anything | Must-have |
| R5 | Every path applies a payment's state through one implementation | Must-have |
| R6 | Each run reports how many payments it repaired | Must-have |
| R7 | Works within Vercel Hobby: cron at most once a day | Must-have (constraint) |

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | Webhook books, confirms, syncs calendar, holds payout for a suspended shop |
| CUR2 | Reconcile button books and syncs calendar; refunds a cancelled booking's late success; sends no confirmation |
| CUR3 | Booking page confirms on Stripe's client answer, `succeeded` or `processing` |

## Shapes

| Shape | Mechanism |
|---|---|
| A | Honest waiting copy; still waits for the webhook |
| B | Page asks ShowUp to check Stripe on return; shows "confirmed" only when ShowUp has booked |
| C | Scheduled and on-demand sweep of stale pending payments |
| **B + C** | Both, on one pull module |

## Detail B + C: parts

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **P1** | **Payment sync module** — `syncPaymentIntent(intent, account)`: the union of CUR1 and CUR2. Records the status; guarded `pending → booked`; on the transition only, confirmation SMS and email, calendar sync, suspended-shop hold; a success on a booking cancelled before capture issues the compensating refund. Webhook, button, B and C all call it | |
| **P2** | **Webhook** — `applyPaymentIntentEvent` delegates to P1 for the intent; behaviour unchanged except D5 | |
| **P3** | **Return check (B)** — `POST /api/bookings/[bookingId]/payment-status`: retrieves the intent from Stripe on the shop's account, calls P1, answers `booked`, `processing` or `pending` | |
| **P4** | **Booking page (B)** — after `confirmPayment`, polls P3 for up to the wait (D3); shows "confirmed, deposit paid" on `booked`, processing copy on `processing`, fallback copy when the wait ends | |
| **P5** | **Sweep module (C)** — `sweepStalePayments({ shopId?, olderThan, limit })`: pending payments older than D4, each through P1; returns `{ checked, repaired, errors }` | |
| **P6** | **Daily job (C)** — `/api/jobs/sync-stale-payments`, under its lease (#236), all shops, logs the repair count (R6) | |
| **P7** | **Dashboard sweep (C)** — dashboard and appointments pages call P5 for the shop, time-boxed (D8); a Stripe error never blocks the page | |
| **P8** | **Reconcile button** — calls P5 for the shop with no age limit; gains confirmations and the suspended-shop hold | |

## Fit Check (R × B + C, and the rejected alternatives)

| Req | Requirement | Status | A | B | C | B + C |
|-----|-------------|--------|---|---|---|---|
| R0 | Every payment Stripe takes becomes a booked appointment, whether or not the webhook arrives | Core goal | ❌ | ❌ | ✅ | ✅ |
| R1 | The Customer is told the deposit is paid only once ShowUp has recorded it | Must-have | ✅ | ✅ | ❌ | ✅ |
| R2 | One confirmation per booking, whichever path records the payment first | Must-have | ✅ | ✅ | ✅ | ✅ |
| R3 | The Customer never sees an error for a payment Stripe accepted | Must-have | ✅ | ✅ | ✅ | ✅ |
| R4 | A booking stranded by a lost webhook is repaired without the Merchant pressing anything | Must-have | ❌ | ❌ | ✅ | ✅ |
| R5 | Every path applies a payment's state through one implementation | Must-have | ❌ | ✅ | ✅ | ✅ |
| R6 | Each run reports how many payments it repaired | Must-have | ❌ | ❌ | ✅ | ✅ |
| R7 | Works within Vercel Hobby: cron at most once a day | Must-have | ✅ | ✅ | ✅ | ✅ |

**Notes:** A fails R0, R4 and R6 because it still depends on the webhook alone. B alone fails R0 and R4 when the
customer closes the tab. C alone fails R1: the page still says "paid" first.

## Decisions

| ID | Decision | Answer | By |
|----|----------|--------|----|
| D1 | Shape | B + C | Owner, 2026-12-29 (mental models) |
| D2 | Sweep trigger | Daily cron + the Merchant's dashboard and appointments pages | Owner, 2026-12-29 |
| D3 | How long the page waits for ShowUp to record the payment | 10 seconds | Shape, for approval at the gate |
| D4 | Which payments a sweep picks up | Pending longer than 10 minutes | Shape, for approval at the gate |
| D5 | Webhook gains the compensating refund for a success on a booking cancelled before capture | Yes: the money is otherwise kept for a cancelled booking on every path today | Shape, for approval at the gate |
| D6 | Copy | Processing: "Payment processing. We'll text you as soon as it's confirmed." Fallback: "We've received your payment and are confirming your booking. You'll get a text shortly." | Shape, for approval at the gate |
| D7 | Daily job time | 01:30 UTC, before the 02:00 and 03:00 reminder jobs | Shape, for approval at the gate |
| D8 | Dashboard sweep bound | At most 10 payments and 3 seconds; then the page renders | Shape, for approval at the gate |

## Heuristic checks

- **H1 (every surface):** four paths apply a payment state — webhook, button, return check, sweep — all through P1.
- **H2 (environment half):** none new; `STRIPE_SECRET_KEY` exists. **Owner action:** none.
- **H6 (classify every hit):** spike S2 compares both existing paths line by line.
- **H7 (state each job leaves):** the transition is guarded on `pending`; a cancelled row is refunded, not booked.
- **H8 (real mechanism):** criteria run against the real database; Stripe's lookup is the one injected answer, and a staging TC uses real test-mode Stripe with the webhook disabled.
- **Grill from the outcome:** AC-137 to AC-139 are "Customer sees"; AC-136 is "Merchant sees".

## Architecture Context Updates Needed (RETRO applies)

- New invariant: a payment's state is applied only through `syncPaymentIntent`; the webhook is one of four callers.
- `architecture-context.md` Key Flows: booking payment — the return check and the sweep.
- UC-2: twelve scheduled jobs; `vercel.json` gains `sync-stale-payments`.
