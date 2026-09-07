# Spec: Wire Email to Paid Booking Path (Stripe Webhook)

## Summary
Add `sendBookingConfirmationEmail()` call to `src/app/api/stripe/webhook/route.ts` alongside the existing SMS call. Fires after payment succeeds — same trigger point as SMS.

## Type
Code

## Prerequisites
- `01-confirmation-email-function` — the function must exist before it can be called

## Changes

**File:** `src/app/api/stripe/webhook/route.ts`

1. Add import: `import { sendBookingConfirmationEmail } from "@/lib/messages"`
2. After the existing SMS try/catch block (around line 321), add an independent email send:

```ts
if (appointmentToNotify) {
  try {
    await sendBookingConfirmationSMS(appointmentToNotify);
  } catch (error) {
    console.error("Failed to send booking confirmation SMS", {
      appointmentId: appointmentToNotify,
      error,
    });
  }

  // Email confirmation — independent of SMS
  try {
    await sendBookingConfirmationEmail(appointmentToNotify);
  } catch (error) {
    console.error("Failed to send booking confirmation email", {
      appointmentId: appointmentToNotify,
      error,
    });
  }
}
```

## Files Changed
| File | Change |
|------|--------|
| `src/app/api/stripe/webhook/route.ts` | Import + email send call after SMS |

## Acceptance
- Paid bookings trigger email confirmation after successful payment
- Email fires after the DB transaction has committed (same as SMS)
- Email failure does not affect the `{ received: true }` webhook response
- SMS failure does not prevent email from sending
- No change to existing SMS behaviour

## Effort
10 min
