# Spec: Booking Confirmation Email Function

## Summary
Add `sendBookingConfirmationEmail()` to `src/lib/messages.ts` — mirrors `sendBookingConfirmationSMS()` but sends via Resend. Includes hardcoded inline HTML templates for standard and virtual booking variants. Fire-and-forget with message logging.

## Type
Code

## Prerequisites
None — `sendEmail()` and all schema enum values (`channel: "email"`, `purpose: "booking_confirmation"`) already exist.

## Decisions (from A3)
- Hardcoded inline HTML, not DB-backed templates
- Bare `<p>` tags matching reminder email style
- Subject: `Confirmed: {serviceName} on {date} at {time}`
- Service name fallback: `"your appointment"` when no event type
- Duration fallback: `appointment.durationMinutes` when no event type
- Dedup key: `booking_confirmation:email:{appointmentId}`
- Content: greeting (customer name), service name, date, time, timezone, duration, payment line, manage link, cancel/reschedule nudge
- Virtual variant: includes Meet link and "Join call" link, drops location references

## Changes

**File:** `src/lib/messages.ts`

1. Add `sendBookingConfirmationEmail(appointmentId: string)` function after `sendBookingConfirmationSMS`
2. Fetch same data as SMS function: appointment, customer, payment, shop, settings (timezone), eventType (name, isVirtual, durationMinutes)
3. Also fetch `appointment.durationMinutes` for the no-event-type fallback
4. Insert dedup key `booking_confirmation:email:{appointmentId}` — return early if already exists
5. Build subject line: `Confirmed: ${serviceName} on ${date} at ${time}`
6. Build HTML body (standard variant):
   - `Hi {customerName},`
   - `Your {serviceName} is confirmed.`
   - `Date: {date}`
   - `Time: {time} ({timezone})`
   - `Duration: {duration} minutes`
   - `{paidLine}` (if payment exists)
   - `Manage your booking` link → `bookingUrl`
   - `Need to change or cancel? Use the link above.`
7. Build HTML body (virtual variant):
   - Same as standard but replaces manage link section with Meet link and "Join call" link
   - No physical location references
8. Call `sendEmail({ to: customer.email, subject, html })`
9. Log to `messageLog` with `channel: "email"`, `purpose: "booking_confirmation"`, status `sent` or `failed`

## Files Changed
| File | Change |
|------|--------|
| `src/lib/messages.ts` | Add `sendBookingConfirmationEmail` function, widen eventType columns query to include `durationMinutes` |

## Acceptance
- Function sends email via Resend with correct subject and body
- Standard and virtual variants produce different HTML
- Dedup prevents duplicate sends for same appointment
- Failures are logged to `messageLog` with `status: "failed"` and error details
- Function does not throw (fire-and-forget — errors are caught and logged)
- No SMS behaviour is changed

## Effort
30 min
