# UC-9 — Customer reaches the cancel control from a message

**Rigor:** spec-anchored. **Issue:** #164. **Shaping:** [manage-link-shape.md](../shaping/manage-link/manage-link-shape.md).
**Status:** Reviewed. Shape B selected by the owner on 2026-11-21, with D2 "until the appointment ends", D3
"confirmation, both reminders and the confirmation request", D4 "#157 follows in its own wave". The gate line
in `docs/loops/feature-loop-contract.md` is authoritative. DRIFT AUDIT on 2026-11-25 reset it to
`shape:pending` for two SPEC EVOLUTION divergences, and the owner re-approved the same day.

## Actors

- **Customer**: the person who booked. No account, no login. Holds only the messages ShowUp sent.
- **System**: ShowUp's message senders, the manage-token module and the manage page.

## Scope

Which address a manage link carries, and how long that link keeps working. The cancellation and refund
behaviour behind the cancel control does not change. The messages sent after a cancellation are #157.

## Preconditions

- The Customer has an appointment, and the System accepted the booking.
- `MANAGE_TOKEN_SECRET` is set, which `checkEnv` enforces in production.

## Main Success Flow

1. Customer books an appointment, and the System accepts it.
2. System sends a confirmation message that carries a manage link for that appointment.
3. Customer opens the manage link, in any browser, at any time before the appointment ends.
4. System validates the token and shows the appointment with its cancel control.
5. Customer cancels, and the System applies the existing cancellation policy.

## Alternate Flows

- **2a. The booking requires a deposit, so the Stripe webhook sends the confirmation.** System derives the
  same manage link in the webhook. Resume at step 3.
- **2b. A reminder or a confirmation request sends later, from cron.** System derives the same manage link.
  Resume at step 3.
- **2c. The appointment holds a token row from before this change.** System replaces that row's hash with the
  derived hash as it issues. Resume at step 3.
- **2d. The System cannot issue the token, because the database write fails.** System sends no message and
  claims no dedup key, so the next run retries. The use case ends.
- **3a. The appointment has ended, so the token has expired.** System shows the expired state and offers no
  cancel control. The use case ends.
- **3b. The token matches no appointment.** System shows the not-found state. The use case ends.

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | A manage link in a customer message addresses the manage page for that appointment. |
| BR-2 | The System derives a manage token from the appointment identifier and a server secret. |
| BR-3 | The System stores only the hash of a manage token. |
| BR-4 | A manage token expires when its appointment ends. |
| BR-5 | A manage token grants access to one appointment only. |
| BR-6 | Issuing a manage token twice for one appointment produces the same link. |
| BR-7 | A manage link already delivered keeps working until its appointment ends. |
| BR-8 | The System refuses an expired token and an unknown token. |
| BR-9 | The System never sends a manage link it cannot validate. |

## Success Postconditions

- Every message that offers "Manage" addresses the manage page.
- One appointment has one manage link, which every sender reproduces.
- The database holds no raw manage token.

## Failure Postconditions

- A failed token write sends no message, and the appointment keeps its previous token row.
- An expired or unknown token reaches no appointment, and the System cancels nothing.
- A token derived for one appointment never opens another.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.
Criteria marked DB run against the test database, as UC-4, UC-5 and UC-8 do.

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-73 | System builds a manage link that addresses the manage page for the appointment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-73"` |
| AC-74 | System derives the same token for one appointment on repeated calls. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-74"` |
| AC-75 | System stores only the token hash when it issues a manage token. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-75"` |
| AC-76 | System sets the token expiry to the end of its appointment. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-76"` |
| AC-77 | System accepts a derived token and returns its own appointment. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-77"` |
| AC-78 | System refuses a derived token once its appointment has ended. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-78"` |
| AC-79 | System refuses a token derived for a different appointment. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-79"` |
| AC-80 | System replaces a legacy random token row as it issues. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-80"` |
| AC-81 | System sends a confirmation SMS whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-81"` |
| AC-82 | System sends a confirmation email whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-82"` |
| AC-83 | System sends a reminder SMS whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-83"` |
| AC-84 | System sends a reminder email whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-84"` |
| AC-85 | System sends a confirmation request whose manage link addresses the manage page. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-85"` |
| AC-86 | System returns a manage token from the booking resume route on every call. (DB) | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-86"` |
| AC-87 | System sends no confirmation when it cannot issue a manage token. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-87"` |
| AC-88 | System stores no raw manage token in the message log. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-88"` |
| AC-89 | System records a policy version for a booking that requires no payment. | V1 | `pnpm vitest run tests/anchored/uc-9-manage-link.test.ts -t "AC-89"` |

No criterion covers step 5: the cancel route's refund behaviour is unchanged and out of scope.
No criterion covers flows 3a and 3b: `validateToken` already enforces them, and AC-78 and AC-79 pin both
answers at the module boundary. The manage page's rendered states are human checks TC1 and TC2.

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | On staging, book with a deposit, open the manage link from the real confirmation email, cancel, and confirm the refund. |
| TC2 | Open the same link on a phone, in a browser with no session, and reach the cancel control. |
| TC3 | Trigger the reminder job by hand and confirm the reminder SMS link reaches the manage page. |
