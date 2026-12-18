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

// JSM audit B3: a mock switch must never be active in real production, and
// Vercel Preview (NODE_ENV=production, TWILIO_TEST_MODE set) must still boot.
describe("production mock-switch guard", () => {
  const FULL = {
    POSTGRES_URL: "postgres://test",
    BETTER_AUTH_SECRET: "auth_secret",
    STRIPE_SECRET_KEY: "sk_test",
    STRIPE_WEBHOOK_SECRET: "whsec_test",
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test",
    TWILIO_ACCOUNT_SID: "AC_test",
    TWILIO_AUTH_TOKEN: "tok_test",
    TWILIO_PHONE_NUMBER: "+15550001111",
    RESEND_API_KEY: "re_test",
    EMAIL_FROM_ADDRESS: "noreply@example.com",
    STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_connect_test",
    MANAGE_TOKEN_SECRET: "manage_token_secret_at_least_32_chars",
    // UC-10: required in production by checkEnv.
    STRIPE_PRICE_ID_MONTHLY: "price_test_monthly",
    STRIPE_PRICE_ID_ANNUAL: "price_test_annual",
  }
  const FLAGS = ["STRIPE_MOCKED", "PLAYWRIGHT", "TWILIO_TEST_MODE"]

  function stubAll(vars: Record<string, string | undefined>) {
    for (const key of [...Object.keys(FULL), ...FLAGS, "VERCEL_ENV", "NODE_ENV"]) {
      vi.stubEnv(key, vars[key])
    }
  }

  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each(FLAGS)("checkEnv throws in production when %s is set", async (flag) => {
    stubAll({ ...FULL, VERCEL_ENV: "production", NODE_ENV: "production", [flag]: "true" })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).toThrow(new RegExp(`${flag} must not be set in production`))
  })

  it("checkEnv passes on Vercel Preview with TWILIO_TEST_MODE set", async () => {
    stubAll({ ...FULL, VERCEL_ENV: "preview", NODE_ENV: "production", TWILIO_TEST_MODE: "true" })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).not.toThrow()
  })

  it("stripeIsMocked and the SMS switches are false in production regardless of the flags", async () => {
    stubAll({ ...FULL, VERCEL_ENV: "production", NODE_ENV: "production", STRIPE_MOCKED: "true", PLAYWRIGHT: "true", TWILIO_TEST_MODE: "true" })
    vi.resetModules()
    const { stripeIsMocked } = await import("@/lib/stripe")
    const { smsIsMocked, smsUsesTwilioTestApi } = await import("@/lib/twilio")

    expect(stripeIsMocked()).toBe(false)
    expect(smsIsMocked()).toBe(false)
    expect(smsUsesTwilioTestApi()).toBe(false)
  })

  it("the switches still work on preview and locally", async () => {
    stubAll({ ...FULL, VERCEL_ENV: "preview", NODE_ENV: "production", STRIPE_MOCKED: "true", PLAYWRIGHT: "true", TWILIO_TEST_MODE: "true" })
    vi.resetModules()
    const { stripeIsMocked } = await import("@/lib/stripe")
    const { smsIsMocked, smsUsesTwilioTestApi } = await import("@/lib/twilio")

    expect(stripeIsMocked()).toBe(true)
    expect(smsIsMocked()).toBe(true)
    expect(smsUsesTwilioTestApi()).toBe(true)
  })

  // #164 RE-VERIFY F6: both manage-token production guards must read
  // `isProductionRuntime()`, not `NODE_ENV`. Vercel Preview runs with
  // NODE_ENV=production, so a raw check refuses to boot there and refuses the
  // BETTER_AUTH_SECRET fallback, and no manage link can be built at all.
  //
  // The secret is deliberately absent here. That is the only state in which
  // either guard's predicate is reachable: with it set, both branches are dead
  // and the test cannot tell a fixed guard from a broken one.
  it("neither manage-token guard fires on Vercel Preview when MANAGE_TOKEN_SECRET is unset", async () => {
    stubAll({ ...FULL, MANAGE_TOKEN_SECRET: undefined, VERCEL_ENV: "preview", NODE_ENV: "production" })
    vi.resetModules()
    const { checkEnv } = await loadEnv()
    const { deriveManageToken } = await import("@/lib/manage-tokens")

    expect(() => checkEnv()).not.toThrow()
    expect(deriveManageToken("appointment-id")).toMatch(/^[0-9a-f]{64}$/)
  })

  it("both manage-token guards still fire on real production when MANAGE_TOKEN_SECRET is unset", async () => {
    stubAll({ ...FULL, MANAGE_TOKEN_SECRET: undefined, VERCEL_ENV: "production", NODE_ENV: "production" })
    vi.resetModules()
    const { checkEnv } = await loadEnv()
    const { deriveManageToken } = await import("@/lib/manage-tokens")

    expect(() => checkEnv()).toThrow(/MANAGE_TOKEN_SECRET is required in production/)
    expect(() => deriveManageToken("appointment-id")).toThrow(
      /MANAGE_TOKEN_SECRET is required in production/
    )
  })

  // #167 VERIFY F2: the Stripe Price guard (UC-10). Each test enters a branch
  // the fixtures above never reach, because they always set both Prices.
  it.each(["STRIPE_PRICE_ID_MONTHLY", "STRIPE_PRICE_ID_ANNUAL"])(
    "checkEnv throws on real production when %s is unset",
    async (key) => {
      stubAll({ ...FULL, [key]: undefined, VERCEL_ENV: "production", NODE_ENV: "production" })
      const { checkEnv } = await loadEnv()

      expect(() => checkEnv()).toThrow(new RegExp(`${key} is required in production`))
    }
  )

  it("checkEnv only warns on Vercel Preview when both Prices are unset", async () => {
    stubAll({
      ...FULL,
      STRIPE_PRICE_ID_MONTHLY: undefined,
      STRIPE_PRICE_ID_ANNUAL: undefined,
      VERCEL_ENV: "preview",
      NODE_ENV: "production",
    })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).not.toThrow()
  })

  it("a missing Price cannot mask the mock-switch guard (#164 F5)", async () => {
    stubAll({
      ...FULL,
      STRIPE_PRICE_ID_MONTHLY: undefined,
      STRIPE_PRICE_ID_ANNUAL: undefined,
      VERCEL_ENV: "production",
      NODE_ENV: "production",
      STRIPE_MOCKED: "true",
    })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).toThrow(/STRIPE_MOCKED must not be set in production/)
  })
})

// R9 (live-readiness A3): a non-production runtime must refuse to boot when
// POSTGRES_URL points at the production database, so a `vercel deploy` that
// lands in the env-wide Preview scope (whose POSTGRES_URL is production) cannot
// touch live customer data.
describe("production database guard (R9)", () => {
  const FULL = {
    POSTGRES_URL: "postgres://user:pw@ep-prod-endpoint.eu-west-2.aws.neon.tech/db",
    BETTER_AUTH_SECRET: "auth_secret",
    STRIPE_SECRET_KEY: "sk_test",
    STRIPE_WEBHOOK_SECRET: "whsec_test",
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test",
    TWILIO_ACCOUNT_SID: "AC_test",
    TWILIO_AUTH_TOKEN: "tok_test",
    TWILIO_PHONE_NUMBER: "+15550001111",
    RESEND_API_KEY: "re_test",
    EMAIL_FROM_ADDRESS: "noreply@example.com",
    STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_connect_test",
    MANAGE_TOKEN_SECRET: "manage_token_secret_at_least_32_chars",
    STRIPE_PRICE_ID_MONTHLY: "price_test_monthly",
    STRIPE_PRICE_ID_ANNUAL: "price_test_annual",
  }

  // Stub the mock-switch flags too (to undefined unless named), so the
  // production-runtime case cannot trip the mock-switch guard from a flag the
  // loaded .env leaves set. Mirrors the mock-switch describe block above.
  const FLAGS = ["STRIPE_MOCKED", "PLAYWRIGHT", "TWILIO_TEST_MODE"]

  function stubAll(vars: Record<string, string | undefined>) {
    for (const key of [...Object.keys(FULL), ...FLAGS, "VERCEL_ENV", "NODE_ENV", "PRODUCTION_DB_HOST"]) {
      vi.stubEnv(key, vars[key])
    }
  }

  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("refuses to boot a Preview runtime whose POSTGRES_URL is the production host", async () => {
    stubAll({
      ...FULL,
      VERCEL_ENV: "preview",
      NODE_ENV: "production",
      PRODUCTION_DB_HOST: "ep-prod-endpoint",
    })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).toThrow(/points at the production database/)
  })

  it("allows the production runtime to use the production host", async () => {
    stubAll({
      ...FULL,
      VERCEL_ENV: "production",
      NODE_ENV: "production",
      PRODUCTION_DB_HOST: "ep-prod-endpoint",
    })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).not.toThrow()
  })

  it("allows a Preview runtime on a different (test) database host", async () => {
    stubAll({
      ...FULL,
      POSTGRES_URL: "postgres://user:pw@ep-test-branch.eu-west-2.aws.neon.tech/db",
      VERCEL_ENV: "preview",
      NODE_ENV: "production",
      PRODUCTION_DB_HOST: "ep-prod-endpoint",
    })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).not.toThrow()
  })

  it("is a no-op when PRODUCTION_DB_HOST is unset (safe-by-default)", async () => {
    stubAll({
      ...FULL,
      VERCEL_ENV: "preview",
      NODE_ENV: "production",
      PRODUCTION_DB_HOST: undefined,
    })
    const { checkEnv } = await loadEnv()

    expect(() => checkEnv()).not.toThrow()
  })
})
