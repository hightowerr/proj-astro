/**
 * The one owner of money formatting and of a shop's default currency (UC-8 BR-16, BR-17, #240).
 *
 * Before #240 seventeen files formatted money, five of them with a hard-coded `$`, `USD` or `£`,
 * and two defaults disagreed: the first booking created a GBP policy while the Payment policy
 * page pre-selected USD, so saving that page could switch a shop to dollars. Every amount now
 * goes through `formatMoney` with its record's currency, and every default reads
 * `DEFAULT_SHOP_CURRENCY`. `tests/anchored/uc-8-money-display.test.tsx` AC-147 fails on a
 * formatter, currency literal or symbol-before-amount anywhere else in `src/`.
 */

/** BR-17: the currency of a shop that has no payment policy yet. */
export const DEFAULT_SHOP_CURRENCY = "GBP";

/** Decision D4: one locale for amounts; it decides grouping and decimals, not the currency. */
const MONEY_LOCALE = "en-GB";

const formatters = new Map<string, Intl.NumberFormat>();

const formatterFor = (currency: string, wholeUnits: boolean): Intl.NumberFormat => {
  const code = currency.toUpperCase();
  const key = `${code}:${wholeUnits ? "whole" : "minor"}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(MONEY_LOCALE, {
      style: "currency",
      currency: code,
      // en-GB alone writes US$20.00; the narrow symbol gives $20.00, £20.00, €20.00 (D4).
      currencyDisplay: "narrowSymbol",
      ...(wholeUnits ? { maximumFractionDigits: 0 } : {}),
    });
    formatters.set(key, formatter);
  }
  return formatter;
};

/**
 * Formats an amount held in minor units (pence, cents) in the given ISO-4217 currency.
 * A missing currency falls back to the shop default, never to a hard-coded one.
 */
export function formatMoney(
  amountMinor: number,
  currency: string | null | undefined,
  options: { wholeUnits?: boolean } = {}
): string {
  const code = currency || DEFAULT_SHOP_CURRENCY;
  // A code still being typed on the Payment policy page ("EU") would make Intl throw; show the
  // bare amount until it is three letters (#240 FIX).
  if (!/^[A-Za-z]{3}$/.test(code)) {
    return (amountMinor / 100).toFixed(options.wholeUnits ? 0 : 2);
  }
  return formatterFor(code, options.wholeUnits ?? false).format(amountMinor / 100);
}

/** Symbols for the Payment policy currency picker and its examples. */
export const CURRENCY_SYMBOLS: Readonly<Record<string, string>> = {
  USD: "$",
  CAD: "$",
  AUD: "$",
  EUR: "\u20AC",
  GBP: "\u00A3",
  JPY: "\u00A5",
  CNY: "\u00A5",
  CHF: "CHF",
  SEK: "kr",
  NOK: "kr",
  DKK: "kr",
};

export function currencySymbol(code: string | null | undefined): string {
  const upper = (code || DEFAULT_SHOP_CURRENCY).toUpperCase();
  return CURRENCY_SYMBOLS[upper] ?? upper;
}
