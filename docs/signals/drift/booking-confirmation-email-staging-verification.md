# Drift Audit — booking-confirmation-email (05-staging-verification)

**Date**: 2026-09-08
**Feature**: booking-confirmation-email (staging verification, GH #76)
**Waves**: verification only (TC5 #81, TC6 #82)
**Evolution/Shortcut ratio**: 2/0 (100% evolution, 0% shortcut)

---

## Divergences

### D1 — TC5 retry trigger: internal route instead of "re-call the API endpoint"

- Date: 2026-09-08
- Spec: 05-staging-verification / A3 §J TC5
- What diverged: Spec says to "trigger the email send path again (e.g., re-call the API endpoint)". No endpoint re-sends for an existing appointment: re-posting `/api/bookings/create` creates a new appointment (new dedup key) and Stripe replays are blocked by `processed_stripe_events` before the email code runs. Added `POST|GET /api/jobs/resend-booking-confirmation` (`x-internal-secret`) and a Bruno collection (#93).
- Classification: EVOLUTION
- Why: The spec assumed a retry surface that did not exist. The helper calls `sendBookingConfirmationEmail` directly, which is the exact path a webhook replay or job retry would take, and returns the DB state the spec asked to query by SQL. Reusable for TC6/TC7 and future message verification.

### D2 — TC6 failure injection: rejected recipient instead of invalid `RESEND_API_KEY`

- Date: 2026-09-08
- Spec: 05-staging-verification / A3 §J TC6
- What diverged: Spec says to set `RESEND_API_KEY` to an invalid value in Vercel Preview and redeploy. Verification used a recipient Resend rejects (`tc6-reject@example.com`) with no env change.
- Classification: EVOLUTION
- Why: Both make `sendEmail` return `success: false` from the same call, so `sendBookingConfirmationEmail` takes the identical `failed` branch. Avoids two redeploys and breaking email for every preview deployment (which would have contaminated TC7). The `catch` branch (SDK throw) is not exercised by either method.

---

## Findings raised

- **#92** — dedup key is claimed before the send, so a failed send permanently blocks retries (email, SMS, reminders). Surfaced by TC5's first attempt and confirmed by TC6.
