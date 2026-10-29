# UC-5 — Merchant Welcome and Activation

**Rigor:** spec-anchored. **Issue:** #101. **Shaping:** [signup-confirmation-email-shape.md](../shaping/signup-confirmation-email/signup-confirmation-email-shape.md).
**Status:** shape approved 2026-10-22 (owner, shape C). V1 implemented and merged 2026-10-22 (PR #135). **VERIFIED PASS WITH FLAGS 2026-10-25** (fresh session) — report at [verify.md](../shaping/signup-confirmation-email/verify.md): AC-33 to AC-38 exit 0, three gates green, six adversarial checks pass, welcome move discriminated against pre-slice source. Production TC1/TC2 BLOCKED. #101 stays open until the owner confirms TC1/TC2 on production.

## Actors

- **Merchant**: a service business owner registering for ShowUp.
- **System**: ShowUp's auth emails and onboarding drips.

## Scope

The first email a merchant receives after registering, and the follow-up for a merchant who
registers without creating a shop. The 14-day trial sequence for merchants who do create a shop is
unchanged apart from removing its duplicate welcome.

## Preconditions

- The merchant submits the register form with a valid email.
- `JOBS_HISTORY_FLOOR` is configured, for the drip passes.

## Main Success Flow

1. Merchant registers.
2. System sends one email that welcomes them and states the account is ready.
3. Merchant opens the dashboard from that email and sets up a shop.
4. System sends the shop-keyed trial sequence from day 1, with no second welcome.

## Alternate Flows

- **3a. The merchant creates no shop.** System sends an activation nudge on day 1 and again on day 3 after sign-up, then stops once a shop exists.
- **2a. The environment holds no history floor.** System sends no drip of either kind.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | The merchant's first email after registering welcomes them and states the account is ready. |
| BR-2 | The System sends that email at sign-up, independent of the time of day. |
| BR-3 | Email verification is a secondary action in that email; dashboard access stays ungated. |
| BR-4 | A merchant with no shop receives an activation nudge on day 1 and on day 3 after sign-up. |
| BR-5 | The activation track sends nothing to a merchant who has a shop. |
| BR-6 | The System sends each activation nudge once. |
| BR-7 | The day-1 trial drip does not welcome the merchant a second time. |
| BR-8 | The register form states that an email is coming. |

## Success Postconditions

- Every merchant who registers has received exactly one welcome.
- A merchant who abandons before creating a shop has received at least one nudge.

## Failure Postconditions

- No merchant receives two welcomes.
- No merchant with a shop receives an activation nudge.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-33 | System sends a sign-up email whose subject and body state the account is ready. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-33"` |
| AC-34 | System renders email verification as a secondary link, with the dashboard as the primary action. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-34"` |
| AC-35 | System emails an activation nudge to a merchant who has no shop. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-35"` |
| AC-36 | System emails no activation nudge to a merchant who has a shop. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-36"` |
| AC-37 | System emails each activation nudge once. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-37"` |
| AC-38 | System sends no second welcome in the day-1 trial drip. | V1 | `pnpm vitest run tests/anchored/uc-5-welcome-activation.test.ts -t "AC-38"` |

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | Registering on production delivers one welcome email within minutes, at any hour, with the dashboard as the primary button. |
| TC2 | The verify link in that email still verifies the address. |
