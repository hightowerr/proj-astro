"use client"

import { useState } from "react"
import { formatAmount } from "@/lib/pro-price-format"
import type { ProPrices } from "@/lib/stripe-prices"
import { cn } from "@/lib/utils"
import { CheckoutButton } from "./checkout-button"

interface PricingCardProps {
  ctaLabel: string
  /** From the Stripe Prices Checkout charges (UC-10 BR-13); null hides the amount. */
  prices: ProPrices | null
}

export function PricingCard({ ctaLabel, prices }: PricingCardProps) {
  const [isAnnual, setIsAnnual] = useState(true)

  const symbol = prices?.currencySymbol ?? ""
  const price = prices ? (isAnnual ? prices.annualPerMonth : prices.monthly) : null
  const billedNote = isAnnual
    ? prices
      ? `Billed ${symbol}${formatAmount(prices.annual)}/year`
      : "Billed yearly"
    : "Billed monthly"

  return (
    <div className="rounded-3xl bg-al-surface-lowest p-7 shadow-[var(--al-shadow-float)]">
      {/* Billing toggle */}
      <div className="mb-6 flex rounded-xl bg-al-surface-container p-1" role="group" aria-label="Billing period">
        <button
          onClick={() => setIsAnnual(false)}
          aria-pressed={!isAnnual}
          className={cn(
            "flex-1 rounded-[10px] py-2.5 text-sm font-semibold transition-all",
            !isAnnual
              ? "bg-white text-al-primary shadow-sm"
              : "text-al-on-surface-variant hover:text-al-on-surface",
          )}
        >
          Monthly
        </button>
        <button
          onClick={() => setIsAnnual(true)}
          aria-pressed={isAnnual}
          className={cn(
            "flex-1 rounded-[10px] py-2.5 text-sm font-semibold transition-all flex items-center justify-center gap-2",
            isAnnual
              ? "bg-white text-al-primary shadow-sm"
              : "text-al-on-surface-variant hover:text-al-on-surface",
          )}
        >
          <span>Annual</span>
          <span
            className={cn(
              "rounded-full px-2 py-0.5 text-[11px] font-extrabold transition-colors",
              isAnnual
                ? "bg-[#0e7a55]/10 text-[#0e7a55]"
                : "bg-al-surface-container text-al-on-surface-variant",
            )}
          >
            {prices ? `Save ${prices.savePercent}%` : "Save"}
          </span>
        </button>
      </div>

      {/* Price */}
      {price !== null ? (
        <div className="mb-1.5 flex items-baseline gap-1">
          <span className="font-mono text-[46px] font-extrabold leading-none tracking-tight text-al-primary tabular-nums">
            {symbol}
            {formatAmount(price)}
          </span>
          <span className="text-base font-semibold text-al-on-surface-variant">
            /mo
          </span>
        </div>
      ) : null}
      <div className={cn("text-[13px] text-al-on-surface-variant", isAnnual ? "mb-1" : "mb-6")}>
        {billedNote}
      </div>
      {isAnnual ? (
        <div className="mb-6 text-[13px] font-semibold text-[#0e7a55]">
          {prices ? `Save ${symbol}${formatAmount(prices.annualSaving)} a year · ` : ""}
          14-day money-back guarantee
        </div>
      ) : null}

      {/* CTA */}
      <CheckoutButton label={ctaLabel} plan={isAnnual ? "annual" : "monthly"} />

      {/* Trust line */}
      <div className="mt-4 flex items-center justify-center gap-[7px]">
        <span className="material-symbols-outlined text-[15px] text-al-on-surface-variant">
          lock
        </span>
        <span className="text-xs text-al-on-surface-variant">
          Cancel anytime &middot; Secure checkout
        </span>
      </div>
    </div>
  )
}
