import { Redis } from "@upstash/redis"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import {
  RESET_LINK_TTL_SECONDS,
  VERIFICATION_LINK_TTL_SECONDS,
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./auth-emails"
import { getTrustedAuthOrigins } from "./auth-origins"
import { runAfterResponse } from "./background-tasks"
import { db } from "./db"
import { isPlaywrightE2E } from "./e2e"

const trustedOrigins = getTrustedAuthOrigins()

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
})
