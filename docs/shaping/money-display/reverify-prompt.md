# RE-VERIFY prompt — money-display (#240), UC-8 V1 FIX

Run this in a **fresh session**, not as a subagent of the fixing session (rule 1). Narrow scope: the FIX
commits `1accb85` and `87ce9c2` on `feat/240-money-display`, over VERIFY base `4e73bde`. Read
`docs/shaping/money-display/verify.md` (flags F1 to F5) and deviations 9 to 14 in
`shape/wave-1/V1-plan.md`. Append a RE-VERIFY section to `verify.md`. Use skill `verify-from-archive-export`.
Never write outside rows you create; never touch production.

## Gates

- AC-141, 142, 143, 145, 146, 147: one passed each. AC-144 is retired.
- `pnpm check` 0 errors (the one `import/order` warning from `master`); `pnpm test:anchored` 184/184;
  `pnpm vitest run` 919/921 (`appointments/route` and `email-template-rendering` fail on `master` too);
  `BASE=01717f2 pnpm blocklist` pass.

## Per flag

1. **F1.** Revert the ledger toast to `\u00A3${result.amount.toFixed(2)}` → AC-147 red.
2. **F2.** Each of the six rules catches its own sample (the test asserts this). Mutate a live display through
   each rule's shape (escaped symbol, `"£" +`, `|| "USD"`, `${currencySymbol(code)}${…}`) → AC-147 red. Judge
   whether `PRO_PRICE_DISPLAYS` is the right size: exactly the two #167 files, nothing a shop's money passes through.
3. **F2 robustness.** Type `EU` into the Payment policy currency field (or call `formatMoney(2000, "EU")`):
   no throw, a bare amount.
4. **F3.** Revert the `groupBy` → AC-142 red. With rows GBP 1000 + EUR 2000 settled and policy EUR, the card
   reads "€20 · £10". An empty month shows the policy currency.
5. **F5.** `grep -rnE "[\"'](USD|GBP|EUR|usd|gbp|eur)[\"']" src` outside `money.ts` and tests: name each hit.

## Human check

TC9 (UC-8) stays BLOCKED until a staging deploy.
