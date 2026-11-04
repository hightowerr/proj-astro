/**
 * Client-side Sentry init (#145). Next runs this once in the browser. Guarded
 * on the public DSN so a build without it still works. Captures unhandled
 * client errors, including on the public booking path (R1).
 */
import * as Sentry from "@sentry/nextjs"
import { scrubEvent } from "@/lib/error-scrub"

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    tracesSampleRate: 0, // errors only
    beforeSend: (event) => {
      scrubEvent(event)
      return event
    },
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  })
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart
