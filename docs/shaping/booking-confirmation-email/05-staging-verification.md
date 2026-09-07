# Spec: Staging Verification

## Summary
Manual verification of booking confirmation email on staging using the 7 test cases from the A3 report (Section J). This is Phase 3 work — run by a separate agent or person, not the implementer.

## Type
Verification (manual)

## Prerequisites
- `02-wire-free-booking` — free booking path must be wired
- `03-wire-paid-booking` — paid booking path must be wired
- `04-unit-tests` — unit tests must pass before staging verification
- Staging env: `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` set in Vercel Preview
- Trial extended on staging shop

## Test Cases

Refer to `docs/output/a3-booking-confirmation-email.md` Section J for full test case details:

| ID | Scenario | Validates |
|----|----------|-----------|
| TC1 | Free booking, standard service | Core email send, subject, body content, dedup key, SMS independence |
| TC2 | Paid booking (Stripe deposit) | Post-payment trigger, payment amount in body, no premature email |
| TC3 | Virtual booking (Google Meet) | Meet link in body, "Join call" link, no physical references |
| TC4 | No event type (legacy) | `"your appointment"` fallback, `durationMinutes` fallback |
| TC5 | Dedup on retry | No duplicate email on re-trigger |
| TC6 | Email failure isolation | Booking succeeds, SMS sent, email fails gracefully |
| TC7 | SMS failure isolation | Email sends despite SMS failure |

## Verification Method
For each test case:
1. Perform the action on staging
2. Check inbox (or Resend dashboard at https://resend.com/emails)
3. Query `message_log`: `SELECT * FROM message_log WHERE purpose = 'booking_confirmation' AND channel = 'email' ORDER BY created_at DESC LIMIT 5;`
4. Confirm SMS also fired (or failed independently, per test case)

## Files Changed
None — this is a verification-only spec.

## Acceptance
- All 7 test cases pass on staging
- No regressions to existing SMS confirmations
- Resend dashboard shows delivered emails with correct content

## Effort
30 min (manual testing)
