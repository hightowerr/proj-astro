import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// Each slice must validate only its own keys (#99). The scenario that took
// production down (#97): Twilio fully configured, Resend keys absent.
const TWILIO = {
  TWILIO_ACCOUNT_SID: "AC_test",
  TWILIO_AUTH_TOKEN: "tok_test",
  TWILIO_PHONE_NUMBER: "+15550001111",
}
const EMAIL = {
  RESEND_API_KEY: "re_test",
  EMAIL_FROM_ADDRESS: "noreply@example.com",
}

// Unset keys must be undefined, as on Vercel — an empty string is a value
// and `.min(1)` rightly rejects it.
function stubEnv(vars: Record<string, string>) {
  for (const key of [...Object.keys(TWILIO), ...Object.keys(EMAIL), "STRIPE_CONNECT_WEBHOOK_SECRET", "EMAIL_FROM_NAME"]) {
    vi.stubEnv(key, vars[key])
  }
}

async function loadEnv() {
  vi.resetModules()
  return await import("@/lib/env")
}

describe("per-feature env slices", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("getTwilioEnv succeeds when Resend keys are absent (the #97 shape)", async () => {
    stubEnv({ ...TWILIO })
    const { getTwilioEnv } = await loadEnv()

    expect(getTwilioEnv()).toMatchObject(TWILIO)
  })

  it("getEmailEnv throws only for its own keys, and names the feature", async () => {
    stubEnv({ ...TWILIO })
    const { getEmailEnv } = await loadEnv()

    expect(() => getEmailEnv()).toThrow("[email] Invalid environment variables")
    expect(console.error).toHaveBeenCalledWith(
      "[email] Invalid environment variables:",
      expect.objectContaining({ RESEND_API_KEY: expect.anything(), EMAIL_FROM_ADDRESS: expect.anything() }),
    )
  })

  it("getEmailEnv succeeds when Twilio keys are absent and defaults the display name", async () => {
    stubEnv({ ...EMAIL })
    const { getEmailEnv } = await loadEnv()

    expect(getEmailEnv()).toEqual({ ...EMAIL, EMAIL_FROM_NAME: "ShowUp" })
  })

  it("getStripeConnectEnv does not throw when the secret is unset (optional; route returns 500 itself)", async () => {
    stubEnv({})
    const { getStripeConnectEnv } = await loadEnv()

    expect(getStripeConnectEnv().STRIPE_CONNECT_WEBHOOK_SECRET).toBeUndefined()
  })

  it("getStripeConnectEnv ignores missing email and twilio keys", async () => {
    stubEnv({ STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_test" })
    const { getStripeConnectEnv } = await loadEnv()

    expect(getStripeConnectEnv().STRIPE_CONNECT_WEBHOOK_SECRET).toBe("whsec_test")
  })
})
