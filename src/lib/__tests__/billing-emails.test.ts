import { describe, expect, it, vi } from "vitest"
import { subscriptionTransitionEmail } from "../billing-emails"
import type { SubscriptionSyncOutcome } from "../stripe-subscription-events"

// subscriptionTransitionEmail is a pure function, but the module imports `db`
// (which connects at import time) and `sendEmail`. Stub both so this unit test
// needs no database. vitest hoists vi.mock above the imports above.
vi.mock("../db", () => ({ db: {} }))
vi.mock("../email", () => ({ sendEmail: vi.fn() }))

const outcome = (over: Partial<SubscriptionSyncOutcome> = {}): SubscriptionSyncOutcome => ({
  shopId: "shop-1",
  subscriptionId: "sub_1",
  ownerUserId: "user-1",
  previousStatus: "active",
  newStatus: "past_due",
  currentPeriodEnd: null,
  ...over,
})

const pauseDateFrom = (text: string): string => {
  const match = text.match(/stays live until (.+?)\./)
  if (!match?.[1]) throw new Error(`no pause date in: ${text}`)
  return match[1]
}

describe("subscriptionTransitionEmail — payment-failed pause date (#179)", () => {
  it("dates the pause from the subscription's period end, not the server clock", () => {
    // Server clock far from the subscription timeline (e.g. a Stripe test clock).
    const serverNow = new Date("2026-12-17T00:00:00Z")
    const periodEnd = new Date("2027-01-18T00:00:00Z")

    const def = subscriptionTransitionEmail(
      outcome({ currentPeriodEnd: periodEnd }),
      serverNow,
    )

    expect(def?.subject).toBe("Payment failed")
    // The pause date tracks the subscription (18 January 2027), not now+14d
    // (which would be 31 December 2026 — before the failure, the #179 bug).
    expect(pauseDateFrom(def!.bodyText)).toBe("18 January 2027")
  })

  it("never shows a pause date before the server clock when the period is in the future", () => {
    const serverNow = new Date("2026-12-17T00:00:00Z")
    const periodEnd = new Date("2027-01-18T00:00:00Z")

    const def = subscriptionTransitionEmail(
      outcome({ currentPeriodEnd: periodEnd }),
      serverNow,
    )

    // Parse the rendered date back and assert it is not in the past.
    const rendered = pauseDateFrom(def!.bodyText)
    const parsed = new Date(`${rendered} UTC`)
    expect(parsed.getTime()).toBeGreaterThanOrEqual(serverNow.getTime())
  })

  it("falls back to now + retry window when Stripe sent no period end", () => {
    const serverNow = new Date("2026-12-17T00:00:00Z")

    const def = subscriptionTransitionEmail(
      outcome({ currentPeriodEnd: null }),
      serverNow,
    )

    // 2026-12-17 + 14 days = 2026-12-31.
    expect(pauseDateFrom(def!.bodyText)).toBe("31 December 2026")
  })
})
