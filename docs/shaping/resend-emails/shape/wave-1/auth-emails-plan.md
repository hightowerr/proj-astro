# Slice plan: auth-emails

Specs: 02, 03, 04, 05, 06. Issue: #100. Shape: B (see `../resend-emails-shape.md`).

## Goal

Replace the two `console.log` stubs in `src/lib/auth.ts` with real sends through `sendEmail()`, built from the prototypes in `design/`.

## Files

Create:
- `src/lib/auth-emails.ts`
- `src/lib/__tests__/auth-emails.test.ts`

Modify:
- `src/lib/auth.ts` — `sendResetPassword` (≈line 249) and `sendVerificationEmail` (≈line 258) delegate to the new module. Remove the two `(no email integration yet)` comments.

Do not modify: `src/lib/email.ts`, the Polar billing email in `auth.ts`, any UI file.

## Design of `src/lib/auth-emails.ts`

```ts
export interface AuthEmailUser { email: string; name?: string | null }

export function renderAuthEmail(input: {
  heading: string
  firstName: string
  paragraphs: string[]     // body paragraphs, plain text — the builder escapes them
  ctaLabel: string
  ctaUrl: string
  expiryNote: string
  footer: string
  footnote: string
}): { html: string; text: string }

export async function sendPasswordResetEmail(input: { user: AuthEmailUser; url: string }): Promise<void>
export async function sendVerificationEmail(input: { user: AuthEmailUser; url: string }): Promise<void>
```

- `renderAuthEmail` reproduces the layout of `design/Password Reset Email (standalone).html`: the `em-*` classes, the dark-mode `<style>` block, the ShowUp text logo, h1 heading, `Hi {firstName},`, paragraphs, navy CTA, "Or copy this link into your browser:" with the URL as a link, expiry note, footer, `— ShowUp`, rule, footnote in `em-foot`, then the `SHOWUP · Stop losing money to no-shows.` line. Copy the `<style>` block and inline styles from the Polar billing email in `auth.ts` (search `[polar-billing-email]`).
- Escape `firstName` and every paragraph with `escapeHtml` from `src/lib/html.ts`. Escape `ctaUrl` too, in both the `href` and the visible link text (corrected 2026-09-14 — the original "do not escape `ctaUrl`; better-auth supplies it" left the one unescaped field in the template; better-auth's verification URL carries a raw `&` between query params, and entity-encoding a URL inside an attribute never breaks it). Plain text keeps the URL verbatim.
- `firstName` = `(user.name ?? "").split(" ")[0] || "there"`.
- E2E guard: compute `isPlaywrightE2E` in this module with the same expression as `auth.ts:14`. If true, `console.log` the same banner the stubs print today, then return.
- `sendPasswordResetEmail`: subject `Reset your ShowUp password`. Copy per spec 02. If `result.success` is false, `console.error("[auth-email] password reset send failed", {...})` and return. Do not throw (corrected 2026-09-14 — better-auth swallows it; see spec 05 "Failure semantics").
- `sendVerificationEmail`: subject `Verify your ShowUp email`. Copy per spec 03. If `result.success` is false, `console.error("[auth-email] verification send failed", {...})` and return. Do not throw.
- Plain-text `text` per the fallback blocks in specs 02 and 03.

## `auth.ts` change

```ts
import { sendPasswordResetEmail, sendVerificationEmail } from "./auth-emails"
...
sendResetPassword: async ({ user, url }) => { await sendPasswordResetEmail({ user, url }) },
...
sendVerificationEmail: async ({ user, url }) => { await sendVerificationEmail({ user, url }) },
```

Keep `revokeSessionsOnPasswordReset`, the rate-limit rules and `sendOnSignUp: !isPlaywrightE2E` unchanged.

## Tests (`src/lib/__tests__/auth-emails.test.ts`)

Follow the mocking style of `src/lib/__tests__/email.test.ts`: `vi.hoisted` + `vi.mock("@/lib/email", ...)`. Control `process.env.PLAYWRIGHT` and `NODE_ENV` per test with `vi.stubEnv`; use `vi.resetModules()` and a dynamic import so the module-level guard re-evaluates.

1. Reset: calls `sendEmail` once with `to: user.email`, subject `Reset your ShowUp password`, `html` containing the URL and `text` containing the URL.
2. Reset: greeting uses the first name; falls back to `there` when `name` is null.
3. Reset: escapes `<` in the user name.
4. Reset: resolves without throwing when `sendEmail` returns `{ success: false }`, and logs with `console.error`.
5. Reset: does not call `sendEmail` when `PLAYWRIGHT=true` and `NODE_ENV` is not production.
6. Verification: calls `sendEmail` once with subject `Verify your ShowUp email`.
7. Verification: resolves without throwing when `sendEmail` returns `{ success: false }`, and logs with `console.error`.
8. Verification: does not call `sendEmail` when `PLAYWRIGHT=true`.
9. `renderAuthEmail`: output contains the heading, the footnote and the `SHOWUP` brand line.

## Acceptance criteria

1. `sendResetPassword` in `auth.ts` calls `sendPasswordResetEmail` and contains no `console.log`.
2. `sendVerificationEmail` in `auth.ts` calls the module function and contains no `console.log`.
3. `renderAuthEmail` output contains every copy element listed in spec 02 for the reset email.
4. `renderAuthEmail` output contains every copy element listed in spec 03 for the verification email.
5. The reset send does not throw when `sendEmail` fails, and logs `[auth-email] password reset send failed`.
6. The verification send does not throw when `sendEmail` fails.
7. Neither function calls `sendEmail` when `PLAYWRIGHT=true`.
8. All nine tests pass with `pnpm vitest run src/lib/__tests__/auth-emails.test.ts`.
9. `pnpm check` passes.

## Planned divergence from specs

Specs 05 and 06 show the send code inline in `auth.ts`. This plan moves it to `auth-emails.ts` (shape B, pattern `extract-for-testability`). Record this in the drift audit as EVOLUTION, decided at SHAPE.

## Do not

- Do not run Playwright or any browser test.
- Do not send a real email.
- Do not refactor the Polar billing email.
- Do not edit spec files to match the code. Log deviations in the work-log entry.

## Drift audit note (2026-09-13)
**Resolved 2026-09-14:** `renderAuthEmail` now returns the HTML string only. Original note — `renderAuthEmail` returns a `text` body that no sender uses; each sender builds spec-exact plain text (D2, SHORTCUT). Tech debt: remove `text` from the renderer or feed it a per-email text template. Logged in `docs/context/current-issues.md`.

