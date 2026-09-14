/**
 * True when the Playwright E2E suite is driving a non-production server
 * (`playwright.config.ts` sets `PLAYWRIGHT=true`). Auth-side effects that
 * would leave the sandbox — real emails, rate limiting, verification on
 * sign-up — switch to console banners or off.
 *
 * `twilio.ts` and `stripe.ts` keep their own guards: they also short-circuit
 * under `NODE_ENV=test`, which this one deliberately does not (unit tests for
 * the auth emails stub `PLAYWRIGHT` explicitly).
 */
export const isPlaywrightE2E =
  process.env.PLAYWRIGHT === "true" && process.env.NODE_ENV !== "production"
