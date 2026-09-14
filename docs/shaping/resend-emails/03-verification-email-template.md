# Spec: Verification Email Template

## Summary
HTML + plain text email for the verification link sent on signup. Same layout as spec 02, different copy.

## Type
Template / Design

## Prerequisites
None

## Design Brief

### Pattern Reference
Identical to `02-password-reset-email-template.md` — the Polar billing email in `src/lib/auth.ts`. If the `renderTransactionalEmail` helper from spec 02 is extracted, use it.

### Email Content (matches the prototype)
- **Subject:** `Verify your ShowUp email`
- **Heading (h1):** `Verify your email address`
- **Greeting:** `Hi ${firstName},`
- **Body:** `Thanks for signing up for ShowUp. Click the button below to confirm this is your email address.`
- **CTA button:** `Verify email →` (links to `${url}`)
- **Fallback text:** `Or copy this link into your browser: ${url}`
- **Expiry note:** `This link expires in 1 hour.` (better-auth default `emailVerification.expiresIn` = 3600 s; the old spec said 24 hours, which the config does not provide — either keep 1 hour or set `expiresIn: 60 * 60 * 24` in `auth.ts` and say 24 hours. Default to 1 hour; verification is not gated (spec 09) so a short window costs nothing.)
- **Footer:** `If you didn't create a ShowUp account, you can ignore this email.`
- **Sign-off:** `— ShowUp`
- **Footnote (`em-foot`):** `This is an account-security message from ShowUp. Please don't reply to this email.`
- **Brand line:** `SHOWUP · Stop losing money to no-shows.`

### Plain Text Fallback
```
Verify your email address

Hi ${firstName},

Thanks for signing up for ShowUp. Confirm this is your email address:

${url}

This link expires in 1 hour.

If you didn't create a ShowUp account, you can ignore this email.

— ShowUp

This is an account-security message from ShowUp. Please don't reply to this email.
```

## Files Changed
None yet — template is consumed by `06-wire-email-verification`

## Design Reference — SOURCE OF TRUTH
**`design/Verification Email (standalone).html`** (added 2026-09-13; rendered and checked — copy matches this spec). Placeholders `{{firstName}}`, `{{url}}`. Same layout as the password reset prototype.

## Effort
5 min (code — copy variant of spec 02)

## Refresh note (2026-09-13)
Re-branded Astro → ShowUp; fixed "a Astro account" grammar; expiry corrected from 24 h to the actual 1 h default.

## Follow-up (#101, 2026-09-13)
The prototype keeps the plain "Verify your email address" framing; #101 may later re-cut it as the registration confirmation. This is the only email guaranteed to fire at signup and there is no verification gate (spec 09), so it doubles as the registration confirmation. When implementing, consider leading with "Welcome to ShowUp — your account is ready" and putting the verify CTA second, so signup sends exactly one email. The day-1 drip still does "how to get started". Not required for #100; decision belongs to #101.
