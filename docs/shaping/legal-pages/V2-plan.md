# V2 plan — contact page and one support address (#175)

**Implements:** specs/V2-contact-support.md. **Gate:** `shape:pending` until the owner approves.

| File | Change |
|------|--------|
| `src/lib/support.ts` | `export const SUPPORT_EMAIL = "support@showup.dev"` and `SUPPORT_REPLY_TIME = "within two working days"` |
| `src/app/contact/page.tsx` | Static page: heading, the email as a mailto link, what to write about (account, billing, a booking problem, privacy requests), reply time, link to `/privacy#11-your-rights` |
| `src/app/app/billing/processing/page.tsx` | Mailto uses `SUPPORT_EMAIL` |
| `src/app/contact/page.tsx` (anchor) | Build the rights link with the same `slugifyHeading` the renderer uses, never a hand-typed id (gate review I4) |
| `tests/anchored/legal-pages.test.tsx` | AC-LP-07, AC-LP-08, AC-LP-12 |

## IMPLEMENT deviations (2026-12-05)

| # | Plan said | Code does | Why |
|---|-----------|-----------|-----|
| 1 | The rights link built from `slugifyHeading` in the page | `PRIVACY_RIGHTS_HREF` lives in `src/lib/legal-slug.ts` | Next.js page files may not export extra names |
| 2 | — | The page tells customers to contact the business about the appointment itself | Matches terms Part B; saves a support round trip |
