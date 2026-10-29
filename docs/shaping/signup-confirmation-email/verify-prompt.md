# VERIFY prompt — merchant welcome and activation (UC-5, #101)

Run this in a **fresh session**. You did not implement this slice. Verify it independently.
Do not fix anything. Record exit codes as the evidence, then write the verdict.

## Setup

1. The slice is merged to master (PR #135). Work from master (or the merge commit); no branch to check out.
2. `pnpm install` if needed.
3. **AC-33 and AC-34 need no database.** AC-35 to AC-38 are DB-backed: `@/lib/email` is mocked, but they
   drive `processOnboardingDrips` against seeded users and shops and need a working `TEST_POSTGRES_URL`
   (the repo's test guard redirects `POSTGRES_URL` → `TEST_POSTGRES_URL`). Without it the suite **errors**,
   it does not skip — and a skip is never a pass. Confirm the DB-backed cases RAN before reading their codes.

## Spec

Read `docs/use-cases/UC-5-merchant-welcome-and-activation.md`. Behaviour under test: a merchant's first
email after registering welcomes them and states the account is ready (BR-1), sent at sign-up regardless of
the hour (BR-2), with email verification demoted to a secondary link and the dashboard ungated (BR-3). A
merchant with no shop gets an activation nudge on day 1 and day 3 (BR-4), each sent once (BR-6); a merchant
with a shop gets none (BR-5); the day-1 trial drip does not welcome a second time (BR-7).

Read the shaping doc (`signup-confirmation-email-shape.md`) only after forming your own view of the code.

## Acceptance criteria — the exit code is the evidence

Each command must exit 0, and must select **one** test (expect `1 passed | N skipped`; a run reporting the
whole suite means the `-t` filter matched the describe block — report it as a filter defect, not a pass).

| AC | Command |
|----|---------|
| AC-33 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-33"` |
| AC-34 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-34"` |
| AC-35 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-35"` |
| AC-36 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-36"` |
| AC-37 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-37"` |
| AC-38 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-38"` |

## Gates

- `pnpm check` — expect 0 errors. Two pre-existing import-order warnings (`services/actions.ts`,
  `messages.ts`) are not from this slice.
- `pnpm blocklist` — expect pass. Leave `BASE` unset.
- `pnpm test:anchored` — the whole anchored suite, including `criteria-isolation.test.ts`. A drop from the
  current count is a regression.

## Adversarial checks

1. **Is the welcome sent once, and not twice?** BR-1 + BR-7. Confirm the sign-up email is sent at
   registration, and that the day-1 trial drip no longer carries its own welcome. AC-38 asserts the second
   welcome is gone; confirm it fails against the pre-slice code if you can, or at least that the day-1 drip
   path has no welcome send.
2. **Does the shop gate actually gate?** BR-5. AC-36 asserts a merchant with a shop gets no nudge. Confirm
   the drip reads shop existence, not a proxy that could be true for a shopless merchant.
3. **Is each nudge sent once?** BR-6. AC-37. Confirm the send-once mechanism (dedup row / timestamp column)
   is keyed so a second drip run does not resend.
4. **Is verification demoted, not removed?** BR-3. AC-34 asserts verification is a secondary link and the
   dashboard is primary. Confirm dashboard access is not gated on verification.
5. **Does the floor still fail closed?** The drip passes require `JOBS_HISTORY_FLOOR` (UC-4 invariant 35).
   Confirm an absent floor sends no drip rather than processing the backlog.
6. **Hallucinated dependencies.** Confirm the test mocks only `@/lib/email` and uses the real DB layer;
   a mock of the drip logic itself would make the DB-backed criteria vacuous.

## Human checks — production

AC-33 to AC-38 are unit/integration. UC-5's value is a real email at sign-up, so confirm on production.

| # | Check | Expected |
|---|-------|----------|
| TC1 | Register a new merchant on production at any hour. | One welcome email arrives within minutes, dashboard as the primary button, verification a secondary link. |
| TC2 | Click the verify link in that email. | The address verifies. |

If no production sign-up is possible this pass, record TC1 and TC2 as BLOCKED with the reason rather than
inferring them from the unit tests.

## Verdict

Write `docs/shaping/signup-confirmation-email/verify.md`: PASS / PASS WITH FLAGS / FAIL, each AC's exit code,
the three gate results, the six adversarial findings, the production outcomes (or BLOCKED), and any
trajectory flags. Then update the loop contract, the UC-5 status line, and append a work-log entry. Close
#101 only on a PASS. Flag any hallucinated dependency as a FAIL.
