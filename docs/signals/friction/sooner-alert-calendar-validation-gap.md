# Calendar Validation Gap in acceptSoonerAlert

**Source:** Wave 3-6 verification (2026-08-08)
**Root cause:** AGENT
**Severity:** Medium — fixed same session

## What happened

The implementing agent built `acceptSoonerAlert()` without `validateBookingConflict()`. The existing `acceptOffer()` function calls calendar validation before creating a booking. The sooner alert path skipped this check entirely. A sooner swap could double-book the Google Calendar.

## Resolution

Added the same calendar conflict check pattern from `acceptOffer()` to `acceptSoonerAlert()`. Non-conflict errors remain non-blocking. `pnpm check` clean.

## Mitigation for future

Spec 07 acceptance criteria did not mention calendar validation. When a new booking path is created, the spec should explicitly list all safety checks from the existing booking path.
