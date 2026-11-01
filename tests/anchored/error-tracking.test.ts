// Anchored tests for error tracking (#145). Lightweight rigor: two behaviours
// are pinned — the fail-open boot (R5) and the personal-data scrub (R6). This
// file is not a `uc-<n>` criteria file, so the criteria-isolation guard does
// not scan it; it still runs under `pnpm test:anchored`.
import * as Sentry from "@sentry/nextjs"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { onRequestError, register } from "@/instrumentation"
import { checkEnv } from "@/lib/env"
import { redact, scrubEvent } from "@/lib/error-scrub"

// vitest hoists vi.mock above the imports, so these apply to the modules above.
vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  captureRequestError: vi.fn(),
  captureException: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
}))
vi.mock("@/lib/env", () => ({ checkEnv: vi.fn() }))

describe("error tracking — fail-open boot (R5)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("resolves without initializing Sentry when no DSN is set", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs")
    vi.stubEnv("SENTRY_DSN", undefined)
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", undefined)

    await expect(register()).resolves.toBeUndefined()
    expect(Sentry.init).not.toHaveBeenCalled()
    expect(checkEnv).toHaveBeenCalledTimes(1) // boot check stays fail-closed
    expect(onRequestError).toBe(Sentry.captureRequestError)
  })

  it("initializes Sentry once when the DSN is present", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs")
    vi.stubEnv("SENTRY_DSN", "https://examplekey@o0.ingest.sentry.io/1")

    await register()
    expect(Sentry.init).toHaveBeenCalledTimes(1)
  })
})

describe("error tracking — personal-data scrub (R6)", () => {
  it("redacts email and phone but keeps short numbers", () => {
    expect(redact("reach jane.doe@example.com now")).toBe("reach [email] now")
    expect(redact("call +44 7911 123456 today")).toBe("call [phone] today")
    expect(redact("E.164 +447911123456")).toBe("E.164 [phone]")
    expect(redact("slot 42 on bay 7")).toBe("slot 42 on bay 7") // < 7 digits survive
  })

  it("scrubs message, exception value, request and breadcrumbs in place", () => {
    const event = {
      message: "Booking failed for jane@example.com",
      exception: { values: [{ value: "Twilio rejected +44 7911 123456" }] },
      request: { query_string: "phone=%2B447911123456", data: "to=jane@example.com" },
      breadcrumbs: [{ message: "sent SMS to +447911123456" }, null],
    }

    scrubEvent(event)

    expect(event.message).toBe("Booking failed for [email]")
    expect(event.exception.values[0]?.value).toBe("Twilio rejected [phone]")
    expect(event.request.data).toBe("to=[email]")
    expect(event.breadcrumbs[0]?.message).toBe("sent SMS to [phone]")
    expect(JSON.stringify(event)).not.toMatch(/jane@example\.com|447911123456/)
  })

  it("scrubs nested breadcrumb data and an object request body", () => {
    // A console breadcrumb keeps the logged Error under data.arguments, and a
    // JSON request body is an object — both carry personal data below the
    // top-level string fields the shallow scrub reached.
    const loggedError = {
      message: "Twilio rejected +44 7911 123456 for jane@example.com",
      stack: "Error: Twilio rejected +44 7911 123456\n    at send (sms.ts:9)",
    }
    const body = { to: "jane@example.com", phone: "+447911123456", note: "ok" }
    const event = {
      breadcrumbs: [
        { category: "console", data: { arguments: ["Error:", loggedError] } },
        null,
      ],
      request: { data: body },
    }

    scrubEvent(event)

    expect(loggedError.message).toBe("Twilio rejected [phone] for [email]")
    expect(loggedError.stack).toBe("Error: Twilio rejected [phone]\n    at send (sms.ts:9)")
    expect(body.to).toBe("[email]")
    expect(body.phone).toBe("[phone]")
    expect(body.note).toBe("ok") // untouched
    expect(JSON.stringify(event)).not.toMatch(/jane@example\.com|447911123456/)
  })
})
