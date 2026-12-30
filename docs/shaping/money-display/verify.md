# VERIFY — money-display (#240), UC-8 V1

**Verdict: FAIL.** Branch `feat/240-money-display`, commit under test `4e73bde`, wave base `01717f2`.
Run 2026-12-30 in a fresh session with no implementing context (rule 1).

AC-141 to AC-147 each select one test and pass. All four gates give the expected result. All seven
prescribed mutations discriminate. The adversarial checks found one live defect that the issue's acceptance
covers: the Conflicts page still tells the Merchant "Refunded £…" whatever the payment's currency, because
the wave fixed a component that has no callers (F1). The guard has three blind spots, and a mutation
through each stays green (F2). The dashboard does not follow decision D5 (F3). F1 and F2 need a FIX wave.
F3 needs an owner decision. TC9 is BLOCKED.

## Method

Every check ran from a `git archive` export of `4e73bde` at
`/tmp/claude-1000/s/055484298277/scratchpad/exp240`, never in the worktree (skill
`verify-from-archive-export`). The export has its own `.git` with an alternates pointer to
`/home/yunix/learning-agentic/ideas/proj-astro/.git/objects`, an `origin` remote pointing at that
repository as a local path (the blocklist script fetches `origin`), and symlinks to the worktree's
`node_modules`, `.env`, `.env.local` and `.env.test.local`. The mutations ran in the same export after the
full suite finished, and each one was restored with `git checkout -- src`. `git status` read empty in the
export after the run. No source file in the repository was touched.

`TEST_POSTGRES_URL` points at `ep-winter-bonus` (staging's database, #239). This wave adds no database
test, and the suites that wrote rows are the existing scoped ones (#249). Production was not contacted.

## Criteria

| AC | Criterion | Result |
|----|-----------|:------:|
| AC-141 | Merchant sees the services list's deposits in the shop's currency | 1 passed |
| AC-142 | Merchant sees the dashboard's retained and refunded money in the shop's currency | 1 passed |
| AC-143 | Customer receives the refund message in the payment's currency | 1 passed |
| AC-144 | Merchant sees a service's deposit override in the shop's currency | 1 passed (see F4) |
| AC-145 | Merchant sees a payment card's amount in the payment's currency | 1 passed |
| AC-146 | System pre-selects GBP on the Payment policy page for a shop with no policy | 1 passed |
| AC-147 | System formats every amount through the money module | 1 passed (see F1, F2) |

## Gates

| Gate | Expected | Result |
|------|----------|--------|
| `pnpm check` | 0 errors, the one `import/order` warning from `master` | 0 errors, that one warning |
| `pnpm test:anchored` | every file passes | 22 files, 185/185 |
| `pnpm vitest run` | 920/922 | 920/922; the failures are `appointments/route` and `email-template-rendering`, as on `master` |
| `BASE=01717f2 pnpm blocklist` | pass | pass (1 commit) |

## Discrimination

The script is at `/tmp/claude-1000/s/055484298277/scratchpad/discriminate.sh`. Each mutation is checked as
applied before the test runs.

| # | Mutation | Red |
|---|----------|-----|
| 1 | `USD` `Intl.NumberFormat` in `service-list-row.tsx` | AC-141, AC-147 |
| 2 | `"USD"` in `summary-cards.tsx` | AC-142, AC-147 |
| 3 | "Refunded $" in `refund-message.ts` | AC-143, AC-147 |
| 4 | `DEFAULT_POLICY.currency = "USD"` | AC-146, AC-147 |
| 5 | drop `currencyDisplay: "narrowSymbol"` | AC-143, AC-145 |
| 6 | an EUR formatter in `src/lib/utils.ts` | AC-147 |
| 7 | `$${` in the conflict toast (`conflict-row.tsx`) | AC-147 |
| N1 | `\u0024${` (an escaped `$`) in `conflicts-ledger.tsx` | **none** |
| N2 | `"£" + (amountCents / 100).toFixed(2)` in `appointments/page.tsx` | **none** |
| N3 | `currency \|\| "USD"` in `customers/[id]/page.tsx` | **none** |

N1 to N3 were added by this session from the sweep in adversarial check 1.

## Adversarial checks

1. **Every money display: FAIL.** Every `formatMoney` call passes its record's currency. Three displays
   bypass the module: `conflicts-ledger.tsx:165` (F1), `tier-policy-form.tsx:70-74` `formatMajor`, and
   `payment-policy-form.tsx:394-397` `previewAmount`. The last two build `${symbol}${(cents / 100).toFixed(2)}`
   with the right currency, so a Merchant sees nothing wrong today. They are second formatters, which is
   what AC-147's description says cannot exist (F2). `service-editor-form.tsx:523` shows the default deposit
   as a bare number placeholder with no currency, which is not wrong. `stripe-prices.ts` and
   `pro-price-format.ts` price ShowUp's own subscription and are outside UC-8.
2. **The amount charged did not change (R4): PASS.** `git diff 01717f2 4e73bde` on `appointments.ts` and
   `tier-pricing.ts` changes only the `DEFAULT_PAYMENT_POLICY.currency` constant and adds its import.
3. **The guard against the corpus: FAIL.** AC-147 is green on all of `src/` with no allow-list beyond
   `money.ts`, with no false positives. It has three blind spots (N1 to N3), and one of them hides a live
   defect (F1).
4. **The policy page round trip: PASS (by code trace).** For a shop with no policy the page passes
   `DEFAULT_POLICY.currency` (= `DEFAULT_SHOP_CURRENCY`) as `initial.currency`. The form holds it in state and
   submits `currency.toUpperCase()`. Saving without touching the field writes `GBP`. Not run against a
   database.
5. **Mixed currency: FAIL on the dashboard.** The payment card, the refund message, the payments table and
   the customer and appointments pages each format a paid amount in the payment's currency. The dashboard does
   not (F3).

## Flags

| # | Severity | Finding | Fix |
|---|----------|---------|-----|
| F1 | important | `src/components/conflicts/conflicts-ledger.tsx:165` reads `Refunded \u00A3${result.amount.toFixed(2)}`. `ConflictsLedger` is what `conflicts/page.tsx` renders. `conflict-row.tsx`, which deviation 2 fixed, has no importer. A refund of a USD payment from the Conflicts page reads "Refunded £20.00". The action already returns `currency`. This is the issue's own "grep every place a customer reads a number" failure. | `formatMoney(Math.round(result.amount * 100), result.currency)` in the ledger; log `conflict-row.tsx` as dead next to `EventTypeList` |
| F2 | important | AC-147 misses an escaped symbol (`\u00A3${`, `\u0024${`), a symbol joined with `+`, a fallback written `\|\| "USD"`, and a local `${symbol}${…toFixed(2)}` formatter. Two of these formatters are live (`tier-policy-form.tsx`, `payment-policy-form.tsx`). | Add rules for `\\u00A3`/`\\u20AC`/`\\u0024` before `${`, a symbol literal next to `+`, `\|\|` before a currency literal, and `toFixed(2)` within a template that also uses a symbol; move the two policy forms onto `formatMoney`; extend the discrimination with N1 to N3 |
| F3 | owner decision | `getMonthlyFinancialStats` adds up `payments.amountCents` across every currency and labels the total with the policy's currency. A shop whose policy is EUR with an older GBP payment shows that payment's pence as euros, and adds them to EUR cents. D5 says a paid amount shows the payment's currency. (Corrected: "deposits at risk" already groups by each deposit's currency, `dashboard.ts:281-296`, and shows "Multiple currencies" for more than one; only its empty fallback uses the shop currency.) | Either group the sums by `payments.currency` and show one figure per currency, or record that a shop has one currency for its lifetime and amend D5. No real customers, so this is not urgent. Mental-models analysis 2026-12-30 (`WorkSpace/26-12-30_10-35-00_proj_astro_240_f3_dashboard_currency_vs_d5/analysis_report.md`): amending D5 alone is not enforced, because the policy page accepts any currency at any time, so the real alternative is a lock; it recommends keeping D5 and grouping by currency through the existing renderer. |
| F4 | nit | AC-144 renders `EventTypeList`, which has no callers (deviation 7). "Merchant sees" cannot be true of it, so AC-144 proves nothing a Merchant reads. The live override is AC-141's row. | Retire AC-144 or point it at a live display; delete the dead component |
| F5 | nit | Three currency literals bypass `DEFAULT_SHOP_CURRENCY` (BR-17): `booking-form.tsx:494` `useState("GBP")`, `appointments.ts:851` `let currency = "GBP"` (the currency of a booking with no payment), and `stripe-connect/create-account/route.ts:46` `default_currency: "gbp"`. Each agrees with the constant today. | Use the constant (`.toLowerCase()` for Stripe); the F2 rules would catch the first two |

## Human check

TC9 (UC-8): **BLOCKED.** It needs a staging deploy, and staging has been empty since the #249 incident, so
TC9 starts by registering a merchant.

---

# RE-VERIFY — money-display (#240), UC-8 V1 FIX

**Verdict: PASS WITH FLAGS.** Commit under test `87ce9c2` (FIX commits `1accb85`, `87ce9c2`), VERIFY base
`4e73bde`, wave base `01717f2`. Run 2026-12-30 in a fresh session with no fixing context (rule 1).

F1 to F5 are closed. Each criterion selects one test and passes. Each gate gives the expected result. Each
prescribed mutation turns its criterion red. Five new probes stay green, but no live code has their shape
(R1). The flags R1 to R4 are nits. TC9 stays BLOCKED.

## Method

Every check ran from a `git archive` export of `87ce9c2` at
`/tmp/claude-1000/s/678984040046/scratchpad/exp240` (skill `verify-from-archive-export`). The export has
its own `.git` with an alternates pointer to `/home/yunix/learning-agentic/ideas/proj-astro/.git/objects`,
an `origin` remote at that repository, and symlinks to the worktree's `node_modules`, `.env`, `.env.local`
and `.env.test.local`. `53ef748` changes no file under `src/` or `tests/`. The mutations ran after the full
suite, from `/tmp/claude-1000/s/678984040046/scratchpad/discriminate.sh`. Each mutation asserts one match
before it applies, and `git checkout -- src` restores it. `git status` read empty in the export after the
run. No source file in the repository changed. Production was not contacted.

## Criteria

| AC | Result |
|----|:------:|
| AC-141 | 1 passed |
| AC-142 | 1 passed |
| AC-143 | 1 passed |
| AC-144 | retired: `-t AC-144` selects 0 tests (6 skipped) |
| AC-145 | 1 passed |
| AC-146 | 1 passed |
| AC-147 | 1 passed |

## Gates

| Gate | Expected | Result |
|------|----------|--------|
| `pnpm check` | 0 errors, the one `import/order` warning | 0 errors, `settings/services/actions.ts:9` `import/order` |
| `pnpm test:anchored` | 184/184 | 22 files, 184/184 |
| `pnpm vitest run` | 919/921 | 919/921; the failures are `appointments/route` and `email-template-rendering` |
| `BASE=01717f2 pnpm blocklist` | pass | pass (5 commits) |

## Per flag

| Flag | Check | Result |
|------|-------|--------|
| F1 | M1: ledger toast back to `\u00A3${result.amount.toFixed(2)}` | **AC-147 red. Closed.** |
| F2 | Each rule's self-sample assert runs inside AC-147, which passes | pass |
| F2 | M2a `\u0024${…}` in `appointments/page.tsx` | AC-147 red |
| F2 | M2b `"£" + (amountCents / 100).toFixed(2)` in `appointments/page.tsx` | AC-147 red |
| F2 | M2c `currency \|\| "USD"` in `customers/[id]/page.tsx` | AC-147 red |
| F2 | M2d `${currencySymbol(code)}${(cents / 100).toFixed(2)}` in `tier-policy-form.tsx` | AC-147 red. **Closed.** |
| F2 | `PRO_PRICE_DISPLAYS` size | Right size. Both files take only `ProPrices` from Stripe (#167); their importers are the subscribe page and the landing page; no shop data enters either. The exemption is per file, see R2. |
| F2 robustness | `formatMoney(2000, c)` for `EU`, `E`, `EU1`, `EURO` | each gives `20.00`, no throw. `eur` gives `€20.00`; `XYZ` gives `XYZ 20.00`; `""` gives `£20.00` (R3). **Closed.** |
| F3 | M3: `.groupBy(appointments.financialOutcome)` | AC-142 red. `dashboard.test.ts` stays green (R4). |
| F3 | GBP 1000 + EUR 2000 settled, policy EUR | AC-142 renders "€20 · £10" and not "€30"; the empty refunded total reads "€0". **Closed.** |
| F4 | AC-144 retired, `EventTypeList` deleted | Closed. Its deletion leaves `event-type-form.tsx` with no importer (R2). |
| F5 | `grep -rnE "[\"'](USD\|GBP\|EUR\|usd\|gbp\|eur)[\"']" src` outside `money.ts` and tests | **0 hits.** `booking-form.tsx:494`, `appointments.ts:851` and the Connect route (`api/settings/stripe-connect/create-account/route.ts:47`, `.toLowerCase()`) read `DEFAULT_SHOP_CURRENCY`. **Closed.** |

## Adversarial probes

These probes go past the prompt. Each mutates a live display.

| # | Mutation | Red |
|---|----------|-----|
| P1 | JSX text `<>£{(amountCents / 100).toFixed(2)}</>` in `appointments/page.tsx` | **none** |
| P2 | `` `${currencySymbol(code)} ${…}` `` (a space) in `tier-policy-form.tsx` | **none** |
| P3 | the symbol in a variable not named `sym`, `` `${pre}${…}` `` | **none** |
| P4 | `formatMoney(amountCents, "USD")` (a literal as an argument) | **none** |
| P5 | `` `${(amountCents / 100).toFixed(2)} ${currency}` `` (no module) | **none** |

A sweep of `src/` finds no live code in these shapes. Every `toFixed(2)` outside `money.ts` fills an editable
amount field or the bare default placeholder (`service-editor-form.tsx:523`), or is in `pro-price-format.ts`.
No JSX text puts `£` or `€` before `{`. No `Intl.NumberFormat` or `toLocaleString(` is outside `money.ts`.

## Flags

| # | Severity | Finding | Fix |
|---|----------|---------|-----|
| R1 | nit | AC-147 misses P1 to P5. No live code has these shapes today. P1 (JSX text before a brace) is the usual TSX idiom, so it is the likeliest future bypass. | Add a rule for `[£€]\{` in JSX text and a call-argument currency literal; or accept the guard as a pattern net and record its limits |
| R2 | nit | The exemption covers whole files, so a shop amount added later to `pricing-card.tsx` or `pricing-section.tsx` passes. Deleting `EventTypeList` left `src/components/services/event-type-form.tsx` with no importer. | Move the Pro price onto `formatMoney` and drop the list (current-issues); delete `event-type-form.tsx` |
| R3 | nit | `formatMoney(x, "")` falls back to `GBP`, so an emptied currency field on the Payment policy page previews `£`. A half-typed code previews a bare amount. | Treat `""` like a half-typed code in the preview, or leave it as is |
| R4 | nit | The `groupBy` is pinned only by a source string in AC-142. `dashboard.test.ts` mocks the rows, so it cannot see the grouping. | A database test of `getMonthlyFinancialStats` with two currencies, when the test database is available |

## Human check

TC9 (UC-8): **BLOCKED** until a staging deploy.
