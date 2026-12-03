import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// `register()` runs once per server start and must fail the boot when a
// hard-required key is missing (#109). Every key is stubbed explicitly so the
// tests do not depend on the contents of a local `.env`.
const REQUIRED = {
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
  POLAR_ACCESS_TOKEN: "polar_test",
  STRIPE_CONNECT_WEBHOOK_SECRET: "whsec_connect_test",
  POLAR_WEBHOOK_SECRET: "polar_whsec_test",
  MANAGE_TOKEN_SECRET: "manage_token_secret_at_least_32_chars",
  // UC-10: required in production by checkEnv.
  STRIPE_PRICE_ID_MONTHLY: "price_test_monthly",
  STRIPE_PRICE_ID_ANNUAL: "price_test_annual",
}
const OPTIONAL = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_REDIRECT_URI",
  "CALENDAR_ENCRYPTION_KEY",
  "BLOB_READ_WRITE_TOKEN",
  "TWILIO_TEST_MODE",
]

// Unset keys must be undefined, as on Vercel — an empty string is a value.
function stubEnv(vars: Record<string, string | undefined>) {
  for (const key of [...Object.keys(REQUIRED), ...OPTIONAL, "NEXT_RUNTIME", "NODE_ENV", "VERCEL_ENV"]) {
    vi.stubEnv(key, vars[key])
  }
}

async function loadInstrumentation() {
  vi.resetModules()
  return await import("@/instrumentation")
}

/** Return the first argument of the n-th call on a console spy (0-based). */
function warnLine(n: number): string {
  const call = vi.mocked(console.warn).mock.calls[n]
  if (!call) throw new Error(`console.warn call ${n} not found`)
  return String(call[0])
}

describe("instrumentation register()", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.doUnmock("@/lib/env")
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it("calls checkEnv once on the Node runtime with a full env", async () => {
    stubEnv({ ...REQUIRED, NEXT_RUNTIME: "nodejs", NODE_ENV: "test" })
    const checkEnv = vi.fn()
    vi.doMock("@/lib/env", () => ({ checkEnv }))
    const { register } = await loadInstrumentation()

    await expect(register()).resolves.toBeUndefined()
    expect(checkEnv).toHaveBeenCalledTimes(1)
  })

  it("rejects with the missing variable's name when POSTGRES_URL is unset", async () => {
    stubEnv({ ...REQUIRED, POSTGRES_URL: undefined, NEXT_RUNTIME: "nodejs", NODE_ENV: "test" })
    const { register } = await loadInstrumentation()

    await expect(register()).rejects.toThrow(/POSTGRES_URL is required/)
  })

  it("does nothing on the edge runtime", async () => {
    stubEnv({ NEXT_RUNTIME: "edge", NODE_ENV: "test" })
    const checkEnv = vi.fn()
    vi.doMock("@/lib/env", () => ({ checkEnv }))
    const { register } = await loadInstrumentation()

    await expect(register()).resolves.toBeUndefined()
    expect(checkEnv).not.toHaveBeenCalled()
  })

  it("logs an [env] warning in production when Google OAuth is not configured", async () => {
    stubEnv({ ...REQUIRED, NEXT_RUNTIME: "nodejs", NODE_ENV: "production" })
    const { register } = await loadInstrumentation()

    await expect(register()).resolves.toBeUndefined()
    expect(console.warn).toHaveBeenCalled()
    expect(warnLine(0)).toMatch(/^\[env\]/)
    const lines = vi.mocked(console.warn).mock.calls.map((c) => String(c[0]))
    expect(lines.some((l) => l.startsWith("[env]") && l.includes("Google OAuth"))).toBe(true)
  })
})
