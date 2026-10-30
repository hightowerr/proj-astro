/**
 * Runs once per server start. Two jobs:
 *
 * 1. Fail the cold start when a required environment variable is missing, so a
 *    bad Vercel env surfaces at deploy rather than on the first request that
 *    needs the key (#97, #109). `checkEnv()` stays the only fail-closed check.
 * 2. Initialize Sentry error tracking (#145), guarded on the DSN so a missing
 *    key never crashes the boot — error tracking is fail-open.
 */
import * as Sentry from "@sentry/nextjs"
import { scrubEvent } from "@/lib/error-scrub"

function initSentry() {
  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN
  if (!dsn) return // fail-open: no DSN, no tracking, no crash
  Sentry.init({
    dsn,
    tracesSampleRate: 0, // errors only — stays inside the free tier
    beforeSend: (event) => {
      scrubEvent(event)
      return event
    },
    environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV,
  })
}

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkEnv } = await import("@/lib/env")
    checkEnv()
    initSentry()
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    initSentry()
  }
}

export const onRequestError = Sentry.captureRequestError
