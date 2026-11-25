# A3 — customers cannot cancel from the confirmation message (#164)

**Date:** 2026-11-21. **Owner:** ShowUp. **Author:** shaping session. **Base:** `master` at `e6f0559`.

## 1. Background

ShowUp sells no-show protection. A merchant takes a deposit, and the cancellation policy promises a refund
when the customer cancels before the cutoff. The customer self-serves that cancel at `/manage/<token>`.

Staging check TC5 (#156) found the promise unreachable. The owner ruled on 2026-11-13 that #164 blocks launch.

## 2. Current condition

- The confirmation email and SMS both link to `/book/<slug>?appointment=<id>`, the public booking page.
- That page shows "Your booking is confirmed" and a Book again control. It offers no cancel.
- The cancel control lives at `/manage/<token>`, linked only from the page the customer saw at booking time.
- A customer who closes that page has no route back. `GET /api/bookings/[bookingId]` issues a token only when
  the appointment has none, and tokens are stored hashed, so the route cannot reissue one.
- Measured effect: the customer cannot claim a refund before the cutoff. The merchant keeps a deposit the
  policy says the customer may reclaim.

## 3. Goal

A customer reaches a cancel control from the confirmation email or SMS, at any time before the appointment,
while tokens stay hashed at rest.

## 4. Analysis

### Five whys

1. Why can the customer not cancel? The confirmation message links to the booking page, not the manage page.
2. Why does it link to the booking page? The message templates read `appointment.bookingUrl`, the only link the
   appointment row carries.
3. Why do the templates not read a manage link? No manage link exists on the row, and no sender receives one.
4. Why does no sender receive one? `createManageToken` returns the raw token to its caller once. The booking
   routes call it beside the senders, and the senders take an appointment id only.
5. Why can a sender not fetch the token later? The table stores the SHA-256 hash alone, by design, so the raw
   value cannot be read back.

### Root cause

Token issuance is **single-use and caller-bound**, while the messages that need a link are **recurring and
caller-independent**. Three of the four paths that carry a manage link run where no raw token has ever
existed: the Stripe webhook that confirms a paid booking, and both reminder crons.

### Contributing cause

Earlier checks cancelled straight from the confirmation page, which held a token in memory. The defect was
invisible to every test that never closed the page.

### Pattern

This is the fossil pattern the vault already records twice. The manage link was built when the confirmation
page was the only surface. The product now sends four message types that promise the same control.

## 5. Countermeasures

Make a manage link derivable from the appointment id, so any sender can produce one at any time and nothing
raw is stored. Shapes A, B and C in [manage-link-shape.md](./manage-link-shape.md) carry the alternatives.
The recommendation is Shape B, which keeps `validateToken`, the table, expiry and revocation unchanged.

## 6. Plan

SHAPE writes UC-9 and one slice plan. IMPLEMENT changes issuance and the four message surfaces. A fresh
session runs VERIFY. The staging cancel path then re-runs as part of flow #42.

## 7. Follow-up

- #157 sends the cancellation and refund messages this link makes reachable.
- JSM audit B6 rate-limits the manage routes.
- Watch for a second surface that promises a control the message cannot reach.
