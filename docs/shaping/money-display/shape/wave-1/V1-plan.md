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
| 1 | D4: `en-GB` gives `$20.00` | `en-GB` writes `US$20.00`; the module adds `currencyDisplay: "narrowSymbol"`, which gives `$20.00`, `£20.00`, `€20.00` as the gate stated | AC-143 and AC-145 caught the stated example being wrong; the fix delivers what the owner approved | — |
| 2 | Files from the spike | AC-147 found two more: the dispute email's own formatter (listed in the plan, missed at first) and `conflict-row.tsx`, whose toast read "Refunded $X" (not in the spike); the conflicts action now returns the payment's currency | The guard ran over all of `src/` | guard-by-construction |
| 3 | Refund message edited in the route | `src/lib/refund-message.ts`; the route calls it three times | A Next.js route file may export only its handlers, and AC-143 needs to call the message | extract-for-testability |
| 4 | Services row formats inline | `serviceDepositLabel` exported from the row; the row calls it | AC-141 tests the label and pins the call (H10) | extract-for-testability |
| 5 | — | `formatMoney(..., { wholeUnits: true })` for the dashboard, billing page and payments table | Those three showed whole units before | — |
| 6 | — | The empty "deposits at risk" fallback also used `USD`; it now takes the shop currency | Found while converting `summary-cards.tsx` | — |
| 7 | — | `EventTypeList` has no callers; converted anyway with a `currency` prop | The guard covers all of `src/`; the dead component is logged | — |
| 8 | — | `src/lib/queries/__tests__/dashboard.test.ts` mock gains `query.shopPolicies` | `getMonthlyFinancialStats` now reads the policy currency | — |

## FIX wave deviations (after VERIFY FAIL at `4e73bde`)

| # | Flag | Built | Why |
|---|---|---|---|
| 9 | F1 | `conflicts-ledger.tsx` toast uses `formatMoney` with the payment's currency; `conflict-row.tsx` deleted | The live component wrote `\u00A3`; the fixed one had no importer |
| 10 | F2 | Six AC-147 rules, each with a sample it must catch; `formatMoney` returns a bare amount for a code that is not three letters | A half-typed code on the policy page would make `Intl` throw once the form moved onto the module |
| 11 | F2 | `PRO_PRICE_DISPLAYS` exempts `pricing-card.tsx` and `pricing-section.tsx` by name | ShowUp's own Pro price (#167), not a shop's money; logged in current-issues |
| 12 | F3 | Monthly totals `GROUP BY financialOutcome, payments.currency`; the card shows "€20 · £10", shop currency first; "deposits at risk" keeps "Multiple currencies" | Owner kept D5 after a mental-models run (2026-12-30) |
| 13 | F4 | AC-144 retired; `EventTypeList` deleted | It tested a component with no callers |
| 14 | F5 | `booking-form`, `appointments.ts`, the Connect account default use `DEFAULT_SHOP_CURRENCY` | BR-17 |
