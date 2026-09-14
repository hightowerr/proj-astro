# Spec: Wire Password Reset to Resend

## Summary
Replace the `console.log` stub in `sendResetPassword` with a real `sendEmail()` call using the spec 02 template. A failed send is logged and the handler returns — see "Failure semantics" below for why it cannot surface an error to the user.

## Type
Code

## Prerequisites
- `02-password-reset-email-template` — copy + markup
- `04-e2e-test-guards` — folded in below (guard is the first statement)

## Changes

**File:** `src/lib/auth.ts`

1. `sendEmail` is **already imported** (used by the Polar billing email) — no import change.
2. Replace the `sendResetPassword` handler body (currently ~lines 249–253, inside `emailAndPassword`):

```ts
sendResetPassword: async ({ user, url }) => {
  if (isPlaywrightE2E) {
    // eslint-disable-next-line no-console
    console.log(`\n${"=".repeat(60)}\nPASSWORD RESET REQUEST\nUser: ${user.email}\nReset URL: ${url}\n${"=".repeat(60)}\n`)
    return
  }

  const firstName = (user.name ?? "").split(" ")[0] || "there"
  const html = `...` // spec 02 markup (or renderTransactionalEmail(...))
  const text = `...` // spec 02 plain text

  const result = await sendEmail({
    to: user.email,
    subject: "Reset your ShowUp password",
    html,
    text,
  })

  if (!result.success) {
    console.error("[auth-email] password reset send failed", { email: user.email, error: result.error })
  }
},
```

**Failure semantics (corrected 2026-09-14):** the original spec said "throw on failure so the user sees an error". That does not work. better-auth 1.4.18 calls `sendResetPassword` through `runInBackgroundOrAwait` (`node_modules/better-auth/dist/context/create-context.mjs:185–195`), which catches any rejection, logs it, and lets `/request-password-reset` return `200 { status: true }` unconditionally (`dist/api/routes/password.mjs:72–80`). A throw never reaches the HTTP layer — it only produces a second log line. The send is therefore best-effort, the same as verification (spec 06). Surfacing a send failure would require a custom endpoint that calls `sendEmail` directly and returns its own error; that reintroduces a response-shape difference between existing and non-existent emails (enumeration), so it is deliberately not done. Note also that better-auth persists the reset token *before* calling the handler, so a failed send leaves a valid, unguessable, single-use token for its 1h TTL.

**Timing (added 2026-09-14):** with the default (awaiting) `runInBackgroundOrAwait`, the existing-account path waits on the Resend round-trip before responding and the non-existent path does not — a timing side channel that the identical response body does not cover. `auth.ts` sets `advanced.backgroundTasks.handler` to `runAfterResponse` (`src/lib/background-tasks.ts`, Next `after()`), so the send runs after the response on both paths. Rate limiting (5/60 s) remains the primary guard.

3. Keep `revokeSessionsOnPasswordReset: true` and the `/request-password-reset` rate-limit rule as they are — both already exist.
4. Remove the now-false comment `// Log password reset URL to terminal (no email integration yet)`.

## Files Changed
| File | Change |
|------|--------|
| `src/lib/auth.ts` | Replace `sendResetPassword` handler body |

## Tests
- Unit: mock `sendEmail`, assert it is called with `to: user.email` and the subject; assert the handler resolves and logs `[auth-email] password reset send failed` when `success: false`; assert it is **not** called when `PLAYWRIGHT=true`.
- Pattern: same as `src/lib/__tests__/email.test.ts`.

## Acceptance
- Requesting a reset sends a real email via Resend (dev: `onboarding@resend.dev`, prod: `noreply@showup.dev`)
- Email contains ShowUp-branded HTML with CTA linking to `/reset-password?token=...`
- Plain text fallback included
- On Resend failure the handler logs `[auth-email] password reset send failed` and resolves (the user still sees the generic "check your inbox" message — better-auth returns 200 regardless; see Failure semantics)
- `PLAYWRIGHT=true` still logs to console only
- `pnpm check` clean

## Effort
15 min

## Refresh note (2026-09-13)
Line refs updated (53–57 → ~249–253); import already present; subject re-branded; `firstName` greeting added to match the billing email; error log added. Spec 04 guard folded in.

## Implemented (2026-09-13) — Shape B
The send logic lives in `src/lib/auth-emails.ts` as `sendPasswordResetEmail()`, not inline in `auth.ts`. The `auth.ts` handler is a one-line delegation. See `shape/resend-emails-shape.md` and `docs/signals/drift/resend-emails-wave-1.md` (D1, EVOLUTION).

