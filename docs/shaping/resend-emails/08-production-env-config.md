# Spec: Production Environment Config

## Summary
**Done 2026-09-17:** production smoke test PASS (#106) — reset email delivered and completed. Confirm `EMAIL_FROM_ADDRESS` is `noreply@showup.dev` in Vercel production. (Corrected 2026-09-13: the original `ShowUp <noreply@showup.dev>` fails the zod `.email()` check in `src/lib/env.ts`; Preview already uses the same branded address, not the sandbox sender.)

## Type
Infrastructure / Config

## Prerequisites
- `01-resend-domain-verification` — domain verified
- `05` + `06` — deployed code that calls `sendEmail()` from the auth handlers

## Changes
1. Vercel → Settings → Environment Variables: check `EMAIL_FROM_ADDRESS` for **Production**. Must be a bare address: `noreply@showup.dev`. The display name comes from `EMAIL_FROM_NAME` (added 2026-09-14, defaults to `ShowUp`, so inboxes show `ShowUp <noreply@showup.dev>` without any Vercel change).
2. Preview uses the same value. Development keeps `onboarding@resend.dev` in the local `.env`.
3. Redeploy only if the value changed.

`src/env.ts` already requires both `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` (zod, lines ~49–53) — a missing value fails the build, so if production builds today, both are set. This spec is mostly a value check.

## Files Changed
None (Vercel dashboard only)

## Acceptance
- Production reset + verification emails arrive from `noreply@showup.dev`
- Development still uses the sandbox sender
- **Smoke test:** on production, request a reset for a real account and confirm the email arrives and the link completes the reset

## Effort
5 min

## Refresh note (2026-09-13)
Re-branded sender name; noted env is already enforced by `env.ts` so this is a check, not a setup; added the production smoke test as the loop's final acceptance.

## Verification (2026-09-13)
Owner confirmed Production and Preview both set to `noreply@showup.dev` (#105, closed). Display-name follow-up parked in `docs/context/current-issues.md`.
