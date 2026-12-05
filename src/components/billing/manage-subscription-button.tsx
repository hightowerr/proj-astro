"use client"

import { useState } from "react"
import { openBillingPortal } from "@/app/app/billing/portal-actions"

/** Opens the Stripe Billing portal (UC-10 flow 1b). */
export function ManageSubscriptionButton() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    setPending(true)
    setError(null)
    const result = await openBillingPortal()
    if ("url" in result) {
      window.location.href = result.url
      return
    }
    setPending(false)
    setError(result.error)
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-[13.5px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        style={{ background: "var(--al-gradient-cta)", boxShadow: "var(--al-shadow-cta)" }}
      >
        {pending ? "Redirecting…" : "Manage subscription"}
      </button>
      {error && <p className="mt-2 text-[13px] text-al-error">{error}</p>}
    </div>
  )
}
