# Shaping — publish terms, privacy and contact pages (#175)

**Status:** SHAPE complete 2026-12-05. **Shape B selected (owner).** D1 to D4 answered with the defaults. Slices V1 to V3 in [legal-pages-slices.md](./legal-pages-slices.md); specs in [specs/](./specs/). Gates read `shape:pending`.
**Rigor:** spec-first. Static content and links. No payment state, tenancy, availability or auth logic changes; the sign-up line is copy, not an auth rule.

## Source

> draft the terms and privacy pages — owner, 2026-12-05, with Booksy and Fresha examples
> trigger implementation loop — owner, 2026-12-05

Drafts: `docs/legal/terms-of-service.md`, `docs/legal/privacy-policy.md`, `docs/legal/README.md`.

## Frame

### Problem
- `/terms`, `/privacy` and `/contact` 404 from every footer (spike S1).
- With Polar gone, ShowUp is the seller (ADR-0003), yet no merchant ever agrees to terms (S3).
- Customers give name, phone and email on the booking page with no privacy notice (S4). UK GDPR Article 13 expects that notice at the point of collection.
- A merchant stuck after paying is told to email an address nobody reads (S7).

### Outcome
- Every footer link opens a real page.
- A merchant sees the terms before creating an account; a customer sees the privacy notice before booking.
- The published text is exactly the reviewed text, and an unfinished draft cannot ship.

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Footer links to terms, privacy and contact open real pages | Core goal |
| R1 | The published text matches the reviewed draft, with no placeholder or review note | Must-have |
| R2 | The owner can change legal wording without changing page layout code | Must-have |
| R3 | A merchant is shown the terms and privacy policy before the account is created | Must-have |
| R4 | A customer can reach the privacy policy from the booking page before submitting details | Must-have |
| R5 | Support is reachable at one real address everywhere the product names one | Must-have |
| R6 | The pages need no third-party script, cookie or runtime request | Must-have |
| R7 | The pages are readable on a phone and use the design system | Must-have |
| R8 | Search engines can find the pages | Nice-to-have |

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | Footer links to three routes that do not exist (S1) |
| CUR2 | Register page with no terms text (S3) |
| CUR3 | Booking page with no privacy notice and no site chrome (S2, S4) |
| CUR4 | Processing-page mailto to `support@showup.app` (S7) |

## A: Hand-written JSX pages

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | `src/app/terms/page.tsx` and `src/app/privacy/page.tsx` with the text written as JSX | |
| A2 | `src/app/contact/page.tsx` | |
| A3 | Sign-up line, booking-page link, mailto fix, sitemap entries (as B5 to B8) | |

## B: Markdown source rendered at build

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **B1** | **Published copies**: `src/content/legal/terms.md` and `privacy.md`, made from the drafts with every draft banner, placeholder and REVIEW note resolved | |
| **B2** | **`LegalDocument` server component**: reads a content file at build, renders it with `react-markdown` and `remark-gfm` (tables), styled with a small `legal-prose` CSS block using `--al-*` tokens; a heading anchor per section | |
| **B3** | **Routes**: `/terms` and `/privacy` render B2 with page metadata; static, no data fetch | |
| **B4** | **`/contact`**: `support@showup.dev`, what to contact about, reply time, link to the privacy rights section | |
| **B5** | 🟡 **Publish switch and guard**: each file starts with `status: draft` or `status: published`. A draft renders not-found, as today, so merging is safe before review. `assertPublishable` rejects a published file holding a `[UPPER CASE]` placeholder, `REVIEW` or `DRAFT`; the page calls it, and a test runs it over the real files | |
| **B6** | **Sign-up**: a line under the create-account button linking the terms and privacy policy (D3 decides passive line or checkbox) | |
| **B7** | **Booking page**: a line near the submit button: "Your booking is with {shop}. ShowUp handles your details for them — Privacy · Terms" | |
| **B8** | **Support address**: processing-page mailto to `support@showup.dev`; one `SUPPORT_EMAIL` constant used by B4 and the mailto | |
| **B9** | **Sitemap**: add `/terms`, `/privacy`, `/contact` | |

## C: Hosted policy service (Termly, iubenda or similar)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | Generate policies in a hosted tool; embed its script on `/terms` and `/privacy` | |
| C2 | Contact page, sign-up line, booking link, mailto, sitemap as B4 and B6 to B9 | |
| C3 | Tailor generated text to ShowUp's processor role, deposits and scoring | ⚠️ |

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | Footer links to terms, privacy and contact open real pages | Core goal | ✅ | ✅ | ✅ |
| R1 | The published text matches the reviewed draft, with no placeholder or review note | Must-have | ❌ | ✅ | ❌ |
| R2 | The owner can change legal wording without changing page layout code | Must-have | ❌ | ✅ | ✅ |
| R3 | A merchant is shown the terms and privacy policy before the account is created | Must-have | ✅ | ✅ | ✅ |
| R4 | A customer can reach the privacy policy from the booking page before submitting details | Must-have | ✅ | ✅ | ✅ |
| R5 | Support is reachable at one real address everywhere the product names one | Must-have | ✅ | ✅ | ✅ |
| R6 | The pages need no third-party script, cookie or runtime request | Must-have | ✅ | ✅ | ❌ |
| R7 | The pages are readable on a phone and use the design system | Must-have | ✅ | ✅ | ❌ |
| R8 | Search engines can find the pages | Nice-to-have | ✅ | ✅ | ✅ |

**Notes:**
- A fails R1: hand-copying ~5,000 words into JSX drifts from the reviewed text, and no guard can compare them.
- A fails R2: every wording change edits a page component.
- C fails R1: the hosted generator's text is not the reviewed draft, and tailoring it is flagged (C3).
- C fails R6: the embed script loads from a third party and can set cookies, which breaks the privacy policy's "strictly necessary cookies only".
- C fails R7: the embed renders in the provider's styles.

## Recommendation

**Shape B.** It publishes the reviewed text verbatim, keeps wording in two Markdown files, and B5 makes an
unfinished draft fail the test suite. Cost: two small dependencies (`react-markdown`, `remark-gfm`).

## Decisions — answered 2026-12-05 (owner)

| # | Decision | Answer |
|---|----------|--------|
| D1 | Publish only after a qualified review, or publish once placeholders are filled and review later? | **Review first.** Files stay `status: draft` until the reviewer signs off |
| D2 | `/contact`: a page, or change the footer link to a `mailto:`? | **A page** |
| D3 | Sign-up: a passive "By creating an account you agree…" line, or a required checkbox? | **Passive line** with links |
| D4 | Booking page: a link line only, or a short notice ("ShowUp handles your details for {shop}")? | **Short notice** with links |

## Owner inputs owed before IMPLEMENT can finish

- The placeholders in `docs/legal/README.md` (legal name, trading address, effective date, ICO number, hosting regions, retention periods).
- ICO registration.
- The reviewer's answers, if D1 is "review first".

## Not in this feature

- Links in SMS and emails: SMS length matters; revisit after launch.
- A cookie banner: not needed while only strictly necessary cookies are set (privacy draft § 6).
- Automatic data deletion and merchant data export: gaps the drafts expose, logged separately.

## Detail B: affordances

| ID | Place | Affordance | Wires out |
|----|-------|------------|-----------|
| U1 | Site footer | Privacy, Terms, Contact links (exist) | /privacy, /terms, /contact |
| U2 | /terms, /privacy | Rendered document with headings, tables and "Last updated" | — |
| U3 | /contact | Support email, what to write about, reply time, privacy-rights link | mailto |
| U4 | Register page | "By creating an account you agree to the Terms of Service and Privacy Policy" under the button | /terms, /privacy |
| U5 | Booking page | "Your booking is with {shop}. ShowUp handles your details for them — Privacy · Terms" above each submit button | /privacy, /terms |
| U6 | Processing page fallback | "Contact support" mailto | N4 |
| N1 | `src/content/legal/{terms,privacy}.md` | Content with `status` line (B1, B5) | N2 |
| N2 | `loadLegalDocument(name)` | Reads the file at build, parses `status`, calls N3 when published, returns null for a draft | N3 |
| N3 | `assertPublishable(text)` | Throws on placeholder, REVIEW or DRAFT | — |
| N4 | `SUPPORT_EMAIL` constant | `support@showup.dev`, used by U3 and U6 | — |
| N5 | `sitemap.ts` | Adds the three routes | — |
