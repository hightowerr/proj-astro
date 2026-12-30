# VERIFY prompt — money-display (#240), UC-8 V1

Run this in a **fresh session**, not as a subagent of the implementing session (rule 1).

You are the independent verifier. Branch `feat/240-money-display` at `4e73bde`, worktree `../proj-astro-240`.
Wave base `01717f2`. Spec: `docs/use-cases/UC-8-connect-direct-charges.md` (BR-16, BR-17, AC-141 to AC-147,
TC9). Plan: `docs/shaping/money-display/shape/wave-1/V1-plan.md`. Read its 8-row deviation table first.
Write the report to `docs/shaping/money-display/verify.md`.

Change no source file permanently. Restore every mutation, and leave `git status` empty. Use skill
`verify-from-archive-export`. The test database is staging's (#239). Since #249 no test empties a table, but
never write outside rows you create. Never touch production.

## Criteria

Run each command in `docs/context/anchored-criteria.md` for AC-141 to AC-147. Each must report one passed.

## Gates

- `pnpm check`: 0 errors. One `import/order` warning (`settings/services/actions.ts`) exists on `master`.
- `pnpm test:anchored`: every file passes, `criteria-isolation` and `no-unscoped-test-writes` included.
- `pnpm vitest run`: expect 920/922. `appointments/route` and `email-template-rendering` fail on `master` too.
- `BASE=01717f2 pnpm blocklist`: pass.

## Discrimination

1. Restore a `USD` formatter in `service-list-row.tsx` → AC-147 (and AC-141 if the label uses it).
2. Restore `"USD"` in `summary-cards.tsx` → AC-142 and AC-147.
3. Restore "Refunded $" in `refund-message.ts` or the cancel route → AC-143 and AC-147.
4. Set `DEFAULT_POLICY.currency = "USD"` on the Payment policy page → AC-146.
5. Remove `currencyDisplay: "narrowSymbol"` from `money.ts` → AC-143 and AC-145 (`US$`).
6. Add `new Intl.NumberFormat("en-US", { style: "currency", currency: "EUR" })` to any file in `src/` → AC-147.
7. Restore the conflict toast's `$${` → AC-147.

## Adversarial checks

1. **Every money display.** Grep `src/` independently for amounts (`/ 100`, `amountCents`, `toFixed(2)`) and confirm none is shown without `formatMoney`, or name it.
2. **The amount charged did not change (R4).** `git diff 01717f2 4e73bde -- src/lib/queries/appointments.ts src/lib/tier-pricing.ts` changes only the currency constant.
3. **The guard against the corpus.** AC-147 must be green on the whole of `src/` with no allow-list beyond `money.ts`. Report any false positive or near miss.
4. **The policy page round trip.** For a shop with no policy, the form pre-selects GBP, and saving without touching it writes GBP.
5. **Mixed currency.** A shop whose policy is EUR and whose old payment is GBP shows each amount in its own currency (D5).

## Human check (owner, staging, after deploy)

TC9 in UC-8. Mark it BLOCKED. Staging is empty since the #249 incident, so TC9 starts by registering a merchant.
