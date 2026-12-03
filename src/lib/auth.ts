import { polar } from "@polar-sh/better-auth"
import { checkout, webhooks } from "@polar-sh/better-auth"
import { Redis } from "@upstash/redis"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { eq } from "drizzle-orm"
import {
  RESET_LINK_TTL_SECONDS,
  VERIFICATION_LINK_TTL_SECONDS,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./auth-emails"
import { getTrustedAuthOrigins } from "./auth-origins"
import { runAfterResponse } from "./background-tasks"
import { sendBillingEmail } from "./billing-emails"
import { db } from "./db"
import { isPlaywrightE2E } from "./e2e"
import { polarClient } from "./polar"
import { processedPolarEvents, shops } from "./schema"

const trustedOrigins = getTrustedAuthOrigins()

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is required`)
  return value
}

function getPolarWebhookSecret(): string {
  const secret = process.env.POLAR_WEBHOOK_SECRET
  if (secret) return secret
  if (isPlaywrightE2E || process.env.NODE_ENV === "test") return ""
  if (process.env.NODE_ENV === "production") {
    throw new Error("POLAR_WEBHOOK_SECRET is required in production")
  }
  console.warn("[auth] POLAR_WEBHOOK_SECRET is not set — webhook signatures will not be verified")
  return ""
}

// Build a secondaryStorage adapter from Upstash Redis when credentials are
// present. Better Auth uses this for session caching and rate-limit counters,
// making limits shared across all serverless instances instead of per-process.
function buildRedisStorage() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return undefined

  const redis = new Redis({ url, token })
  return {
    get: (key: string) => redis.get<string>(key),
    set: (key: string, value: string, ttl?: number) =>
      ttl ? redis.setex(key, ttl, value).then(() => undefined) : redis.set(key, value).then(() => undefined),
    delete: (key: string) => redis.del(key).then(() => undefined),
  }
}

const secondaryStorage = buildRedisStorage()

// ---------------------------------------------------------------------------
// Shared webhook helper: shop lookup + timestamp guard
// ---------------------------------------------------------------------------

type TxLike = Pick<typeof db, "select">

/**
 * Find the shop for a Polar webhook event. Tries `polarCustomerId` first,
 * falls back to `externalId → ownerUserId`. Returns `null` if not found or
 * if the event is older than the shop's `lastWebhookEventAt`.
 */
async function resolveShopForWebhook(
  tx: TxLike,
  opts: {
    customerId: string
    externalId: string | null | undefined
    eventTimestamp: Date
    handlerName: string
  },
) {
  let [shop] = await tx
    .select()
    .from(shops)
    .where(eq(shops.polarCustomerId, opts.customerId))
    .limit(1)

  if (!shop && opts.externalId) {
    ;[shop] = await tx
      .select()
      .from(shops)
      .where(eq(shops.ownerUserId, opts.externalId))
      .limit(1)
  }

  if (!shop) {
    console.warn(`[Polar] ${opts.handlerName}: no shop found for customer`, opts.customerId)
    return null
  }

  // Timestamp guard: skip if event is older than last processed webhook
  if (shop.lastWebhookEventAt && opts.eventTimestamp <= shop.lastWebhookEventAt) {
    return null
  }

  return shop
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  ...(trustedOrigins ? { trustedOrigins } : {}),
  ...(secondaryStorage ? { secondaryStorage } : {}),
  advanced: {
    // Run email sends after the response so /request-password-reset returns
    // at the same latency whether or not the account exists. See
    // background-tasks.ts.
    backgroundTasks: { handler: runAfterResponse },
  },
  // Rate limiting is built into Better Auth core (IP-based, per-endpoint).
  // Enabled in all environments so dev/staging behave consistently with prod.
  // Storage is auto-selected as "secondary-storage" (Redis) when secondaryStorage
  // is configured above, falling back to in-process memory if Redis is absent.
  // Built-in special rules already apply 3 req/10 s to /sign-in and /sign-up.
  // Custom rules below tighten /request-password-reset and /reset-password.
  rateLimit: {
    enabled: !isPlaywrightE2E,
    customRules: {
      "/request-password-reset": { window: 60, max: 5 },
      "/reset-password":         { window: 60, max: 5 },
    },
  },
  emailAndPassword: {
    enabled: true,
    // Invalidate all existing sessions when a password is reset so a
    // compromised-email attacker cannot hold a parallel live session.
    revokeSessionsOnPasswordReset: true,
    // Same constant the email copy is derived from (auth-emails.ts).
    resetPasswordTokenExpiresIn: RESET_LINK_TTL_SECONDS,
    sendResetPassword: async ({ user, url }) => { await sendPasswordResetEmail({ user, url }) },
  },
  emailVerification: {
    // E2E tests use a dev server and expect immediate post-signup access.
    sendOnSignUp: !isPlaywrightE2E,
    expiresIn: VERIFICATION_LINK_TTL_SECONDS,
    sendVerificationEmail: async ({ user, url }) => { await sendVerificationEmail({ user, url }) },
  },
  plugins: [
    polar({
      client: polarClient,
      createCustomerOnSignUp: true,
      use: [
        checkout({
          products: [
            {
              productId: requireEnv("POLAR_PRODUCT_ID_MONTHLY"),
              slug: "showup-pro-monthly",
            },
            {
              productId: requireEnv("POLAR_PRODUCT_ID_ANNUAL"),
              slug: "showup-pro-annual",
            },
          ],
          authenticatedUsersOnly: true,
          successUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/app/billing/processing`,
        }),
        webhooks({
          secret: getPolarWebhookSecret(),
          onSubscriptionActive: async (payload) => {
            const sub = payload.data
            const eventTimestamp = payload.timestamp
            // eslint-disable-next-line no-console
            console.info("[Polar] onSubscriptionActive", sub.id)

            // Capture shop info for deferred email after commit
            let pendingRecoveryEmail: { shopId: string; ownerUserId: string } | null = null

            await db.transaction(async (tx) => {
              // Dedup: skip if this subscription event was already processed
              const inserted = await tx
                .insert(processedPolarEvents)
                .values({ id: `${payload.type}:${sub.id}:${eventTimestamp.toISOString()}` })
                .onConflictDoNothing()
                .returning()
              if (inserted.length === 0) return

              const shop = await resolveShopForWebhook(tx, {
                customerId: sub.customerId,
                externalId: sub.customer.externalId,
                eventTimestamp,
                handlerName: "onSubscriptionActive",
              })
              if (!shop) return

              // Detect past_due → active recovery before the UPDATE
              const wasPastDue = shop.subscriptionStatus === "past_due"

              await tx
                .update(shops)
                .set({
                  subscriptionStatus: "active",
                  polarCustomerId: sub.customerId,
                  lastWebhookEventAt: eventTimestamp,
                })
                .where(eq(shops.id, shop.id))

              if (wasPastDue) {
                pendingRecoveryEmail = { shopId: shop.id, ownerUserId: shop.ownerUserId }
              }
            })

            // Send "Payment recovered" email AFTER commit (deferred call pattern)
            if (pendingRecoveryEmail) {
              const { shopId, ownerUserId } = pendingRecoveryEmail
              await sendBillingEmail(shopId, ownerUserId, {
                dedupKey: `polar-billing:payment-recovered:${shopId}:${eventTimestamp.toISOString()}`,
                subject: "Payment recovered",
                bodyText:
                  "Your payment was processed successfully and your ShowUp Pro subscription is active. Deposits, reminders, and slot recovery are running as normal \u2014 nothing to do.",
                ctaLabel: "Go to your dashboard",
                ctaPath: "/app/dashboard",
              })
            }
          },
          onSubscriptionUpdated: async (payload) => {
            const sub = payload.data
            const eventTimestamp = payload.timestamp
            // eslint-disable-next-line no-console
            console.info("[Polar] onSubscriptionUpdated", sub.id)

            // Only act on statuses we map to our enum
            const statusMap: Record<string, "active" | "past_due"> = {
              active: "active",
              past_due: "past_due",
            }
            const mappedStatus = statusMap[sub.status]
            if (!mappedStatus) {
              console.warn("[Polar] onSubscriptionUpdated: unmapped status", sub.status)
              return
            }

            // Capture shop info for deferred email after commit
            let pendingPastDueEmail: { shopId: string; ownerUserId: string } | null = null
            let pendingRecoveryEmail: { shopId: string; ownerUserId: string } | null = null

            await db.transaction(async (tx) => {
              const inserted = await tx
                .insert(processedPolarEvents)
                .values({ id: `${payload.type}:${sub.id}:${eventTimestamp.toISOString()}` })
                .onConflictDoNothing()
                .returning()
              if (inserted.length === 0) return

              const shop = await resolveShopForWebhook(tx, {
                customerId: sub.customerId,
                externalId: sub.customer.externalId,
                eventTimestamp,
                handlerName: "onSubscriptionUpdated",
              })
              if (!shop) return

              // Detect transitions for email before the UPDATE
              const previousStatus = shop.subscriptionStatus

              await tx
                .update(shops)
                .set({
                  subscriptionStatus: mappedStatus,
                  polarCustomerId: sub.customerId,
                  lastWebhookEventAt: eventTimestamp,
                })
                .where(eq(shops.id, shop.id))

              if (mappedStatus === "past_due") {
                pendingPastDueEmail = { shopId: shop.id, ownerUserId: shop.ownerUserId }
              } else if (mappedStatus === "active" && previousStatus === "past_due") {
                pendingRecoveryEmail = { shopId: shop.id, ownerUserId: shop.ownerUserId }
              }
            })

            // Send billing emails AFTER commit (deferred call pattern)
            if (pendingPastDueEmail) {
              const { shopId, ownerUserId } = pendingPastDueEmail
              await sendBillingEmail(shopId, ownerUserId, {
                dedupKey: `polar-billing:payment-failed:${shopId}:${eventTimestamp.toISOString()}`,
                subject: "Payment failed",
                bodyText:
                  "We tried to charge your card for ShowUp Pro and the payment failed. Polar will retry automatically over the next few days \u2014 nothing is paused yet. To avoid losing access, update your card now.",
                ctaLabel: "Update your card",
                ctaPath: "/app/settings/billing",
              })
            }
            if (pendingRecoveryEmail) {
              const { shopId, ownerUserId } = pendingRecoveryEmail
              await sendBillingEmail(shopId, ownerUserId, {
                dedupKey: `polar-billing:payment-recovered:${shopId}:${eventTimestamp.toISOString()}`,
                subject: "Payment recovered",
                bodyText:
                  "Your payment was processed successfully and your ShowUp Pro subscription is active. Deposits, reminders, and slot recovery are running as normal \u2014 nothing to do.",
                ctaLabel: "Go to your dashboard",
                ctaPath: "/app/dashboard",
              })
            }
          },
          onSubscriptionRevoked: async (payload) => {
            const sub = payload.data
            const eventTimestamp = payload.timestamp
            // eslint-disable-next-line no-console
            console.info("[Polar] onSubscriptionRevoked", sub.id)

            // Capture shop info for deferred email after commit
            let pendingCanceledEmail: { shopId: string; ownerUserId: string } | null = null

            await db.transaction(async (tx) => {
              const inserted = await tx
                .insert(processedPolarEvents)
                .values({ id: `${payload.type}:${sub.id}:${eventTimestamp.toISOString()}` })
                .onConflictDoNothing()
                .returning()
              if (inserted.length === 0) return

              const shop = await resolveShopForWebhook(tx, {
                customerId: sub.customerId,
                externalId: sub.customer.externalId,
                eventTimestamp,
                handlerName: "onSubscriptionRevoked",
              })
              if (!shop) return

              await tx
                .update(shops)
                .set({
                  subscriptionStatus: "canceled",
                  polarCustomerId: sub.customerId,
                  lastWebhookEventAt: eventTimestamp,
                })
                .where(eq(shops.id, shop.id))

              pendingCanceledEmail = { shopId: shop.id, ownerUserId: shop.ownerUserId }
            })

            // Send "Subscription ended" email AFTER commit (deferred call pattern)
            if (pendingCanceledEmail) {
              const { shopId, ownerUserId } = pendingCanceledEmail
              await sendBillingEmail(shopId, ownerUserId, {
                dedupKey: `polar-billing:subscription-ended:${shopId}:${eventTimestamp.toISOString()}`,
                subject: "Subscription ended",
                bodyText:
                  "Your ShowUp Pro subscription is no longer active. Existing appointments will be honored \u2014 but your booking page is paused and no new bookings are coming in.\n\nYour services, policies, and customer scores are saved. Resubscribe and you\u2019re live again in under a minute.",
                ctaLabel: "Resubscribe to ShowUp Pro",
                ctaPath: "/app/billing/subscribe",
              })
            }
          },
          onSubscriptionCreated: async (payload) => {
            // eslint-disable-next-line no-console
            console.info("[Polar] onSubscriptionCreated", payload.data.id)
          },
          onSubscriptionCanceled: async (payload) => {
            // eslint-disable-next-line no-console
            console.info("[Polar] onSubscriptionCanceled", payload.data.id)
          },
          onSubscriptionUncanceled: async (payload) => {
            // eslint-disable-next-line no-console
            console.info("[Polar] onSubscriptionUncanceled", payload.data.id)
          },
        }),
      ],
    }),
  ],
})
