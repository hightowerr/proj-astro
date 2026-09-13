# Spec: Production Environment Config

## Summary
Confirm `EMAIL_FROM_ADDRESS` is `ShowUp <noreply@showup.dev>` in Vercel production. Dev/preview keep the Resend sandbox sender.

## Type
Infrastructure / Config

## Prerequisites
- `01-resend-domain-verification` — domain verified
- `05` + `06` — deployed code that calls `sendEmail()` from the auth handlers

## Changes
1. Vercel → Settings → Environment Variables: check `EMAIL_FROM_ADDRESS` for **Production**. Set to `ShowUp <noreply@showup.dev>` if it isn't already.
2. Keep `EMAIL_FROM_ADDRESS` = `onboarding@resend.dev` for **Preview** and **Development**.
3. Redeploy only if the value changed.

`src/env.ts` already requires both `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` (zod, lines ~49–53) — a missing value fails the build, so if production builds today, both are set. This spec is mostly a value check.

## Files Changed
None (Vercel dashboard only)

## Acceptance
- Production reset + verification emails arrive from `ShowUp <noreply@showup.dev>`
- Dev/preview still use the sandbox sender
- **Smoke test:** on production, request a reset for a real account and confirm the email arrives and the link completes the reset

## Effort
5 min

## Refresh note (2026-09-13)
Re-branded sender name; noted env is already enforced by `env.ts` so this is a check, not a setup; added the production smoke test as the loop's final acceptance.
