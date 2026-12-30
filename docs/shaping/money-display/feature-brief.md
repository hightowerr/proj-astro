# Feature brief — every amount in the shop's currency, from one owner (#240)

**Issue:** hightowerr/proj-astro#240 (bug). **Date:** 2026-12-30.

## Source

> Deposit shows $20.00 on the services page but £10.00 is charged; dashboard money uses $. — #240, staging
> shop `tc1-again`, 2026-12-23.

> Shape B for #240 (one money module, one GBP default, and a merge-time guard). Production is irrelevant as
> it's not got real customers yet. — Owner, 2026-12-30, after framing the choice with Nikki Siapno's
> configuration-drift argument.

## Goal

Every amount a Merchant or Customer reads shows the currency of the record it comes from, and a new shop's
currency has one default everywhere.

## Actors

- **Merchant**: reads the services list, the dashboard, payment cards and the Payment policy page.
- **Customer**: reads the booking page, messages and the refund message after cancelling.
- **System**: formats every amount.

## Non-goals

- **Repairing production data.** No real customers yet (owner).
- **Changing the amount charged.** The spike found no amount defect; see `spike.md` S3.
- **Locale.** Dates and number grouping stay as they are; only the currency gets one owner.
- **Multi-currency shops or conversion.** One shop, one currency.

## Evidence

- `spike.md` — the seventeen formatting files classified, the two defaults, the amount trace.
- Nikki Siapno, configuration drift (semantic form): `wiki/concepts/configuration-drift.md` in the vault.
