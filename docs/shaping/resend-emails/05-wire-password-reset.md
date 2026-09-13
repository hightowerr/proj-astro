# Spec: Wire Password Reset to Resend

## Summary
Replace the `console.log` stub in `sendResetPassword` with a real `sendEmail()` call using the spec 02 template. Throw on failure so the user sees an error and can retry, instead of a false "link sent" message.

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
    throw new Error(result.error || "Failed to send password reset email")
  }
},
```

3. Keep `revokeSessionsOnPasswordReset: true` and the `/request-password-reset` rate-limit rule as they are — both already exist.
4. Remove the now-false comment `// Log password reset URL to terminal (no email integration yet)`.

## Files Changed
| File | Change |
|------|--------|
| `src/lib/auth.ts` | Replace `sendResetPassword` handler body |

## Tests
- Unit: mock `sendEmail`, assert it is called with `to: user.email` and the subject; assert the handler throws when `success: false`; assert it is **not** called when `PLAYWRIGHT=true`.
- Pattern: same as `src/lib/__tests__/email.test.ts`.

## Acceptance
- Requesting a reset sends a real email via Resend (dev: `onboarding@resend.dev`, prod: `noreply@showup.dev`)
- Email contains ShowUp-branded HTML with CTA linking to `/reset-password?token=...`
- Plain text fallback included
- On Resend failure the user sees an error, not a silent success
- `PLAYWRIGHT=true` still logs to console only
- `pnpm check` clean

## Effort
15 min

## Refresh note (2026-09-13)
Line refs updated (53–57 → ~249–253); import already present; subject re-branded; `firstName` greeting added to match the billing email; error log added. Spec 04 guard folded in.

## Implemented (2026-09-13) — Shape B
The send logic lives in `src/lib/auth-emails.ts` as `sendPasswordResetEmail()`, not inline in `auth.ts`. The `auth.ts` handler is a one-line delegation. See `shape/resend-emails-shape.md` and `docs/signals/drift/resend-emails-wave-1.md` (D1, EVOLUTION).

