import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { SendEmailParams } from "@/lib/email"

const { sendEmailMock } = vi.hoisted(() => ({
  sendEmailMock: vi.fn(),
}))

vi.mock("@/lib/email", () => ({
  sendEmail: sendEmailMock,
}))

// The E2E guard is evaluated at module load, so every test reloads the module
// after stubbing the environment it should see.
async function loadModule(env: { PLAYWRIGHT?: string; NODE_ENV?: string } = {}) {
  vi.stubEnv("PLAYWRIGHT", env.PLAYWRIGHT ?? "")
  vi.stubEnv("NODE_ENV", env.NODE_ENV ?? "test")
  vi.resetModules()
  return await import("@/lib/auth-emails")
}

const user = { email: "jane@example.com", name: "Jane Doe" }
const url = "http://localhost:3000/reset-password?token=abc123"

/** Return the params object passed to the n-th sendEmail call (0-based). */
function sentParams(n = 0): SendEmailParams {
  const call = sendEmailMock.mock.calls[n]
  if (!call) throw new Error(`sendEmail call ${n} not found`)
  return call[0] as SendEmailParams
}

/** Return the first argument of the n-th call on a console spy (0-based). */
function loggedText(spy: { mock: { calls: unknown[][] } }, n = 0): string {
  const call = spy.mock.calls[n]
  if (!call) throw new Error(`console call ${n} not found`)
  return String(call[0])
}

describe("auth-emails", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sendEmailMock.mockResolvedValue({ success: true, messageId: "msg_1" })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  describe("sendPasswordResetEmail", () => {
    it("sends one email to the user with the reset subject and the URL in html and text", async () => {
      const { sendPasswordResetEmail } = await loadModule()

      await sendPasswordResetEmail({ user, url })

      expect(sendEmailMock).toHaveBeenCalledTimes(1)
      const call = sentParams()
      expect(call.to).toBe(user.email)
      expect(call.subject).toBe("Reset your ShowUp password")
      expect(call.html).toContain(url)
      expect(call.text).toContain(url)
    })

    it("greets by first name and falls back to 'there' when name is null", async () => {
      const { sendPasswordResetEmail } = await loadModule()

      await sendPasswordResetEmail({ user, url })
      expect(sentParams(0).html).toContain("Hi Jane,")
      expect(sentParams(0).text).toContain("Hi Jane,")

      await sendPasswordResetEmail({ user: { email: user.email, name: null }, url })
      expect(sentParams(1).html).toContain("Hi there,")
      expect(sentParams(1).text).toContain("Hi there,")
    })

    it("escapes < in the user name", async () => {
      const { sendPasswordResetEmail } = await loadModule()

      await sendPasswordResetEmail({ user: { email: user.email, name: "<script>alert(1)</script>" }, url })

      const html = sentParams(0).html
      expect(html).toContain("Hi &lt;script&gt;alert(1)&lt;/script&gt;,")
      expect(html).not.toContain("<script>")
    })

    // better-auth swallows rejections from sendResetPassword, so throwing would
    // only duplicate the log line — the send is best-effort and must resolve.
    it("resolves without throwing when sendEmail fails, and logs with console.error", async () => {
      const { sendPasswordResetEmail } = await loadModule()
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
      sendEmailMock.mockResolvedValue({ success: false, error: "Resend down" })

      await expect(sendPasswordResetEmail({ user, url })).resolves.toBeUndefined()
      expect(errorSpy).toHaveBeenCalledWith(
        "[auth-email] password reset send failed",
        expect.objectContaining({ email: user.email, error: "Resend down" }),
      )
    })

    it("does not call sendEmail when PLAYWRIGHT=true outside production", async () => {
      const { sendPasswordResetEmail } = await loadModule({ PLAYWRIGHT: "true", NODE_ENV: "development" })
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {})

      await sendPasswordResetEmail({ user, url })

      expect(sendEmailMock).not.toHaveBeenCalled()
      expect(logSpy).toHaveBeenCalledTimes(1)
      expect(loggedText(logSpy)).toContain("PASSWORD RESET REQUEST")
      expect(loggedText(logSpy)).toContain(url)
    })
  })

  describe("sendVerificationEmail", () => {
    it("sends one welcome email that still carries the verification URL", async () => {
      const { sendVerificationEmail } = await loadModule()

      await sendVerificationEmail({ user, url })

      expect(sendEmailMock).toHaveBeenCalledTimes(1)
      const call = sentParams()
      expect(call.to).toBe(user.email)
      expect(call.subject).toBe("Welcome to ShowUp — your account is ready")
      expect(call.html).toContain(url)
      expect(call.text).toContain(url)
    })

    it("resolves without throwing when sendEmail fails, and logs with console.error", async () => {
      const { sendVerificationEmail } = await loadModule()
      const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
      sendEmailMock.mockResolvedValue({ success: false, error: "Resend down" })

      await expect(sendVerificationEmail({ user, url })).resolves.toBeUndefined()
      expect(errorSpy).toHaveBeenCalledWith(
        "[auth-email] verification send failed",
        expect.objectContaining({ email: user.email, error: "Resend down" }),
      )
    })

    it("does not call sendEmail when PLAYWRIGHT=true", async () => {
      const { sendVerificationEmail } = await loadModule({ PLAYWRIGHT: "true", NODE_ENV: "development" })
      const logSpy = vi.spyOn(console, "log").mockImplementation(() => {})

      await sendVerificationEmail({ user, url })

      expect(sendEmailMock).not.toHaveBeenCalled()
      expect(logSpy).toHaveBeenCalledTimes(1)
      expect(loggedText(logSpy)).toContain("EMAIL VERIFICATION")
    })
  })

  describe("expiryNote", () => {
    it("derives the copy from the TTL and pluralises", async () => {
      const { expiryNote, RESET_LINK_TTL_SECONDS, VERIFICATION_LINK_TTL_SECONDS } = await loadModule()

      expect(expiryNote(RESET_LINK_TTL_SECONDS)).toBe("This link expires in 1 hour.")
      expect(expiryNote(VERIFICATION_LINK_TTL_SECONDS)).toBe("This link expires in 1 hour.")
      expect(expiryNote(2 * 3600)).toBe("This link expires in 2 hours.")
      expect(expiryNote(15 * 60)).toBe("This link expires in 15 minutes.")
      expect(expiryNote(60)).toBe("This link expires in 1 minute.")
    })

    it("is what both senders put in the email", async () => {
      const { sendPasswordResetEmail, sendVerificationEmail, expiryNote, RESET_LINK_TTL_SECONDS, VERIFICATION_LINK_TTL_SECONDS } =
        await loadModule()

      await sendPasswordResetEmail({ user, url })
      await sendVerificationEmail({ user, url })

      expect(sentParams(0).html).toContain(expiryNote(RESET_LINK_TTL_SECONDS))
      expect(sentParams(0).text).toContain(expiryNote(RESET_LINK_TTL_SECONDS))
      expect(sentParams(1).html).toContain(expiryNote(VERIFICATION_LINK_TTL_SECONDS))
      expect(sentParams(1).text).toContain(expiryNote(VERIFICATION_LINK_TTL_SECONDS))
    })
  })

  describe("renderAuthEmail", () => {
    it("output contains the heading, the footnote and the SHOWUP brand line", async () => {
      const { renderAuthEmail } = await loadModule()

      const html = renderAuthEmail({
        heading: "Reset your password",
        firstName: "Jane",
        paragraphs: ["First paragraph.", "Second paragraph."],
        ctaLabel: "Reset password",
        ctaUrl: url,
        expiryNote: "This link expires in 1 hour.",
        footer: "If you didn't ask for this, you can ignore this email.",
        footnote: "This is an account-security message from ShowUp. Please don't reply to this email.",
      })

      expect(html).toContain("Reset your password")
      expect(html).toContain("This is an account-security message from ShowUp. Please don&#39;t reply to this email.")
      expect(html).toContain("SHOWUP")
      expect(html).toContain("Stop losing money to no-shows.")
      expect(html).toContain("Or copy this link into your browser:")
      expect(html).toContain("This link expires in 1 hour.")
      expect(html).toContain("Reset password &rarr;")
      expect(html).toContain(`href="${url}"`)
    })

    it("attribute-escapes ctaUrl so a raw & or quote cannot break the href", async () => {
      const { renderAuthEmail } = await loadModule()
      const verifyUrl = 'http://localhost:3000/verify-email?token=abc&callbackURL=%2Fapp"x'

      const html = renderAuthEmail({
        heading: "Verify your email address",
        firstName: "Jane",
        paragraphs: ["Body."],
        ctaLabel: "Verify email",
        ctaUrl: verifyUrl,
        expiryNote: "This link expires in 1 hour.",
        footer: "Footer.",
        footnote: "Footnote.",
      })

      const escaped = "http://localhost:3000/verify-email?token=abc&amp;callbackURL=%2Fapp&quot;x"
      expect(html).toContain(`href="${escaped}"`)
      expect(html).not.toContain(`href="${verifyUrl}"`)
      expect(html.match(/href="/g)).toHaveLength(2)
    })
  })
})
