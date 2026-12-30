# V1 plan — one money owner

**Implements:** UC-8 BR-16, BR-17. **Criteria:** AC-141 to AC-147. **Branch:** `feat/240-money-display`.
**Wave base:** set at TRIGGER.

## Files to create

| File | Purpose |
|---|---|
| `src/lib/money.ts` | `DEFAULT_SHOP_CURRENCY`, `formatMoney(cents, currency)`, `CURRENCY_SYMBOLS` |
| `tests/anchored/uc-8-money-display.test.tsx` | AC-141 to AC-147: render each changed display with a GBP shop or a USD payment; AC-146 reads the page default; AC-147 scans `src/` |

## Files to modify

| File | Change |
|---|---|
| `src/app/app/settings/services/service-list-row.tsx`, `service-editor-form.tsx`, `page.tsx`, `types.ts` | `shopContext.currency` from the policy (default constant); `formatMoney` |
| `src/components/dashboard/summary-cards.tsx`, `src/app/app/dashboard/page.tsx` | pass the shop currency; `formatMoney` |
| `src/app/api/manage/[token]/cancel/route.ts` | refund message via `formatMoney(amount, payment.currency)` |
| `src/components/services/event-type-list.tsx` (+ its caller) | currency prop; `formatMoney` |
| `src/components/appointments/payment-card.tsx` | remove `formatGBP`; `formatMoney(cents, currency)` |
| `src/app/app/settings/payment-policy/page.tsx`, `payment-policy-form.tsx`, `tier-policy-form.tsx` | `DEFAULT_SHOP_CURRENCY`; `CURRENCY_SYMBOLS` |
| `src/lib/queries/appointments.ts` | `DEFAULT_PAYMENT_POLICY.currency = DEFAULT_SHOP_CURRENCY` |
| `settings/billing/page.tsx`, `api/bookings/[bookingId]/route.ts`, `manage/[token]/page.tsx` | fallbacks → `DEFAULT_SHOP_CURRENCY` |
| `booking-form.tsx`, `manage-booking-view.tsx`, `messages.ts`, `payments-table.tsx`, `customers/[id]/page.tsx`, `appointments/page.tsx`, `connect-webhook/route.ts` | local formatters → `formatMoney` |
| `docs/context/anchored-criteria.md` | register AC-141 to AC-147 |

## Discrimination (for VERIFY)

- Restore the `USD` formatter in `service-list-row.tsx` → AC-141 and AC-147 red.
- Restore `"USD"` in `summary-cards.tsx` → AC-142, AC-147.
- Restore "Refunded $" → AC-143, AC-147.
- Restore `DEFAULT_POLICY.currency = "USD"` → AC-146.
- Add a new `new Intl.NumberFormat(..., { style: "currency" })` anywhere in `src/` → AC-147.

## Deviation table (IMPLEMENT fills)

| # | Planned | Built | Why | Pattern reused |
|---|---|---|---|---|
