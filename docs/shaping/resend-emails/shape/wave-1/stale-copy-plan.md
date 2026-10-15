# Slice plan: stale-copy

Spec: 07. Issue: #100.

## Goal

Remove the "terminal" copy from the forgot-password flow.

## Files

Modify:
- `src/app/(auth)/forgot-password/page.tsx` — line 19, `formSubtitle` prop.
- `src/components/auth/forgot-password-form.tsx` — line 50–51, success paragraph.

Do not modify any other file.

## Changes

1. `formSubtitle`: replace `"Enter your email and we'll send a reset link to your terminal."` with `"Enter your email and we'll send you a reset link."`
2. Success paragraph: replace `"If an account exists with that email, a password reset link has been sent. Check your terminal for the reset URL."` with `"If an account exists with that email, we've sent a password reset link. Check your inbox."`

Preserve the file's line endings (check for CRLF before saving).

## Acceptance criteria

1. `grep -rn -i "terminal" src/app/\(auth\) src/components/auth` returns nothing.
2. The forgot-password page subtitle reads "Enter your email and we'll send you a reset link."
3. The success state reads "If an account exists with that email, we've sent a password reset link. Check your inbox."
4. `pnpm check` passes.

## Do not

- Do not change layout, classes or any other string.
- Do not run Playwright.
