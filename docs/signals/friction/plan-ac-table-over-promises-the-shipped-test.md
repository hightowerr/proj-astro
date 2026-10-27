# Friction — the plan's AC table promises more than the shipped test delivers

**Date**: 2026-10-26. **Feature**: rate-limit-booking (UC-7, #140). **Phase**: VERIFY → DRIFT AUDIT.
**Root cause layer**: LOOP.

## What happened

Two spec-anchored waves in a row shipped a test that asserted less than the V1 plan's own AC table said it
would, and every gate passed over it:

- **UC-6 (#84)**: the V1 plan argued in writing for an un-reset flag; the coverage gap let the real bug
  through to VERIFY.
- **UC-7 (#140)**: the V1 plan's AC-50 row promised asserting the would-block log line (shipped test asserts
  only the allow); the plan said AC-52/AC-53 would drive both route handlers (shipped AC-52 greps source, so a
  400-instead-of-429 on `bookings/create` survives every criterion).

In both, the plan and the code agreed with each other while both fell short of the plan's stated intent, and
no `pnpm check` / blocklist / test gate can compare a shipped test to a plan's prose.

## Why it matters

The anchored criteria are the spec's teeth after the wave closes. A criterion that asserts less than the
plan promised is a tooth that looks present and is not — and on a money route (UC-7 F2, the Stripe path) the
unprotected behaviour is a refusal that costs real SMS/Stripe spend if it regresses.

## Fix for the loop

Added pattern `diff-shipped-tests-against-plan-ac-table`: at the end of IMPLEMENT and again in DRIFT AUDIT,
read the plan's AC table beside the shipped test row by row, and run a mutation per row — break the behaviour
the row claims to protect and confirm a criterion goes red. A row where all criteria stay green is a PLAN
SHORTCUT. The verifier already does this (it is how F1–F3 were found); the gap is that IMPLEMENT does not, so
the shortcut reaches VERIFY every time. Candidate for the loop document: a one-line IMPLEMENT exit check.

## Related

- Pattern: `diff-shipped-tests-against-plan-ac-table.md`, `criterion-must-walk-the-defect-path.md`.
- UC-6 drift audit: `docs/signals/drift/booking-error-banner-wave-1.md`.
- UC-7 drift audit: `docs/signals/drift/rate-limit-booking-wave-1.md`.
