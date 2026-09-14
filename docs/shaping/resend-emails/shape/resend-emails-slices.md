# Slices: Auth Emails (resend-emails)

## Wave 1 — two slices, parallel, separate worktrees

| Slice | Specs | Files | Depends on |
|-------|-------|-------|------------|
| `auth-emails` | 02, 03, 04, 05, 06 | new `src/lib/auth-emails.ts`, new `src/lib/__tests__/auth-emails.test.ts`, modify `src/lib/auth.ts` | none |
| `stale-copy` | 07 | modify `src/app/(auth)/forgot-password/page.tsx`, `src/components/auth/forgot-password-form.tsx` | none |

The two slices do not share a file. They can merge in either order.

## Not a code slice

| Spec | Handling |
|------|----------|
| 01 domain verification | Check Resend dashboard during VERIFY. |
| 08 production env + smoke test | Human runs after deploy. Recorded as the final acceptance in VERIFY. |
| 09 no verification gate | Decision record. Done. |

## Critical path

`auth-emails` (≈30 min) → VERIFY (new session) → deploy → spec 08 smoke test.
