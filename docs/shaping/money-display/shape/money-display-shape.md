# Shaping — every amount in the shop's currency, from one owner (#240)

**Status:** SHAPE complete 2026-12-30. **Shape B selected by the owner.** Gate `shape:pending`.
**Rigor:** spec-anchored. Reason: money shown to Merchants and Customers (UC-8 BR-7); a wrong default can charge
in the wrong currency. **Surface:** fullstack. **Brief:** [feature-brief.md](../feature-brief.md) ·
**Spike:** [spike.md](../spike.md) · **Use case:** UC-8 (edited: BR-16, BR-17, AC-141 to AC-147, TC9)

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Every amount a Merchant or Customer reads shows the currency of the record it comes from | Core goal |
| R1 | A shop with no payment policy has one default currency everywhere, and saving the policy page keeps it | Must-have |
| R2 | One owner formats money; no display carries its own formatter, symbol or currency literal | Must-have |
| R3 | A new display that hard-codes a currency fails a check before merge | Must-have |
| R4 | The amount charged does not change | Must-have (fence) |

## Shapes

| Shape | Mechanism |
|---|---|
| A | Patch the five wrong displays and the two defaults in place |
| **B** | One money module (formatter, symbols, default currency); every display and both defaults use it; a guard test at merge |

## Detail B: parts

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **M1** | `src/lib/money.ts`: `DEFAULT_SHOP_CURRENCY = "GBP"`, `formatMoney(cents, currency)` (one `Intl.NumberFormat` per currency, `en-GB`), `CURRENCY_SYMBOLS` for the policy forms' pickers | |
| **M2** | Defaults: `DEFAULT_PAYMENT_POLICY`, the Payment policy page, the tier form and the three `"USD"` fallbacks all use `DEFAULT_SHOP_CURRENCY` | |
| **M3** | Wrong displays: services list and editor, dashboard summary, refund message, deposit-override label, payment card — each takes the record's currency (payment, else shop policy) and calls `formatMoney` | |
| **M4** | Right displays: the six local formatters move to `formatMoney`, so the guard can be universal | |
| **M5** | Guard `tests/anchored/uc-8-money-display.test.tsx` AC-147: outside `money.ts`, no `style: "currency"`, no `currency: "USD"`/`"GBP"` literal, no `$`/`£` immediately before an interpolated amount | |

## Fit Check

| Req | Requirement | Status | A | B |
|-----|-------------|--------|---|---|
| R0 | Every amount a Merchant or Customer reads shows the currency of the record it comes from | Core goal | ✅ | ✅ |
| R1 | A shop with no payment policy has one default currency everywhere, and saving the policy page keeps it | Must-have | ✅ | ✅ |
| R2 | One owner formats money; no display carries its own formatter, symbol or currency literal | Must-have | ❌ | ✅ |
| R3 | A new display that hard-codes a currency fails a check before merge | Must-have | ❌ | ✅ |
| R4 | The amount charged does not change | Must-have | ✅ | ✅ |

**Notes:** A fails R2 and R3: seventeen files keep their own formatters, and the next display can hard-code a
symbol unseen (the semantic drift the spike found between the two defaults).

## Decisions

| ID | Decision | Answer | By |
|----|----------|--------|----|
| D1 | Shape | B | Owner, 2026-12-30 |
| D2 | Default currency for a shop with no policy | GBP, one constant | Owner, 2026-12-30 |
| D3 | Repair production data | No — no real customers | Owner, 2026-12-30 |
| D4 | Formatting locale inside the module | `en-GB` (`£20.00`, `$20.00`, `€20.00`); dates untouched | Shape, for approval at the gate |
| D5 | Which currency an unpaid amount shows | The shop policy's; a paid amount shows the payment's. A sum of paid amounts is one total per currency (VERIFY F3); a shop may change currency | Shape, approved at the gate; F3 reading confirmed by the owner 2026-12-30 after a mental-models run |

## Heuristic checks

- **H1 / grep every place a number is read:** spike S1 lists all seventeen files.
- **H6:** every hit classified.
- **H7 (state a write leaves):** the policy page writes the currency it pre-selects; R1 fixes that default.
- **H10:** the guard pins every call site, not only the module.
- **"Verify a new gate against the corpus":** the guard runs over all of `src/` at merge and must start green.
- **Grill from the outcome:** AC-141 to AC-145 are "Merchant sees" or "Customer receives".

## Architecture Context Updates Needed (RETRO applies)

- New invariant: money is formatted only by `src/lib/money.ts`; a shop's default currency is `DEFAULT_SHOP_CURRENCY`.
