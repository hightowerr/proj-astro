# Spec 03: Transactional Booking Flow for Virtual Services

**Wave:** 1 | **Depends on:** 01 (schema), 02 (calendar Meet link)

## What

Make the calendar event creation a required step in the booking transaction for virtual services. Store the Meet link on the appointment row.

## Why

A virtual booking without a Meet link is broken (Q1 — "the Meet link IS the appointment"). Calendar call must be promoted from fire-and-forget to transactional for `isVirtual` services. Physical bookings keep current best-effort sync.

## Files

| File | Change |
|------|--------|
| `src/lib/queries/appointments.ts` (L996-1050) | When `isVirtual` on the event type: (1) pass `isVirtual: true` and `customerEmail` to `createCalendarEvent()`, (2) if call fails, **throw** instead of warn-and-continue — this rolls back the booking transaction, (3) on success, write returned `meetLink` to the appointment row. Physical path unchanged. |
| `src/lib/queries/appointments.ts` | Query the event type's `isVirtual` flag within `createAppointment()` (already has `eventTypeId`). |

## Acceptance criteria

- [ ] Virtual booking stores `meetLink` on the appointment row
- [ ] Virtual booking fails (returns error to customer) if `createCalendarEvent()` fails
- [ ] Physical booking is unaffected — calendar errors still non-blocking
- [ ] Error message to customer is clear: "Unable to create video call — please try again"
