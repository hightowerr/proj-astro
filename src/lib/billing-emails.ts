import { eq } from "drizzle-orm"
import { db } from "./db"
import { sendEmail } from "./email"
import { escapeHtml } from "./html"
import { messageDedup, user } from "./schema"
import type { SubscriptionSyncOutcome } from "./stripe-subscription-events"

/**
 * Merchant billing emails (UC-10 BR-8). Moved unchanged from `auth.ts` in #167 V2,
 * except the log prefix. V4 removed the Polar handlers that first used it.
 */


export interface BillingEmailDef {
  dedupKey: string
  subject: string
  bodyText: string
  ctaLabel: string
  ctaPath: string
}

/**
 * Send a billing lifecycle email OUTSIDE the DB transaction.
 * Failures are logged but never propagated — webhook processing must not break.
 */
export async function sendBillingEmail(
  shopId: string,
  ownerUserId: string,
  def: BillingEmailDef,
): Promise<void> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const ctaUrl = `${appUrl}${def.ctaPath}`

  try {
    // Dedup: skip if this email was already sent for this shop
    const inserted = await db
      .insert(messageDedup)
      .values({ dedupKey: def.dedupKey })
      .onConflictDoNothing()
      .returning({ dedupKey: messageDedup.dedupKey })
    if (inserted.length === 0) return

    // Load owner email
    const [owner] = await db
      .select({ email: user.email, name: user.name })
      .from(user)
      .where(eq(user.id, ownerUserId))
      .limit(1)
    if (!owner) {
      console.error("[billing-email] owner not found", { ownerUserId, shopId })
      return
    }

    const firstName = (owner.name ?? "").split(" ")[0] || "there"
    const firstNameHtml = escapeHtml(firstName)

    const text = `Hi ${firstName},\n\n${def.bodyText}\n\n${def.ctaLabel}: ${ctaUrl}\n\n— ShowUp`
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    @media (prefers-color-scheme: dark) {
      .em-body  { background-color: #0f1117 !important; }
      .em-wrap  { background-color: #0f1117 !important; }
      .em-logo  { color: #e8eaf0 !important; }
      .em-text  { color: #e8eaf0 !important; }
      .em-muted { color: #9ca3af !important; }
      .em-foot  { color: #6b7280 !important; }
      .em-hr    { border-top-color: #2d3748 !important; }
    }
    [data-ogsc] .em-body  { background-color: #0f1117 !important; }
    [data-ogsc] .em-wrap  { background-color: #0f1117 !important; }
    [data-ogsc] .em-logo  { color: #e8eaf0 !important; }
    [data-ogsc] .em-text  { color: #e8eaf0 !important; }
    [data-ogsc] .em-muted { color: #9ca3af !important; }
    [data-ogsc] .em-foot  { color: #6b7280 !important; }
    [data-ogsc] .em-hr    { border-top-color: #2d3748 !important; }
    @media (max-width: 600px) {
      .em-wrap { padding: 28px 24px !important; }
      .em-cta  { display: block !important; text-align: center !important; box-sizing: border-box !important; width: 100% !important; padding-left: 16px !important; padding-right: 16px !important; }
    }
  </style>
</head>
<body class="em-body" style="margin:0;padding:16px 0;background-color:#ffffff">
  <div class="em-wrap" style="max-width:600px;margin:0 auto;padding:44px 56px;font-family:system-ui,sans-serif;background-color:#ffffff">
    <div style="margin-bottom:36px">
      <span class="em-logo" style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#001e40">ShowUp</span>
    </div>
    <p class="em-text" style="font-size:15.5px;line-height:1.65;color:#111827">Hi ${firstNameHtml},</p>
    ${def.bodyText
      .split("\n\n")
      .map((p) => `<p class="em-text" style="font-size:15.5px;line-height:1.65;color:#111827">${p.replace(/\n/g, "<br>")}</p>`)
      .join("\n    ")}
    <div style="text-align:center;margin:32px 0">
      <a href="${ctaUrl}" class="em-cta" style="display:inline-block;padding:14px 36px;background:#001e40;color:#fff;text-decoration:none;border-radius:12px;font-size:15.5px;font-weight:700;min-height:50px">${def.ctaLabel} &rarr;</a>
    </div>
    <p class="em-text" style="font-size:15.5px;line-height:1.65;color:#111827">&mdash; ShowUp</p>
    <hr class="em-hr" style="border:none;border-top:1px solid #e5e7eb;margin:32px 0">
    <p class="em-foot" style="font-size:11.5px;color:#737780;line-height:1.6">You&rsquo;re receiving this because you have a ShowUp Pro subscription. This is a transactional billing notification.</p>
    <p style="font-size:11.5px;color:#737780;margin:0;padding:16px 0 0"><span style="font-weight:800;letter-spacing:.14em;text-transform:uppercase">SHOWUP</span><span style="padding:0 7px">&middot;</span>Stop losing money to no-shows.</p>
  </div>
</body>
</html>`

    const result = await sendEmail({
      to: owner.email,
      subject: def.subject,
      html,
      text,
    })

    if (result.success) {
      // eslint-disable-next-line no-console
      console.info(`[billing-email] sent "${def.subject}" to shop ${shopId}`)
    } else {
      console.error("[billing-email] send failed", {
        shopId,
        subject: def.subject,
        error: result.error,
      })
    }
  } catch (emailError) {
    console.error("[billing-email] exception", {
      shopId,
      subject: def.subject,
      error: emailError instanceof Error ? emailError.message : String(emailError),
    })
  }
}

// ---------------------------------------------------------------------------
// Stripe Billing transitions (UC-10 flows 4e to 4g)
// ---------------------------------------------------------------------------

/**
 * Display-only mirror of the Stripe dashboard setting "Smart Retries: 2 weeks,
 * then cancel the subscription" (UC-10 BR-12). ShowUp runs no timer on it; it
 * only dates the payment-failed email. Change both together.
 */
export const BILLING_RETRY_WINDOW_DAYS = 14

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })

/**
 * The email for a status change, or null when the change needs none.
 * Dedup keys name the subscription and its period, so a repeated sync of the
 * same change sends nothing (BR-8).
 */
export function subscriptionTransitionEmail(
  outcome: SubscriptionSyncOutcome,
  now: Date = new Date()
): BillingEmailDef | null {
  const { shopId, previousStatus, newStatus, subscriptionId } = outcome
  const period = outcome.currentPeriodEnd?.toISOString() ?? "none"

  if (newStatus === "past_due" && previousStatus !== "past_due") {
    // Date the pause from the subscription's own period boundary, not the
    // server clock. Under a Stripe test clock (or any clock skew) `now` is the
    // real wall-clock time, which can sit before the simulated renewal and so
    // yield a pause date in the past (#179). `currentPeriodEnd` moves with the
    // subscription's timeline, so the date stays correct. Fall back to the
    // retry window from `now` only when Stripe sent no period end.
    const pauseDate =
      outcome.currentPeriodEnd ??
      new Date(now.getTime() + BILLING_RETRY_WINDOW_DAYS * 24 * 60 * 60 * 1000)
    return {
      dedupKey: `stripe-billing:payment-failed:${shopId}:${subscriptionId}:${period}`,
      subject: "Payment failed",
      bodyText: `We tried to charge your card for ShowUp Pro and the payment failed. We will retry over the next two weeks. Your booking page stays live until ${formatDate(pauseDate)}.\n\nUpdate your card now to keep everything running.`,
      ctaLabel: "Update your card",
      ctaPath: "/app/settings/billing",
    }
  }

  if (newStatus === "active" && previousStatus === "past_due") {
    return {
      dedupKey: `stripe-billing:payment-recovered:${shopId}:${subscriptionId}:${period}`,
      subject: "Payment recovered",
      bodyText:
        "Your payment was processed successfully and your ShowUp Pro subscription is active. Deposits, reminders, and slot recovery are running as normal \u2014 nothing to do.",
      ctaLabel: "Go to your dashboard",
      ctaPath: "/app/dashboard",
    }
  }

  if (newStatus === "canceled" && (previousStatus === "active" || previousStatus === "past_due")) {
    return {
      dedupKey: `stripe-billing:subscription-ended:${shopId}:${subscriptionId}`,
      subject: "Subscription ended",
      bodyText:
        "Your ShowUp Pro subscription is no longer active. Existing appointments will be honored \u2014 but your booking page is paused and no new bookings are coming in.\n\nYour services, policies, and customer scores are saved. Resubscribe and you\u2019re live again in under a minute.",
      ctaLabel: "Resubscribe to ShowUp Pro",
      ctaPath: "/app/billing/subscribe",
    }
  }

  return null
}

/** Send the transition email, after the status change has committed. */
export async function sendSubscriptionTransitionEmail(outcome: SubscriptionSyncOutcome): Promise<void> {
  const def = subscriptionTransitionEmail(outcome)
  if (def) await sendBillingEmail(outcome.shopId, outcome.ownerUserId, def)
}
