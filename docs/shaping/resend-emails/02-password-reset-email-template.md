# Spec: Password Reset Email Template

## Summary
HTML + plain text email for password reset. Uses the current house transactional template (the Polar billing email in `src/lib/auth.ts`) so all ShowUp emails look identical.

## Type
Template / Design

## Prerequisites
None

## Design Brief

### Pattern Reference
Match the **Polar billing email** in `src/lib/auth.ts` (search `[polar-billing-email]`, the `html` literal ~lines 100–147). This supersedes the older connect-reengagement pattern — it is the most recent template and already ShowUp-branded:
- `<meta name="color-scheme" content="light dark">` + `prefers-color-scheme` media query + `[data-ogsc]` Outlook fallback
- Class hooks: `em-body`, `em-wrap`, `em-logo`, `em-text`, `em-muted`, `em-foot`, `em-hr`, `em-cta`
- Logo: text-only `<span class="em-logo">ShowUp</span>`, 22px, weight 800, `#001e40`
- Body text: 15.5px, line-height 1.65, `#111827`
- CTA: `background:#001e40; color:#fff; border-radius:12px; padding:14px 36px; min-height:50px`, full-width under 600px
- Footer: 11.5px, `#737780`, above a `1px solid #e5e7eb` rule, then the `SHOWUP · Stop losing money to no-shows.` sign-off line
- Dark mode: bg `#0f1117`, text `#e8eaf0`, muted `#9ca3af`, foot `#6b7280`, rule `#2d3748`

**Recommended (evolution, not required):** extract that markup into a small `renderTransactionalEmail({ firstName, paragraphs, ctaLabel, ctaUrl, footnote })` helper in `src/lib/email.ts` and have the billing email, this template and spec 03 all call it. Avoids a third inline copy of the same 50-line HTML string.

### Email Content (matches the prototype)
- **Subject:** `Reset your ShowUp password`
- **Heading (h1):** `Reset your password`
- **Greeting:** `Hi ${firstName},` (fall back to `there` — same as billing email)
- **Body:** `You asked to reset the password for your ShowUp account. Click the button below to choose a new one.`
- **CTA button:** `Reset password →` (links to `${url}`)
- **Fallback text:** `Or copy this link into your browser: ${url}`
- **Expiry note:** `This link expires in 1 hour.` (better-auth default `resetPasswordTokenExpiresIn` = 3600 s — keep the copy and the config in step)
- **Footer:** `If you didn't ask for this, you can ignore this email. Your password won't change.`
- **Sign-off:** `— ShowUp`
- **Footnote (below rule, `em-foot`):** `This is an account-security message from ShowUp. Please don't reply to this email.` — replaces the billing email's "transactional billing notification" line
- **Brand line:** `SHOWUP · Stop losing money to no-shows.` (unchanged from billing email)

### Plain Text Fallback
```
Reset your password

Hi ${firstName},

You asked to reset the password for your ShowUp account.

Reset your password: ${url}

This link expires in 1 hour.

If you didn't ask for this, you can ignore this email. Your password won't change.

— ShowUp

This is an account-security message from ShowUp. Please don't reply to this email.
```

## Files Changed
None yet — template is consumed by `05-wire-password-reset`

## Design Reference — SOURCE OF TRUTH
**`design/Password Reset Email (standalone).html`** (added 2026-09-13, Claude Design export; rendered and checked against this spec — copy matches). Implement from the prototype, per the design-prototype-as-source-of-truth pattern. Placeholders in the prototype are `{{firstName}}` and `{{url}}`.

Lineage: the Polar billing prototypes (`docs/shaping/polar-subscription/design/emails/txn-*.html`) → the `auth.ts` billing email markup → this prototype. Same layout, `em-*` classes and dark-mode rules.

## Effort
10 min (code)

## Refresh note (2026-09-13)
Re-branded Astro → ShowUp (rebrand landed 2026-07-13, after this spec was written). Pattern reference moved from connect-reengagement to the Polar billing email. Later the same day: design prototype added under `design/` and made the source of truth; heading and account-security footnote folded into the copy spec from it.
