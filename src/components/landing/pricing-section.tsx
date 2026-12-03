"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { formatAmount } from "@/lib/pro-price-format";
import type { ProPrices } from "@/lib/stripe-prices";

const FEATURES = [
  "Unlimited bookings",
  "Smart client scoring",
  "Slot recovery automation",
  "Stripe deposit collection",
  "SMS confirmations",
  "Cancellation policy enforcement",
  "Business dashboard",
  "Email support",
];

/** `prices` come from the Stripe Prices Checkout charges (UC-10 BR-13); null hides the amount. */
export default function PricingSection({ prices }: { prices: ProPrices | null }) {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const price = prices ? (period === "annual" ? prices.annualPerMonth : prices.monthly) : null;

  const handleRadioKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const toggle = () => setPeriod((p) => (p === "monthly" ? "annual" : "monthly"));

      if (e.key === "ArrowRight" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        toggle();
        requestAnimationFrame(() => {
          const next = e.currentTarget.querySelector<HTMLElement>('[aria-checked="true"]');
          next?.focus();
        });
      }
    },
    [],
  );

  return (
    <section id="pricing" aria-label="Pricing" className="py-24" style={{ background: "var(--al-surface)" }}>
      <div className="mx-auto max-w-lg px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <span className="text-[11px] font-[800] tracking-[.2em] uppercase" style={{ color: "var(--al-on-surface-variant)", opacity: 0.55 }}>
            Simple pricing
          </span>
          <h2 className="mt-4 text-[44px] font-[800] leading-[1.1] tracking-[-0.02em]" style={{ color: "var(--al-on-surface)" }}>One plan. Full protection.</h2>
        </div>

        <div className="mb-10 flex justify-center">
          <div role="radiogroup" aria-label="Billing period" onKeyDown={handleRadioKeyDown} className="inline-flex rounded-full border border-[var(--al-outline-variant)] p-1" style={{ background: "var(--al-surface-container)" }}>
            {(["monthly", "annual"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={period === value}
                tabIndex={period === value ? 0 : -1}
                onClick={() => setPeriod(value)}
                className={`${period === value ? "bg-primary text-white" : ""} flex cursor-pointer items-center gap-2 rounded-full px-5 py-1.5 text-[14px] font-[800] capitalize transition-colors duration-200`}
                style={period === value ? undefined : { color: "var(--al-on-surface-variant)" }}
              >
                {value}
                {value === "annual" ? (
                  <span className="font-mono rounded-full bg-primary/15 px-2.5 py-0.5 text-[12px] font-[700] text-primary" style={{ fontVariantNumeric: "tabular-nums" }}>
                    {prices ? `Save ${prices.savePercent}%` : "Save"}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--al-primary)]/20 p-8 shadow-2xl lg:p-10" style={{ background: "var(--al-surface-container)" }}>
          <p className="mb-4 text-[14px] font-[800] tracking-[.16em] text-primary uppercase">ShowUp Pro</p>
          {price !== null && prices ? (
            <div className="mb-2 flex items-end gap-2">
              <span aria-live="polite" className="font-mono text-[34px] font-[800]" style={{ color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>
                {prices.currencySymbol}
                {formatAmount(price)}
              </span>
              <span className="mb-2 text-[18px]" style={{ color: "var(--al-on-surface-variant)" }}>/mo</span>
            </div>
          ) : null}
          {period === "annual" ? (
            <p className="mb-6 text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
              {prices ? `billed ${prices.currencySymbol}${formatAmount(prices.annual)} annually` : "billed annually"}
              {" · 14-day money-back guarantee"}
            </p>
          ) : null}

          <ul className="mb-8 space-y-3">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <span className="material-symbols-outlined shrink-0 text-primary" style={{ fontSize: "16px" }} aria-hidden="true">check</span>
                <span className="text-[16px]" style={{ color: "var(--al-on-surface-variant)" }}>{feature}</span>
              </li>
            ))}
          </ul>

          <Link
            href="/register"
            className="al-gradient-cta block w-full cursor-pointer rounded-xl py-3.5 text-center text-[14px] font-[800] text-white transition-all duration-150 hover:opacity-[0.92] motion-safe:hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]"
            style={{ boxShadow: "var(--al-shadow-cta)" }}
          >
            Start Free Trial
          </Link>
          <p className="mt-3 text-center text-[14px]" style={{ color: "var(--al-on-surface-variant)" }}>14-day trial &middot; no credit card required</p>
          <div className="mt-4 flex items-center justify-center gap-2" style={{ color: "var(--al-on-surface-variant)", opacity: 0.65 }}>
            <span className="material-symbols-outlined" style={{ fontSize: "14px" }} aria-hidden="true">lock</span>
            <p className="text-[12px]">Deposits are processed by Stripe, a PCI DSS Level 1 provider. Card details go straight to Stripe — they never touch ShowUp&apos;s servers.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
