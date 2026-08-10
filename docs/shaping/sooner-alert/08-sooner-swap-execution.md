# Spec 08: Sooner Swap Execution

**Wave:** 5 | **Depends on:** 07 (accept Sooner Alert)

## What

After the customer accepts a Sooner Alert offer and the new earlier appointment is created, the system automatically cancels the original future appointment and handles the financial operations (refund original deposit, charge new deposit).

## Why

CONTEXT.md: "A Sooner Swap creates two Stripe operations: refund on the original deposit (if any) and a new charge for the earlier slot." The swap must be atomic from the customer's perspective — they should not end up with two bookings or zero bookings.

## Flow

1. New appointment created (spec 07)
2. **Refund original deposit** (if any):
   - Use existing `processRefund()` from `stripe-refund.ts`
   - `reverse_transfer: true` + `refund_application_fee: true` (same as customer-initiated refund)
3. **Cancel original appointment:**
   - Set `status: 'cancelled'`
   - Set `financialOutcome: 'refunded'` (if deposit existed) or leave unchanged
   - Insert appointment event: `type: 'sooner_swap_vacated'` (not `cancelled` — different semantics)
   - Delete calendar event for original appointment
4. **Charge for new slot:**
   - Normal payment flow via `createAppointment()` (handled in spec 07)
   - Top-tier pricing applies (deposit may be waived)
5. **Guard:** if refund fails, log error but proceed — the customer already has the new slot. Manual reconciliation via Stripe Dashboard.

### Failure modes

| Failure | Impact | Handling |
|---------|--------|----------|
| Refund fails | Customer has two charges temporarily | Log error, manual reconciliation. Don't block the swap. |
| Calendar delete fails | Phantom event on old date | Log warning. Best-effort (same as physical booking cancel). |
| New payment fails | Customer has refund but no new booking | Revert: re-activate original appointment, cancel new appointment. (Edge case — top-tier customers often have deposits waived.) |

## Files

| File | Change |
|------|--------|
| `src/lib/sooner-swap.ts` | New file — `executeSoonerSwap(originalAppointmentId, newAppointmentId)` |
| `src/lib/stripe-refund.ts` | No change — reuse `processRefund()` |
| `src/lib/queries/appointments.ts` | No change — reuse existing cancel/update patterns |
| `src/lib/google-calendar.ts` | No change — reuse `deleteCalendarEvent()` |

## Acceptance criteria

- [ ] Original appointment set to `cancelled` after swap
- [ ] Original deposit refunded (if any) with `reverse_transfer`
- [ ] Appointment event `sooner_swap_vacated` recorded (not `cancelled`)
- [ ] Calendar event deleted for original appointment
- [ ] Refund failure does not block the swap
- [ ] New appointment payment handled by normal booking flow
- [ ] No double-booking: original cancelled before general recovery sees the vacated slot
