# V2 plan — contact page and one support address (#175)

**Implements:** specs/V2-contact-support.md. **Gate:** `shape:pending` until the owner approves.

| File | Change |
|------|--------|
| `src/lib/support.ts` | `export const SUPPORT_EMAIL = "support@showup.dev"` and `SUPPORT_REPLY_TIME = "within two working days"` |
| `src/app/contact/page.tsx` | Static page: heading, the email as a mailto link, what to write about (account, billing, a booking problem, privacy requests), reply time, link to `/privacy#11-your-rights` |
| `src/app/app/billing/processing/page.tsx` | Mailto uses `SUPPORT_EMAIL` |
| `tests/anchored/legal-pages.test.tsx` | AC-LP-07, AC-LP-08 |
