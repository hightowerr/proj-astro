// @vitest-environment node
// Anchored test for UC-8 money display (#240), AC-141 to AC-147.
//
// AC-141 to AC-145 (AC-144 retired) render or call the real display code with a GBP shop or a USD payment and
// assert the text a Merchant or Customer reads; each also pins its production call site (H10).
// AC-146 pins the one default. AC-147 is the merge-time guard over all of src/.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { serviceDepositLabel } from "@/app/app/settings/services/service-list-row";
import { resolvePayoutDisplay } from "@/components/appointments/payment-card";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { DEFAULT_SHOP_CURRENCY } from "@/lib/money";
import { refundMessage } from "@/lib/refund-message";

const PRO_PRICE_DISPLAYS = [
  "src/app/app/billing/subscribe/pricing-card.tsx",
  "src/components/landing/pricing-section.tsx",
];

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf-8");

describe("UC-8 money display (#240)", () => {
  it("AC-141 Merchant sees the services list's deposits in the shop's currency", () => {
    const gbpShop = { defaultDepositCents: 2000, currency: "GBP" };

    expect(serviceDepositLabel(null, gbpShop)).toBe("Policy default (£20.00)");
    expect(serviceDepositLabel(1000, gbpShop)).toBe("£10.00");
    expect(serviceDepositLabel(1000, { defaultDepositCents: null, currency: "EUR" })).toBe("€10.00");

    // The row uses the label; the page passes the policy's currency.
    expect(read("src/app/app/settings/services/service-list-row.tsx")).toContain(
      "serviceDepositLabel(service.depositAmountCents, shopContext)"
    );
    expect(read("src/app/app/settings/services/page.tsx")).toContain(
      "currency: policy?.currency ?? DEFAULT_SHOP_CURRENCY"
    );
  });

  it("AC-142 Merchant sees the dashboard's retained and refunded money in the shop's currency", () => {
    const markup = renderToStaticMarkup(
      <SummaryCards
        totalUpcoming={0}
        highRiskCustomerCount={0}
        depositsAtRisk={{}}
        monthlyStats={{ depositsRetained: { GBP: 2000 }, refundsIssued: { GBP: 500 }, currency: "GBP" }}
      />
    );

    expect(markup).toContain("£20");
    expect(markup).toContain("£5");
    expect(markup).not.toMatch(/\$\d/);

    // A shop that moved from GBP to EUR: each payment keeps its own currency, never summed across
    // (decision D5, #240 F3). The shop's currency comes first.
    const mixed = renderToStaticMarkup(
      <SummaryCards
        totalUpcoming={0}
        highRiskCustomerCount={0}
        depositsAtRisk={{}}
        monthlyStats={{ depositsRetained: { GBP: 1000, EUR: 2000 }, refundsIssued: {}, currency: "EUR" }}
      />
    );
    expect(mixed).toContain("€20 · £10");
    expect(mixed).toContain("€0");
    expect(mixed).not.toContain("€30");

    // The query groups by the payment's currency; an empty month shows the policy's (D5).
    const query = read("src/lib/queries/dashboard.ts");
    expect(query).toContain(".groupBy(appointments.financialOutcome, payments.currency)");
    expect(query).toContain("currency: policy?.currency ?? DEFAULT_SHOP_CURRENCY");
  });

  it("AC-143 Customer receives the refund message in the payment's currency", () => {
    expect(refundMessage(2000, "GBP")).toBe("Refunded £20.00 to your card");
    expect(refundMessage(2000, "USD")).toBe("Refunded $20.00 to your card");

    const route = read("src/app/api/manage/[token]/cancel/route.ts");
    expect(route.match(/refundMessage\(/g) ?? []).toHaveLength(3);
    expect(route).not.toMatch(/Refunded \$\$\{/);
  });

  it("AC-145 Merchant sees a payment card's amount in the payment's currency", () => {
    expect(resolvePayoutDisplay(2000, true, false, false, false, "USD")).toBe("$20.00");
    expect(resolvePayoutDisplay(2000, true, false, false, false, "GBP")).toBe("£20.00");

    // The card hands its payment's currency to the fee breakdown.
    expect(read("src/components/appointments/payment-card.tsx")).toContain(
      "currency={currency ?? DEFAULT_SHOP_CURRENCY}"
    );
  });

  it("AC-146 System pre-selects GBP on the Payment policy page for a shop with no policy, as the first booking does", () => {
    expect(DEFAULT_SHOP_CURRENCY).toBe("GBP");

    const page = read("src/app/app/settings/payment-policy/page.tsx");
    expect(page).toMatch(/const DEFAULT_POLICY = \{[\s\S]*?currency: DEFAULT_SHOP_CURRENCY/);
    expect(page).toContain("currency: policy?.currency ?? DEFAULT_SHOP_CURRENCY");
    expect(read("src/lib/queries/appointments.ts")).toMatch(
      /const DEFAULT_PAYMENT_POLICY = \{[\s\S]*?currency: DEFAULT_SHOP_CURRENCY/
    );
  });

  it("AC-147 System formats every amount through the money module, with no currency literal or symbol elsewhere", () => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const full = path.join(dir, name);
        return statSync(full).isDirectory() ? walk(full) : [full];
      });
    const sources = walk(path.join(process.cwd(), "src"))
      .filter((file) => /\.(ts|tsx)$/.test(file))
      .filter((file) => !/\.(test|spec)\.tsx?$/.test(file) && !/[\\/]__tests__[\\/]/.test(file))
      .filter((file) => !file.endsWith(path.join("src", "lib", "money.ts")))
      // ShowUp's own Pro subscription price (#167), not a shop's money: its currency comes from the
      // Stripe price. Exempt by name until it moves onto the money module (current-issues, #240 FIX).
      .filter(
        (file) =>
          !PRO_PRICE_DISPLAYS.some((exempt) => file.endsWith(path.join(...exempt.split("/"))))
      );

    // Each rule carries a sample it must catch, so a rule that stops matching fails here (#240 F2).
    const rules: Array<[string, RegExp, string]> = [
      ["its own currency formatter", /style:\s*["']currency["']/, `{ style: "currency" }`],
      [
        "a currency code literal",
        /(?:currency\s*:|\?\?|\|\||(?<![=!<>])=|useState(?:<[^>]*>)?\()\s*["'](?:USD|GBP|EUR)["']/i,
        `currency || "USD"`,
      ],
      ["a currency symbol before an interpolated amount", /[$£€]\$\{/, "`Refunded $${amount}`"],
      ["an escaped currency symbol before an interpolated amount", /\\u(?:00A3|20AC|0024)\$\{/i, "`\\u00A3${amount}`"],
      ["a currency symbol joined with +", /["'`][£€$]["'`]\s*\+|\+\s*["'`][£€$]["'`]/, `"£" + amount`],
      // JSX text, the usual TSX idiom: <>£{amount}</> (#240 RE-VERIFY R1).
      ["a currency symbol before a JSX expression", /[£€]\{/, "<>£{(cents / 100).toFixed(2)}</>"],
      ["a symbol variable before an amount", /\$\{[^}]*sym(?:bol)?[^}]*\}(?:\$\{|\d)/i, "`${currencySymbol(code)}${n}`"],
    ];
    for (const [what, pattern, sample] of rules) {
      expect(pattern.test(sample), `rule "${what}" must catch ${sample}`).toBe(true);
    }
    const offences = sources.flatMap((file) => {
      const source = readFileSync(file, "utf-8");
      return rules
        .filter(([, pattern]) => pattern.test(source))
        .map(([what]) => `${path.relative(process.cwd(), file)}: ${what}`);
    });

    expect(sources.length).toBeGreaterThan(100);
    expect(offences).toEqual([]);
  });
});
