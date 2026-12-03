import { isPlaywrightE2E } from "./e2e"
import { sendEmail } from "./email"
import { escapeHtml } from "./html"

/**
 * Link lifetimes. `auth.ts` passes these to better-auth
 * (`resetPasswordTokenExpiresIn`, `emailVerification.expiresIn`) and the
 * emails derive their "expires in" copy from the same numbers, so the two
 * cannot drift.
 */
export const RESET_LINK_TTL_SECONDS = 60 * 60
export const VERIFICATION_LINK_TTL_SECONDS = 60 * 60

/** "This link expires in 1 hour." / "… 2 hours." / "… 15 minutes." */
export function expiryNote(ttlSeconds: number): string {
  const unit = ttlSeconds % 3600 === 0 ? "hour" : "minute"
  const n = unit === "hour" ? ttlSeconds / 3600 : Math.round(ttlSeconds / 60)
  return `This link expires in ${n} ${unit}${n === 1 ? "" : "s"}.`
}

export interface AuthEmailUser {
  email: string
  name?: string | null
}

export interface AuthEmailInput {
  user: AuthEmailUser
  url: string
}

export interface RenderAuthEmailInput {
  heading: string
  firstName: string
  /** Body paragraphs, plain text — the builder escapes them. */
  paragraphs: string[]
  ctaLabel: string
  ctaUrl: string
  /**
   * A second, lower-priority action rendered under the primary CTA. The welcome
   * email uses it for the verification link, which is optional because there is
   * no verification gate (`docs/shaping/resend-emails/09-no-verification-gate.md`).
   */
  secondaryLink?: { label: string; url: string }
  expiryNote: string
  footer: string
  footnote: string
}

const TEXT_STYLE = "font-size:15.5px;line-height:1.65;color:#111827"
const MUTED_STYLE = "font-size:13px;line-height:1.55;color:#737780"

/**
 * Render the HTML for a ShowUp account-security email (password reset,
 * verification). Layout follows the billing email in `billing-emails.ts` and the
 * design prototypes under `docs/shaping/resend-emails/design/`. Plain text is
 * built by each sender from its spec, not here.
 */
export function renderAuthEmail(input: RenderAuthEmailInput): string {
  const firstNameHtml = escapeHtml(input.firstName)
  // Attribute-escape the URL like every other field: better-auth's URLs carry a
  // raw `&` between query params, and entity-encoding never breaks an href.
  const ctaUrlHtml = escapeHtml(input.ctaUrl)
  const paragraphsHtml = input.paragraphs
    .map((p) => `<p class="em-text" style="${TEXT_STYLE}">${escapeHtml(p)}</p>`)
    .join("\n    ")
  const secondaryHtml = input.secondaryLink
    ? `<p class="em-muted" style="${MUTED_STYLE};margin:0 0 6px">${escapeHtml(input.secondaryLink.label)}</p>
    <p style="margin:0 0 24px"><a href="${escapeHtml(input.secondaryLink.url)}" class="em-muted" style="font-size:12px;line-height:1.6;color:#737780;text-decoration:underline;word-break:break-all">${escapeHtml(input.secondaryLink.url)}</a></p>`
    : ""

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    @media (prefers-color-scheme: dark) {
      .em-body  { background-color: #0f1117 !important; }
      .em-wrap  { background-color: #0f1117 !important; }
      .em-logo  { color: #e8eaf0 !important; }
      .em-text  { color: #e8eaf0 !important; }
      .em-muted { color: #9ca3af !important; }
      .em-foot  { color: #6b7280 !important; }
      .em-hr    { border-top-color: #2d3748 !important; }
    }
    [data-ogsc] .em-body  { background-color: #0f1117 !important; }
    [data-ogsc] .em-wrap  { background-color: #0f1117 !important; }
    [data-ogsc] .em-logo  { color: #e8eaf0 !important; }
    [data-ogsc] .em-text  { color: #e8eaf0 !important; }
    [data-ogsc] .em-muted { color: #9ca3af !important; }
    [data-ogsc] .em-foot  { color: #6b7280 !important; }
    [data-ogsc] .em-hr    { border-top-color: #2d3748 !important; }
    @media (max-width: 600px) {
      .em-wrap { padding: 28px 24px !important; }
      .em-cta  { display: block !important; text-align: center !important; box-sizing: border-box !important; width: 100% !important; padding-left: 16px !important; padding-right: 16px !important; }
    }
  </style>
</head>
<body class="em-body" style="margin:0;padding:16px 0;background-color:#ffffff">
  <div class="em-wrap" style="max-width:600px;margin:0 auto;padding:44px 56px;font-family:system-ui,sans-serif;background-color:#ffffff">
    <div style="margin-bottom:36px">
      <span class="em-logo" style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#001e40">ShowUp</span>
    </div>
    <h1 class="em-text" style="font-size:24px;font-weight:800;line-height:1.25;color:#001e40;margin:0 0 18px">${escapeHtml(input.heading)}</h1>
    <p class="em-text" style="${TEXT_STYLE}">Hi ${firstNameHtml},</p>
    ${paragraphsHtml}
    <div style="text-align:center;margin:32px 0">
      <a href="${ctaUrlHtml}" class="em-cta" style="display:inline-block;padding:14px 36px;background:#001e40;color:#fff;text-decoration:none;border-radius:12px;font-size:15.5px;font-weight:700;min-height:50px">${escapeHtml(input.ctaLabel)} &rarr;</a>
    </div>
    <p class="em-muted" style="${MUTED_STYLE};margin:0 0 6px">Or copy this link into your browser:</p>
    <p style="margin:0 0 24px"><a href="${ctaUrlHtml}" class="em-muted" style="font-size:12px;line-height:1.6;color:#737780;text-decoration:underline;word-break:break-all">${ctaUrlHtml}</a></p>
    ${secondaryHtml}
    <p class="em-muted" style="${MUTED_STYLE}">${escapeHtml(input.expiryNote)}</p>
    <p class="em-text" style="${TEXT_STYLE}">${escapeHtml(input.footer)}</p>
    <p class="em-text" style="${TEXT_STYLE}">&mdash; ShowUp</p>
    <hr class="em-hr" style="border:none;border-top:1px solid #e5e7eb;margin:32px 0">
    <p class="em-foot" style="font-size:11.5px;color:#737780;line-height:1.6">${escapeHtml(input.footnote)}</p>
    <p style="font-size:11.5px;color:#737780;margin:0;padding:16px 0 0"><span style="font-weight:800;letter-spacing:.14em;text-transform:uppercase">SHOWUP</span><span style="padding:0 7px">&middot;</span>Stop losing money to no-shows.</p>
  </div>
</body>
</html>`

  return html
}

function firstNameOf(user: AuthEmailUser): string {
  return (user.name ?? "").split(" ")[0] || "there"
}

function logE2EBanner(title: string, urlLabel: string, input: AuthEmailInput): void {
  // eslint-disable-next-line no-console
  console.log(`\n${"=".repeat(60)}\n${title}\nUser: ${input.user.email}\n${urlLabel}: ${input.url}\n${"=".repeat(60)}\n`)
}

const FOOTNOTE = "This is an account-security message from ShowUp. Please don't reply to this email."
const RESET_EXPIRY_NOTE = expiryNote(RESET_LINK_TTL_SECONDS)
const VERIFICATION_EXPIRY_NOTE = expiryNote(VERIFICATION_LINK_TTL_SECONDS)

/**
 * Password reset email (spec 02). Best-effort: better-auth wraps this
 * callback in `runInBackgroundOrAwait`, which catches and logs any rejection
 * and returns `200 { status: true }` regardless — so a throw here can never
 * reach the user. We log with the `[auth-email]` prefix and return; surfacing
 * a send failure to the user would need a custom endpoint (see spec 05).
 */
export async function sendPasswordResetEmail(input: AuthEmailInput): Promise<void> {
  if (isPlaywrightE2E) {
    logE2EBanner("PASSWORD RESET REQUEST", "Reset URL", input)
    return
  }

  const firstName = firstNameOf(input.user)
  const html = renderAuthEmail({
    heading: "Reset your password",
    firstName,
    paragraphs: [
      "You asked to reset the password for your ShowUp account. Click the button below to choose a new one.",
    ],
    ctaLabel: "Reset password",
    ctaUrl: input.url,
    expiryNote: RESET_EXPIRY_NOTE,
    footer: "If you didn't ask for this, you can ignore this email. Your password won't change.",
    footnote: FOOTNOTE,
  })
  const text = [
    "Reset your password",
    `Hi ${firstName},`,
    "You asked to reset the password for your ShowUp account.",
    `Reset your password: ${input.url}`,
    RESET_EXPIRY_NOTE,
    "If you didn't ask for this, you can ignore this email. Your password won't change.",
    "— ShowUp",
    FOOTNOTE,
  ].join("\n\n")

  const result = await sendEmail({
    to: input.user.email,
    subject: "Reset your ShowUp password",
    html,
    text,
  })

  if (!result.success) {
    console.error("[auth-email] password reset send failed", {
      email: input.user.email,
      error: result.error,
    })
  }
}

/**
 * Email verification (spec 03). Best-effort: verification is not gated, so a
 * failed send is logged and never blocks signup.
 */
export async function sendVerificationEmail(input: AuthEmailInput): Promise<void> {
  if (isPlaywrightE2E) {
    logE2EBanner("EMAIL VERIFICATION", "Verification URL", input)
    return
  }

  const firstName = firstNameOf(input.user)
  const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/app/dashboard`
  const html = renderAuthEmail({
    heading: "Welcome to ShowUp",
    firstName,
    paragraphs: [
      "Your account is ready. ShowUp helps you stop losing money to no-shows by collecting deposits and holding customers to their bookings.",
      "To start taking bookings: connect Stripe so you can collect deposits, add your services, then share your booking link.",
    ],
    ctaLabel: "Open your dashboard",
    ctaUrl: dashboardUrl,
    secondaryLink: {
      label: "Please also confirm your email address:",
      url: input.url,
    },
    expiryNote: VERIFICATION_EXPIRY_NOTE,
    footer: "If you didn't create a ShowUp account, you can ignore this email.",
    footnote: FOOTNOTE,
  })
  const text = [
    "Welcome to ShowUp",
    `Hi ${firstName},`,
    "Your account is ready. ShowUp helps you stop losing money to no-shows by collecting deposits and holding customers to their bookings.",
    "To start taking bookings: connect Stripe so you can collect deposits, add your services, then share your booking link.",
    `Open your dashboard: ${dashboardUrl}`,
    `Please also confirm your email address: ${input.url}`,
    VERIFICATION_EXPIRY_NOTE,
    "If you didn't create a ShowUp account, you can ignore this email.",
    "— ShowUp",
    FOOTNOTE,
  ].join("\n\n")

  const result = await sendEmail({
    to: input.user.email,
    subject: "Welcome to ShowUp — your account is ready",
    html,
    text,
  })

  if (!result.success) {
    console.error("[auth-email] verification send failed", {
      email: input.user.email,
      error: result.error,
    })
  }
}
