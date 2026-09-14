# Spec: Wire Email Verification to Resend

## Summary
Replace the `console.log` stub in `sendVerificationEmail` with a real `sendEmail()` call using the spec 03 template. Throw on failure.

## Type
Code

## Prerequisites
- `03-verification-email-template` — copy + markup
- `04-e2e-test-guards` — folded in below
- `05-wire-password-reset` — do first so the helper (if extracted) exists; not a hard dependency

## Changes

**File:** `src/lib/auth.ts`

Replace the `sendVerificationEmail` handler body (currently ~lines 258–262, inside `emailVerification`):

```ts
sendVerificationEmail: async ({ user, url }) => {
  if (isPlaywrightE2E) {
    // eslint-disable-next-line no-console
    console.log(`\n${"=".repeat(60)}\nEMAIL VERIFICATION\nUser: ${user.email}\nVerification URL: ${url}\n${"=".repeat(60)}\n`)
    return
  }

  const firstName = (user.name ?? "").split(" ")[0] || "there"
  const html = `...` // spec 03 markup
  const text = `...` // spec 03 plain text

  const result = await sendEmail({
    to: user.email,
    subject: "Verify your ShowUp email",
    html,
    text,
  })

  if (!result.success) {
    console.error("[auth-email] verification send failed", { email: user.email, error: result.error })
    throw new Error(result.error || "Failed to send verification email")
  }
},
```

Keep `sendOnSignUp: !isPlaywrightE2E` unchanged. Remove the stale `(no email integration yet)` comment.

**Signup failure semantics (check during implementation):** with `sendOnSignUp: true`, better-auth calls this handler *after* the user row is created. A throw here surfaces an error on the signup form but the account already exists. Given spec 09 (no verification gate), decide one of:
- (a) throw — user sees an error and can log in anyway; or
- (b) log and swallow — signup always succeeds, verification is best-effort.

Default to **(b)**. (Originally password reset kept the throw "because the user genuinely needs that email" — corrected 2026-09-14: better-auth swallows the throw via `runInBackgroundOrAwait`, so option (a) is not actually available for either handler. Both are best-effort; see spec 05 "Failure semantics".)

## Files Changed
| File | Change |
|------|--------|
| `src/lib/auth.ts` | Replace `sendVerificationEmail` handler body |

## Tests
Same shape as spec 05: mock `sendEmail`, assert call, assert E2E no-call, assert failure behaviour matches the chosen semantics.

## Acceptance
- Signing up sends a verification email via Resend
- ShowUp-branded HTML with CTA linking to the verification URL; plain text fallback
- Failure handling matches the decision above and is logged
- `PLAYWRIGHT=true` still logs to console only
- `pnpm check` clean

## Effort
10 min

## Refresh note (2026-09-13)
Line refs updated (62–66 → ~258–262); subject re-branded; failure-semantics decision added — the original spec's unconditional throw conflicts with spec 09's "verification is best-effort" position.

## Implemented (2026-09-13) — Shape B
The send logic lives in `src/lib/auth-emails.ts` as `sendVerificationEmail()`, not inline in `auth.ts`. The `auth.ts` handler is a one-line delegation. See `shape/resend-emails-shape.md` and `docs/signals/drift/resend-emails-wave-1.md` (D1, EVOLUTION).

