## Spike: where money is shown, and in which currency (#240)

### Questions

| # | Question |
|---|----------|
| **S1** | Which files format an amount, and where does each take its currency? |
| **S2** | Which defaults set a shop's currency? |
| **S3** | Why did the services list show 20.00 when the booking charged 10.00? |

### Findings

**S1 — every hit, classified (H6).** Seventeen non-test files format money.

| File | Currency source | Verdict |
|---|---|---|
| `settings/services/service-list-row.tsx:32-34` | hard-coded `USD` formatter | wrong — #240 symptom |
| `components/dashboard/summary-cards.tsx:14,75,81` | hard-coded `"USD"` | wrong — #240 symptom |
| `api/manage/[token]/cancel/route.ts:280,299,416` | literal `$` in "Refunded $X to your card" | wrong — customer-facing |
| `components/services/event-type-list.tsx:26` | literal `$` in "Deposit override" | wrong (component has no callers) |
| `components/conflicts/conflict-row.tsx:92` | literal `$` in the merchant toast "Refunded $X" | wrong — **missed by this spike, found by AC-147 at IMPLEMENT** |
| `components/appointments/payment-card.tsx:37-39` | `formatGBP`, literal `£` | wrong for a non-GBP shop |
| `components/payments/payment-policy-form.tsx`, `tier-policy-form.tsx` | own symbol maps; tier form defaults to `USD` | duplicated; wrong default |
| `settings/billing/page.tsx:109`, `api/bookings/[bookingId]/route.ts:143`, `manage/[token]/page.tsx:147,155` | record currency, falling back to `"USD"` | wrong fallback |
| `booking-form.tsx`, `manage-booking-view.tsx`, `messages.ts`, `payments-table.tsx`, `customers/[id]/page.tsx`, `appointments/page.tsx`, `connect-webhook/route.ts` | the record's currency, each with its own `Intl.NumberFormat` | right value, six copies of the formatter |

**S2 — two defaults (configuration drift, semantic form).** `DEFAULT_PAYMENT_POLICY.currency = "GBP"`
(`queries/appointments.ts:57`) is used when the first booking creates the policy. `DEFAULT_POLICY.currency =
"USD"` (`settings/payment-policy/page.tsx:17`) is pre-selected when no policy exists. `createShop` creates no
policy, so a Merchant who opens Payment policy before the first booking and saves writes `USD`.

**S3 — the amount.** The services list and the booking both read `shop_policies.deposit_amount_cents`; a
service's own deposit overrides it in both (`service-list-row.tsx:77-81`, `appointments.ts:870-873`). The
default policy deposit is 2000 (£20). "Policy default ($20.00)" was that £20 in the wrong symbol; the £10
charge matches the Trim service's own deposit set during #230 TC3. No amount defect; TC9 confirms it on
staging. The staging data was wiped before the spike could read it (#249).

### Acceptance

Complete. We can name every display, its currency source, both defaults, and why the amounts differed.
