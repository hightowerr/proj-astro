# Wave 5 — Spec 08: Sooner Swap Execution Plan

## Slice: 5a

## Summary

After acceptance, the system cancels the original appointment, refunds the deposit, deletes the calendar event, and records a `sooner_swap_vacated` appointment event.

## Acceptance Criteria

1. Original appointment set to `cancelled` after swap.
2. Original deposit refunded (if any) with `reverse_transfer`.
3. Appointment event `sooner_swap_vacated` recorded (not `cancelled`).
4. Calendar event deleted for original appointment.
5. Refund failure does not block the swap.
6. New appointment payment handled by normal booking flow.
7. No double-booking: original cancelled before general recovery sees the vacated slot.

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/lib/sooner-swap.ts` | New file — `executeSoonerSwap(originalAppointmentId, newAppointmentId)` |

## Dependencies

- Spec 07 (accept — triggers this after new appointment creation)

## Implementation Notes

- Reuse `processRefund()` from `stripe-refund.ts` with `reverse_transfer: true`.
- Reuse `deleteCalendarEvent()` from `google-calendar.ts`.
- Insert appointment event with `type: 'sooner_swap_vacated'` (not `cancelled`).
- Guard: if refund fails, log error and continue. Customer has the new slot.
- Do NOT create a slot opening for the vacated slot here — that is spec 10 (vacancy guard).
