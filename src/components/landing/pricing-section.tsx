"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const MONTHLY_PRICE = 49;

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

export default function PricingSection() {
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");
  const reducedMotion = useReducedMotion();
  const price = period === "annual" ? Math.round(MONTHLY_PRICE * 0.8) : MONTHLY_PRICE;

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
          <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-full border border-[var(--al-outline-variant)] p-1" style={{ background: "var(--al-surface-container)" }}>
            {(["monthly", "annual"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={period === value}
                onClick={() => setPeriod(value)}
                className={`${period === value ? "bg-primary text-white" : ""} flex cursor-pointer items-center gap-2 rounded-full px-5 py-1.5 text-[14px] font-[800] capitalize transition-colors duration-200`}
                style={period === value ? undefined : { color: "var(--al-on-surface-variant)" }}
              >
                {value}
                {value === "annual" ? (
                  <span className="font-mono rounded-full bg-primary/15 px-2.5 py-0.5 text-[12px] font-[700] text-primary" style={{ fontVariantNumeric: "tabular-nums" }}>
                    Save 20%
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--al-primary)]/20 p-8 shadow-2xl lg:p-10" style={{ background: "var(--al-surface-container)" }}>
          <p className="mb-4 text-[14px] font-[800] tracking-[.16em] text-primary uppercase">ShowUp Pro</p>
          <div className="mb-2 flex items-end gap-2">
            <span aria-live="polite" className="font-mono text-[34px] font-[800]" style={{ color: "var(--al-on-surface)", fontVariantNumeric: "tabular-nums" }}>
              &pound;{price}
            </span>
            <span className="mb-2 text-[18px]" style={{ color: "var(--al-on-surface-variant)" }}>/mo</span>
          </div>
          {period === "annual" ? (
            <p className="mb-6 text-sm" style={{ color: "var(--al-on-surface-variant)" }}>billed annually</p>
          ) : null}

          <ul className="mb-8 space-y-3">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3">
                <span className="material-symbols-outlined shrink-0 text-primary" style={{ fontSize: "16px" }} aria-hidden="true">check</span>
                <span className="text-[16px]" style={{ color: "var(--al-on-surface-variant)" }}>{feature}</span>
              </li>
            ))}
          </ul>

          <motion.a
            href="/register"
            whileHover={reducedMotion ? {} : { scale: 1.02 }}
            transition={{ duration: 0.15 }}
            className="block w-full cursor-pointer rounded-xl bg-gradient-to-br from-[#001e40] to-[#003366] py-3.5 text-center text-[14px] font-[800] text-white shadow-[0_14px_28px_rgba(0,30,64,0.2)] transition-colors duration-200 hover:opacity-[0.92] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--al-surface)]"
          >
            Start Free Trial
          </motion.a>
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
