# Spec: Wire Email to Free Booking Path

## Summary
Add `sendBookingConfirmationEmail()` call to `src/app/api/bookings/create/route.ts` alongside the existing SMS call. Independent fire-and-forget — email and SMS succeed or fail independently.

## Type
Code

## Prerequisites
- `01-confirmation-email-function` — the function must exist before it can be called

## Changes

**File:** `src/app/api/bookings/create/route.ts`

1. Add import: `import { sendBookingConfirmationEmail } from "@/lib/messages"`
2. After the existing `smsPromise` block (line ~193), add an independent `emailPromise`:

```ts
const emailPromise =
  !result.paymentRequired && result.appointment.status === "booked"
    ? sendBookingConfirmationEmail(result.appointment.id).catch((error) => {
        console.error("Failed to send booking confirmation email", {
          appointmentId: result.appointment.id,
          error,
        });
      })
    : undefined;
```

3. Add `emailPromise` to the existing `Promise.all`:

```ts
const [manageToken] = await Promise.all([
  createManageToken(result.appointment.id),
  smsPromise,
  emailPromise,
]);
```

## Files Changed
| File | Change |
|------|--------|
| `src/app/api/bookings/create/route.ts` | Import + email send call in parallel with SMS |

## Acceptance
- Free bookings trigger both SMS and email confirmation
- Email failure does not block booking response
- SMS failure does not prevent email from sending
- Paid bookings (paymentRequired = true) do NOT trigger email here (handled by Stripe webhook — spec 03)
- No change to existing SMS behaviour

## Effort
10 min
