# Spec: Unit Tests for Booking Confirmation Email

## Summary
Add unit tests for `sendBookingConfirmationEmail()` covering all variants and edge cases. Test structure mirrors existing `src/lib/__tests__/email.test.ts` and `src/lib/__tests__/messages.test.ts`.

## Type
Code (tests)

## Prerequisites
- `01-confirmation-email-function` — must exist to be tested

## Test Cases

**File:** `src/lib/__tests__/booking-confirmation-email.test.ts`

### Happy path
1. **Standard booking** — sends email with correct subject, customer greeting, service name, date, time, timezone, duration, manage link, cancel nudge. Logs to `messageLog` with `channel: "email"`, `status: "sent"`.
2. **Virtual booking** — email body includes Meet link and "Join call" link. No physical location references.
3. **Paid booking** — email body includes payment amount line (e.g., "Paid £10.00").
4. **No event type** — subject uses `"your appointment"` fallback. Duration falls back to `appointment.durationMinutes`.

### Dedup
5. **Duplicate call** — second call for same appointmentId returns early. Only one email sent. Only one `messageDedup` row.

### Failure handling
6. **Resend failure** — `sendEmail` returns `{ success: false }`. Function does NOT throw. `messageLog` row has `status: "failed"` with error message.
7. **Missing customer** — function returns early without sending (same as SMS behaviour).
8. **Missing appointment** — function returns early without sending.

### Isolation
9. **Email send does not interfere with SMS dedup** — email uses `booking_confirmation:email:{id}`, SMS uses `booking_confirmation:{id}`. Both can exist for the same appointment.

## Files Changed
| File | Change |
|------|--------|
| `src/lib/__tests__/booking-confirmation-email.test.ts` | New test file |

## Acceptance
- All 9 test cases pass
- Tests mock `sendEmail` (not Resend directly) — consistent with existing test patterns
- Tests use the same DB test utilities as `messages.test.ts`
- No flaky async timing issues

## Effort
30 min
