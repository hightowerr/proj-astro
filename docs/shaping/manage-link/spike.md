# Spike — how a manage token is issued and read (#164)

**Date:** 2026-11-21. **Base:** `master` at `e6f0559`.

## Context

The issue names two candidate fixes. Both depend on which code can hold a raw manage token at the moment a
message is sent. This spike reads the issuing, storing and validating paths.

## Goal

Describe where a raw token exists, where it does not, and what each message sender can reach.

## Questions

| # | Question |
|---|----------|
| S-Q1 | Where does the system create a manage token, and what does it return? |
| S-Q2 | Can the system create a second token for one appointment? |
| S-Q3 | Which code sends the confirmation email and SMS, and does it hold the raw token? |
| S-Q4 | Which other messages carry a manage link? |
| S-Q5 | What does `bookingUrl` contain, and who sets it? |
| S-Q6 | Can a returning customer obtain a token again? |
| S-Q7 | How does validation work, and which surfaces call it? |
| S-Q8 | Can a sender outside a web request build an absolute URL? |

## Findings

| # | Finding |
|---|---------|
| S1 | `createManageToken(appointmentId, expiryDays = 90)` generates 32 random bytes, stores the SHA-256 hash in `booking_manage_tokens`, and returns the raw token once (`src/lib/manage-tokens.ts`). |
| S2 | `booking_manage_tokens.appointment_id` carries a UNIQUE constraint (`src/lib/schema.ts:916`). A second insert for one appointment fails. Rotation needs an update, not an insert. |
| S3 | Both booking-create routes call `createManageToken` inside the same `Promise.all` as the message sends (`bookings/create/route.ts:219`, `appointments/route.ts:123`). The senders take an appointment id only, so no sender receives the raw token. |
| S4 | A paid booking sends its confirmation from `payment-intent-events.ts:299` in the Stripe webhook. That is a separate request, minutes later, and no raw token exists in it. |
| S5 | Reminder SMS and email run from cron, days later (`send-reminders`, `send-email-reminders`). They build a manage link from `bookingUrl` too (`messages.ts:874`, `:912`, `:724`). The confirmation-request SMS does the same (`confirmation.ts:183`). |
| S6 | `bookingUrl` is `<bookingBaseUrl>?appointment=<id>`, written once in `createAppointment` (`queries/appointments.ts:988`). It is the public booking page, which has no cancel control. |
| S7 | `GET /api/bookings/[bookingId]` issues a token only when the appointment has none (`route.ts:78`). Tokens are stored hashed, so the route cannot show an existing token again. A returning customer gets no Manage button. |
| S8 | `validateToken(raw)` hashes the input, looks the hash up, and checks `expiresAt` (`manage-tokens.ts`). Five surfaces call it: the manage page and the `cancel`, `sooner-alert` and `update-preferences` routes. |
| S9 | `src/lib/booking-url.ts` builds absolute URLs from `NEXT_PUBLIC_APP_URL`. A cron sender can therefore build an absolute manage URL without a request. |
| S10 | `/api/manage/[token]/*` carries no rate limit. UC-7 covered the booking-create routes only (`current-issues.md`, JSM audit B6). |

## Consequence for the shapes

A fix that hands the raw token to the sender at booking time covers one path of four. The confirmation for a
paid booking, both reminders and the confirmation request all run where no raw token exists. A durable fix
must let any sender, at any later time, produce a valid link without storing the raw token.

## Acceptance

Complete. All eight questions are answered, and the shapes rest on findings S1 to S10.
