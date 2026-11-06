# Drift Audit — connect direct charges (#151)

**Date**: 2026-11-05
**Feature**: a new merchant onboards under direct charges with Stripe-managed risk, deposits charge on the
connected account with a 50p application fee, and refunds, disputes and payouts still behave correctly.
**Verdict under audit**: V1 to V3 **VERIFY PASS WITH FLAGS** 2026-11-05 (independent fresh session). TC1 to
TC6 BLOCKED on staging, so #151 stays OPEN.
**Rigor**: spec-anchored (UC-8, AC-56 to AC-70).
**Evolution/shortcut ratio**: 3 EVOLUTION, 0 SHORTCUT. **Shortcuts 0% (0 of 3).**

Every changed file sits inside the union of the V1 to V3 "Files to modify" lists. No file changed outside
the plans. No behaviour deviated from UC-8: every criterion exits 0, the six adversarial checks hold, and
all four discrimination mutations fail the right criterion. The SPEC layer did not move, so the gate stays
approved and no re-verification is owed. D5 and D6 were accepted by the owner at SHAPE.

---

## Divergences

### D1 — `paymentStripeOptions` lives in its own module and returns `{}`, not `undefined` (PLAN)

- Layer: **PLAN**
- What diverged: shape N4 placed the helper conceptually and described it returning `{ stripeAccount }`
  "or nothing" when the account is null. The build put it in a new module, `src/lib/payment-stripe-options.ts`,
  and returns `{}` for a platform payment.
- Classification: **EVOLUTION**
- Why: many suites replace `@/lib/stripe` with a partial mock, so the helper cannot live there. Returning
  `{}` lets every call spread it (`{ idempotencyKey, ...options }`) with no branch. Behaviour is identical:
  a platform call carries no `stripeAccount`. Recorded in the V2 plan "As built" before IMPLEMENT, so the
  classification is unambiguous (pattern `planned-divergence-in-slice-plan`). Patterns `extract-for-testability`
  and `guard-by-construction` apply — one chokepoint routes every payment call.

### D2 — External `charge.refunded` leaves `stripeRefundId` null (PLAN)

- Layer: **PLAN**
- What diverged: shape A8 said to set `refundedAmountCents` and `refundedAt` on an external refund. The
  build does that and leaves `stripeRefundId` null, because the `charge.refunded` event does not carry the
  refund id.
- Classification: **EVOLUTION**
- Why: BR-8 requires the payment record and the financial outcome to update and the appointment status to
  hold. The build meets BR-8 in full — `refundedAmountCents`, `refundedAt`, and `financialOutcome` on a full
  refund, with the appointment status untouched (D6). The null id is not a dropped guarantee: a later ShowUp
  cancel resolves the full-refund case through the existing already-refunded path, and a remaining-amount
  mismatch surfaces as an error, not a false success. VERIFY adversarial check 5 confirmed both arrival
  orders. Recorded in the V3 plan "As built".

### D3 — Migration renamed to 0051 with a fresh snapshot after `db:generate` replayed a journaled index (PLAN / CODEBASE)

- Layer: **CODEBASE**, surfaced during PLAN execution
- What diverged: the V2 plan named `drizzle/0051_payment_stripe_account_id.sql` and
  `drizzle/meta/0049_snapshot.json`. During IMPLEMENT, `pnpm db:generate` emitted the new column plus a
  replayed `CREATE UNIQUE INDEX connect_prompt_events_shown_unique` that `0048` already created, and named
  the file `0049_`, colliding with `0049_sooner_alerts`. The newest snapshot was `0045`, so hand-journaled
  migrations 0046 to 0050 were invisible to drizzle.
- Classification: **EVOLUTION** (hazard caught, plan intent achieved)
- Why: the implementer read the generated migration, removed the replayed index, renamed the file to 0051,
  and the new `0049_snapshot.json` repairs the snapshot drift. The shipped migration is one additive,
  nullable `ADD COLUMN`; VERIFY check 4 confirmed the journal only appends idx 49 and nothing replays. The
  hazard never shipped. Friction `drizzle-generate-replays-journaled-index.md` records it (root cause
  CODEBASE, not LOOP — no vault copy). This reinforces invariant 8b.

---

## Observations (not divergences, not counted)

- **O1 — stale comment in an out-of-wave file.** `src/components/dashboard/connect-card.tsx:74` still reads
  "with a link to the Stripe Express Dashboard, not an action prompt." The wave never touched this file, so
  this is pre-existing debt the migration makes inaccurate, not a wave divergence. The dashboard is now full,
  not Express. Fix on the next touch of that component, or as a one-line cleanup; left out of the wave to keep
  the VERIFY-certified commit range intact.

---

## Shortcut ratio

0 of 3 divergences is a shortcut — **0%**, well under rule 8's 50% systemic-drift threshold, and the lowest
this project has recorded alongside the clean cron and availability waves. The two prior high-shortcut waves
(UC-6, UC-7 at 40%; error-tracking's single 20% shortcut) shared one cause: a plan asserted a behaviour no
gate could check against the shipped test. This wave avoided that because the two behaviour-bearing
divergences (D1, D2) were written into the plans' "As built" sections before IMPLEMENT, and VERIFY exercised
both through adversarial checks rather than trusting the plan text.

## Patterns and friction

- Reuse recorded: `extract-for-testability` (the `payment-stripe-options` helper and the
  `payment-intent-events` extraction, both shared by two webhook routes), `guard-by-construction` (one helper
  addresses the account on every payment call), `planned-divergence-in-slice-plan` (D1 and D2 recorded as
  "As built" before IMPLEMENT).
- No new pattern. The BR-3 routing is a `guard-by-construction` instance, now pinned as an invariant.
- Friction already logged: `drizzle-generate-replays-journaled-index.md` (CODEBASE). No LOOP-root friction, so
  no vault copy.

## Post-audit addition, 2026-11-06: V4 (BR-10, AC-71)

- **Layer**: SPEC. **Label**: EVOLUTION, with owner re-approval.
- **What**: VERIFY flag F2 read a platform charge on an incomplete shop as a guard. It was a defect:
  `POST /api/bookings/create` omitted `paymentsEnabled`, breaking invariant 16. The defect predates the wave.
- **Why no gate caught it**: UC-8's criteria tested `createAppointment`, and not the public route's wiring.
- **Action**: One-line fix, BR-10 and AC-71, which walks the real route. Re-verify owed.

