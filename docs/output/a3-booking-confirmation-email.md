# A3 Problem Report — Booking Confirmation Email

## A) Goals

- **G1:** When a customer completes a booking, they receive an email confirmation containing appointment details (date, time, shop name, payment info, manage link).
- **G2:** Email confirmation works for both free and paid (post-payment) bookings.
- **G3:** Virtual bookings include the Meet link in the email.
- **Avoid:** Duplicate emails for the same booking. Sending to customers who haven't provided an email address.

## B) Barriers

| # | Barrier | Type |
|---|---------|------|
| B1 | `sendBookingConfirmationSMS` exists but no email equivalent was ever built | Knowledge gap — appears intentional omission, not oversight (see D7 in `google-meet-consultation-option.md`: "no booking confirmation email exists today") |
| B2 | The booking create route (`/api/bookings/create`) and Stripe webhook (`/api/stripe/webhook`) only call `sendBookingConfirmationSMS` | Process obstacle — no call site for a function that doesn't exist |
| B3 | No email-specific booking confirmation template exists in the template system | Resource constraint — SMS template exists (`booking_confirmation`), email template does not |

## C) Current Situation (facts only)

- `sendBookingConfirmationSMS()` in `src/lib/messages.ts:238-421` handles all booking confirmations — SMS only.
- Free bookings trigger SMS from `src/app/api/bookings/create/route.ts:193-202`.
- Paid bookings trigger SMS from `src/app/api/stripe/webhook/route.ts:321`.
- `sendEmail()` in `src/lib/email.ts` is functional (used by reminders, onboarding drips, Connect notifications).
- `messageLog` schema supports `channel: "email"` and `purpose: "booking_confirmation"` — both enum values exist.
- `messageDedup` table is used by the SMS function to prevent duplicates.
- The codebase explicitly documents this gap: `google-meet-consultation-option.md:125` — *"no booking confirmation email exists today — 'email' coverage is via the reminder email."*
- Customer email is available at booking time (stored on the `customers` table).

## D) Standard / Expectation

**Industry standard:** Booking confirmation is sent via both SMS and email immediately after booking. Email serves as the durable record (searchable, archivable) while SMS is the immediate nudge. Competitors (Calendly, Acuity, Square Appointments) all send email confirmations.

## E) Discrepancy

**Standard:** Customers receive email + SMS confirmation at booking time. **Current:** Customers receive SMS only; the first email they get is the 24h reminder. **Discrepancy:** No email confirmation exists for the booking event itself.

## F) Extent

| Dimension | Value |
|-----------|-------|
| **When** | Since launch — never implemented |
| **How often** | Every booking (100% of bookings lack email confirmation) |
| **Where** | Both free and paid booking paths |
| **What is affected** | All customers who book; virtual booking customers especially (no durable record of Meet link outside Google Calendar invite) |
| **Trend** | Static — gap widens in perceived impact as booking volume grows |

## G) Point of Cause (POC)

Likely intentional scope cut during initial build. The SMS confirmation was built first; email confirmation was deferred. The reminder email system was built later as a separate feature (different purpose, different trigger). Nobody circled back to add a `booking_confirmation` email alongside the SMS one.

The defect point is clear: `src/app/api/bookings/create/route.ts:193` and `src/app/api/stripe/webhook/route.ts:321` — these are the two call sites where a `sendBookingConfirmationEmail()` call is missing.

## H) Draft Problem Statement

Customers who book appointments on ShowUp receive SMS confirmation but no email confirmation. This means they have no searchable, durable record of their booking details until the 24h reminder email arrives — or never, if reminders are disabled. The gap affects 100% of bookings across both free and paid flows.

## I) Clarifying Questions — Resolved

| # | Question | Decision |
|---|----------|----------|
| Q1 | Template system: DB-backed merchant-customisable or hardcoded HTML? | Hardcoded inline HTML |
| Q2 | Failure mode: fire-and-forget or blocking? | Fire-and-forget (matches SMS) |
| Q3 | Paid booking timing: after payment or at creation? | After payment succeeds |
| Q4 | HTML style: styled or bare? | Bare `<p>` tags, matches reminder email |
| Q5 | Manage link: same `bookingUrl` or separate token? | Same `bookingUrl` |
| Q6 | Merchant toggle to disable? | Always-on, no toggle |
| Q7 | Scope: standalone or folded into existing work? | Standalone issue |
| Q8 | Dedup key pattern? | `booking_confirmation:email:{appointmentId}` |
| Q9 | Virtual variant with Meet link? | Yes, mirrored branching from SMS |
| Q10 | Which email extras beyond SMS? | All four: service name, duration, greeting, cancel nudge |
| Q11 | Subject line format? | `Confirmed: {serviceName} on {date} at {time}` |
| Q12 | No event type fallback for service name? | `"your appointment"` |
| Q13 | Duration without event type? | Fall back to `appointment.durationMinutes` |
| Q14 | Call site structure? | Independent fire-and-forget calls (not wrapped) |

---

## J) Staging Test Cases

**Prerequisites:**
- Staging deployed with `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` set in Vercel Preview env vars
- Trial extended: `UPDATE shops SET trial_ends_at = NOW() + interval '14 days', subscription_status = 'trialing' WHERE slug = '<your-shop>';`
- Use your own email as the customer email, or `delivered@resend.dev` to check delivery via Resend dashboard only

**Verification for all tests:**
1. Check your inbox (or spam) for the confirmation email
2. Check **https://resend.com/emails** — email should appear with "Delivered" status
3. Check `message_log` table: `SELECT * FROM message_log WHERE purpose = 'booking_confirmation' AND channel = 'email' ORDER BY created_at DESC LIMIT 5;`
4. Confirm SMS also arrived (both channels should fire independently)

---

### TC1 — Free booking, standard service

| Step | Action |
|------|--------|
| 1 | Go to staging booking page for a shop with a non-virtual service |
| 2 | Book an appointment using your own email, with SMS opt-in |
| 3 | Complete booking (no payment required) |

| Check | Expected |
|-------|----------|
| Email received | Yes |
| Subject | `Confirmed: {serviceName} on {date} at {time}` |
| Body contains | Greeting with customer name, service name, date, time, timezone, duration, manage link, cancel/reschedule nudge |
| Body does NOT contain | Meet link, "Join call" |
| `message_log` row | `channel = 'email'`, `purpose = 'booking_confirmation'`, `status = 'sent'` |
| SMS also received | Yes (independent of email) |
| Dedup key | `booking_confirmation:email:{appointmentId}` in `message_dedup` |

---

### TC2 — Paid booking (Stripe deposit)

| Step | Action |
|------|--------|
| 1 | Book a service that requires a deposit |
| 2 | Complete Stripe checkout with test card `4242 4242 4242 4242` |

| Check | Expected |
|-------|----------|
| Email received | Yes — only after payment succeeds, not at booking creation |
| Body contains | Payment amount line (e.g., "Paid £10.00") |
| `message_log` row | `status = 'sent'`, created after Stripe webhook fires |
| No email before payment | Confirm no email in Resend dashboard between booking creation and payment |

---

### TC3 — Virtual booking (Google Meet)

| Step | Action |
|------|--------|
| 1 | Book a virtual service (one with `isVirtual = true`) |
| 2 | Complete booking |

| Check | Expected |
|-------|----------|
| Email received | Yes |
| Body contains | Meet link, "Join call" link |
| Body does NOT contain | Physical location references |
| Subject | `Confirmed: {serviceName} on {date} at {time}` (service name is the virtual service name) |

---

### TC4 — No event type (legacy/default booking)

| Step | Action |
|------|--------|
| 1 | Book via a path that does not attach an `eventTypeId` (if available), or set `event_type_id = NULL` on an appointment row manually |

| Check | Expected |
|-------|----------|
| Subject | `Confirmed: your appointment on {date} at {time}` |
| Body contains | Duration from `appointment.durationMinutes` (not event type) |
| Body does NOT contain | Empty or "undefined" where service name should be |

---

### TC5 — Dedup: no duplicate on retry/refresh

| Step | Action |
|------|--------|
| 1 | Complete a booking (TC1) |
| 2 | If possible, trigger the email send path again for the same appointment (e.g., re-call the API) |

| Check | Expected |
|-------|----------|
| Second email sent | No — dedup key `booking_confirmation:email:{appointmentId}` blocks it |
| `message_dedup` table | Single row for this appointment's email key |
| First email | Still delivered, unaffected |

---

### TC6 — Email failure does not break booking

| Step | Action |
|------|--------|
| 1 | Temporarily set `RESEND_API_KEY` to an invalid value (e.g., `re_invalid`) in Vercel Preview env vars |
| 2 | Redeploy and book an appointment |

| Check | Expected |
|-------|----------|
| Booking succeeds | Yes — customer sees confirmation page |
| SMS sent | Yes (independent channel) |
| Email sent | No — Resend rejects the call |
| `message_log` row | `channel = 'email'`, `status = 'failed'`, `error_message` populated |
| No error shown to customer | Booking response is unaffected |
| 3 | Restore the correct `RESEND_API_KEY` after testing |

---

### TC7 — SMS fails, email still sends

| Step | Action |
|------|--------|
| 1 | Book with SMS opt-in disabled (or temporarily break Twilio credentials) |
| 2 | Complete a booking |

| Check | Expected |
|-------|----------|
| Email sent | Yes — independent of SMS outcome |
| SMS not sent | Correct — consent missing or Twilio error |
| Both logged | Separate `message_log` rows for each channel |
