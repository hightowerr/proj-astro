# Spike — where legal and support links live today (#175)

Run 2026-12-05 against `master` at `7f7b2df`, by reading the code.

## Questions

| # | Question |
|---|----------|
| S-Q1 | Which routes do the footer links point at, and do they exist? |
| S-Q2 | How does a public page get the site header and footer? |
| S-Q3 | Where does a merchant accept anything at sign-up? |
| S-Q4 | Where does a customer give personal data, and what notice do they see there? |
| S-Q5 | What can render Markdown or long-form prose today? |
| S-Q6 | Which pages does the sitemap list? |

## Findings

| # | Finding |
|---|---------|
| S1 | `src/components/site-footer.tsx` links `/privacy`, `/terms` and `/contact`. None of the three routes exists under `src/app`, so all three 404. |
| S2 | `src/components/layout/route-chrome.tsx` wraps every route in `SiteHeader` and `SiteFooter`, except `APP_ROUTE_PREFIXES` (`/app`, `/book`) and `AUTH_ROUTES` (`/login`, `/register`, `/forgot-password`, `/reset-password`). A new `/terms`, `/privacy` or `/contact` page gets the chrome with no layout work. |
| S3 | The register page (`src/app/(auth)/register/page.tsx`) shows no terms or privacy text. A merchant never agrees to terms today. |
| S4 | Customers type name, phone and email on `/book/[slug]`. `/book` has no site chrome (S2), and no booking component mentions privacy or terms. |
| S5 | No Markdown renderer (`react-markdown`, `remark`, `@next/mdx`) and no `@tailwindcss/typography` in `package.json`. |
| S6 | `src/app/sitemap.ts` lists `/` only. |
| S7 | `src/app/app/billing/processing/page.tsx:237` mails `support@showup.app`; the owner's inbox is `support@showup.dev` (current-issues 2026-12-05). |

## Acceptance

Complete. We can describe every route and component a published legal page must touch.
