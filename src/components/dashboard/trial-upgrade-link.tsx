import Link from "next/link"

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days left in the trial, or null once it has ended. */
export function trialDaysLeft(trialEndsAt: Date | null, now: Date = new Date()): number | null {
  if (!trialEndsAt) return null
  const ms = trialEndsAt.getTime() - now.getTime()
  return ms > 0 ? Math.ceil(ms / DAY_MS) : null
}

/**
 * The dashboard's gate for the Upgrade link (#167 VERIFY F3): days left only
 * for a shop still in its trial. A paid, past-due or canceled shop gets null.
 */
export function dashboardTrialDaysLeft(
  shop: { subscriptionStatus: string; trialEndsAt: Date | null },
  now: Date = new Date()
): number | null {
  return shop.subscriptionStatus === "trialing" ? trialDaysLeft(shop.trialEndsAt, now) : null
}

/**
 * UC-10 flow 1a: a way to subscribe while the trial runs, before bookings stop.
 * Rendered only for a trialing shop whose trial has not ended.
 */
export function TrialUpgradeLink({ daysLeft }: { daysLeft: number }) {
  return (
    <div className="flex w-fit flex-wrap items-center gap-3 rounded-xl bg-al-surface-container px-4 py-2.5 text-[13.5px]">
      <span className="text-al-on-surface-variant">
        Free trial: {daysLeft} {daysLeft === 1 ? "day" : "days"} left
      </span>
      <Link href="/app/billing/subscribe" className="font-semibold text-al-primary underline-offset-2 hover:underline">
        Upgrade to ShowUp Pro
      </Link>
    </div>
  )
}
