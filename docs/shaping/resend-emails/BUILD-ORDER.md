# Build Order: Wire Auth Emails to Resend

> **Status (refreshed 2026-09-13):** Shaped 2026-07-06, never implemented. Both `sendResetPassword` and `sendVerificationEmail` in `src/lib/auth.ts` are still `console.log` stubs — a production merchant who clicks "Forgot password?" gets a success message and no email. Specs refreshed for the ShowUp rebrand (2026-07-13), the current house email template (Polar billing email), current line numbers, and the correct 1 h token expiry.
>
> | Spec | State | Note |
> |------|-------|------|
> | 01 | **check, likely done** | 5 other email types already send via Resend |
> | 02, 03 | **designed** | prototypes in `design/` (added 2026-09-13) — implement from them |
> | 04 | **folded into 05/06** | guard already exists; add it inside the handlers |
> | 05, 06, 07 | **todo — the real work** | ~30 min |
> | 08 | **check** | `env.ts` already requires the vars; verify the prod value |
> | 09 | done | decision record, no code |
>
> **Effective remaining effort:** ~30–45 min implement + separate-session VERIFY + production smoke test (spec 08).
> **Blocks:** ShowUp completion criterion "production deployment live with real merchant sign-up" (`wiki/pipeline/projects/showup.md`).

## Dependency Graph

```
01-resend-domain-verification ──────────────────────────────┐
02-password-reset-email-template ──┐                        │
03-verification-email-template ──┐ │                        │
04-e2e-test-guards ──────────┐   │ │                        │
07-stale-copy-cleanup        │   │ │                        │
09-no-verification-gate      │   │ │                        │
                             ▼   ▼ ▼                        │
                   05-wire-password-reset ──────────┐       │
                             │   ▼                  │       │
                             │ 06-wire-email-verif ─┤       │
                             │                      ▼       ▼
                             │          08-production-env-config
                             │
                             └──(shared sendEmail import)
```

---

## Phase 1 — No dependencies (all parallel)

| Spec | Description | Type | Effort | Designer? |
|------|-------------|------|--------|-----------|
| `01` | Verify `showup.dev` in Resend (DNS records) — **check first, likely already verified** | Infra | 2 min check | No |
| `02` | Password reset email template — prototype `design/Password Reset Email (standalone).html` | Code | 10 min | Done |
| `03` | Verification email template — prototype `design/Verification Email (standalone).html` | Code | 5 min | Done |
| `04` | E2E test guards — **folded into 05/06** | Code | 0 min | No |
| `07` | Fix stale "terminal" copy in forgot-password UI | Code | 5 min | No |
| `09` | Decision record: no verification gate | Doc | 0 min | No |

**Phase 1 total: ~20 min elapsed (parallel), 6 specs (2 are checks, 2 are done)**

---

## Phase 2 — Depends on Phase 1 templates + guards

| Spec | Description | Depends on | Effort | Designer? |
|------|-------------|------------|--------|-----------|
| `05` | Wire `sendResetPassword` → `sendEmail()` | `02`, `04` | 15 min | No |
| `06` | Wire `sendVerificationEmail` → `sendEmail()` | `03`, `04` | 10 min | No |

**Phase 2 total: ~15 min elapsed (parallel), 2 specs**

---

## Phase 3 — Depends on everything above + DNS verification

| Spec | Description | Depends on | Effort | Designer? |
|------|-------------|------------|--------|-----------|
| `08` | Check `EMAIL_FROM_ADDRESS` in Vercel prod + production smoke test | `01`, `05`, `06` | 5 min | No |

**Phase 3 total: ~5 min, 1 spec**

---

## Critical Path

```
02-password-reset-template (15 min)
  → 05-wire-password-reset (15 min)
    → 08-production-env-config (5 min)

Total: 35 min sequential
```

The actual bottleneck is DNS propagation for `01-resend-domain-verification` (minutes to hours), but that runs in parallel with all code work and only blocks the final deploy step (`08`).

---

## Designer Brief

### Email prototypes: 2 — DONE (2026-09-13)

| Asset | File | Status |
|-------|------|--------|
| Password reset | `design/Password Reset Email (standalone).html` | rendered + copy checked against spec 02 |
| Verification | `design/Verification Email (standalone).html` | rendered + copy checked against spec 03 |

Both are Claude Design standalone exports (JS-unpacked — serve over http to view; `file://` won't render in Playwright). Placeholders: `{{firstName}}`, `{{url}}`. Both add an h1 heading and an account-security footnote to the billing-email layout; specs 02/03 updated to match. Copy differences:

| Asset | Template | Key elements |
|-------|----------|-------------|
| Email: Password Reset | `02` | Heading "Reset your password", CTA "Reset password →", expiry note "1 hour" |
| Email: Verification | `03` | Heading "Verify your email address", CTA "Verify email →", expiry note "1 hour" (better-auth default) |

### Shared layout spec (= Polar billing email in `src/lib/auth.ts`)

- **Width:** 600px max, `44px 56px` padding (desktop), `28px 24px` (mobile)
- **Header:** "ShowUp" text logo — 22px, weight 800, `#001e40`
- **Body text:** 15.5px, line-height 1.65, `#111827`
- **CTA button:** `#001e40` bg, white text, 12px radius, `14px 36px` padding. Full-width on mobile
- **Footer:** 11.5px, `#737780`, separated by 1px `#e5e7eb` rule, then the `SHOWUP · Stop losing money to no-shows.` line
- **Dark mode:** Inverts bg to `#0f1117`, text to `#e8eaf0`, muted to `#9ca3af`

### Pages with copy-only changes (no mockup needed)

| Page | File | Change |
|------|------|--------|
| Forgot Password | `src/app/(auth)/forgot-password/page.tsx:19` | `"...to your terminal"` → `"...a reset link"` |
| Forgot Password (success) | `src/components/auth/forgot-password-form.tsx:51` | `"Check your terminal..."` → `"Check your inbox."` |

### Pages explicitly NOT changing

| Page | Why |
|------|-----|
| Dashboard / all protected routes | No verification gate (spec `09`) — no banner, no blocking UI |
| Sign up form | No change — `sendOnSignUp` already handles trigger |
| Reset password form | Already complete, reads token from URL |

---

## Total Effort Summary

| Phase | Specs | Code time | Blocked by |
|-------|-------|-----------|------------|
| 1 | 6 | ~20 min (parallel) | Nothing |
| 2 | 2 | ~15 min (parallel) | Phase 1 |
| 3 | 1 | ~5 min | Phase 2 + DNS verification |
| **Total** | **9** | **~40 min** | **Nothing (DNS almost certainly already verified)** |
