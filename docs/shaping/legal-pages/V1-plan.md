# V1 plan — terms and privacy pages (#175)

**Implements:** specs/V1-terms-privacy-pages.md. **Gate:** `shape:pending` until the owner approves.

| File | Change |
|------|--------|
| `package.json` | Add `react-markdown` and `remark-gfm` |
| `src/content/legal/terms.md`, `privacy.md` | First line `status: draft`; body copied from `docs/legal/` without the draft banner and REVIEW notes; placeholders stay until the owner fills them |
| `src/lib/legal-documents.ts` | `parseLegalFile(raw)` splits the status line from the body; `assertPublishable(text)` throws on **any** bracketed text that is not a Markdown link — `/\[[^\]]+\](?!\()/s`, across line breaks — and on `REVIEW`, `DRAFT` or an unreplaced `{{token}}` (gate review I1, M1); `loadLegalDocument(name)` reads the file with `fs`, returns null for a draft, calls `assertPublishable` for a published one |
| `src/components/legal/legal-document.tsx` | Server component: `react-markdown` with `remark-gfm`; heading ids from one exported `slugifyHeading`; `legal-prose` class |
| `src/lib/legal-documents.ts` (tokens) | Before rendering, replace `{{support_email}}` and `{{support_reply_time}}` from `src/lib/support.ts`, so the legal text and `/contact` share one source (gate review M1). V2 creates `support.ts`; V1 imports it, so build V2's constant first or in the same commit |
| `src/app/globals.css` | `.legal-prose` block: max width, heading, list, table and link styles from `--al-*` tokens |
| `src/app/terms/page.tsx`, `src/app/privacy/page.tsx` | Load the document; `notFound()` when null; metadata title and description; `export const dynamic = "force-static"` so the files are read at build, never at request time on Vercel (gate review I2) |
| `src/app/sitemap.ts` | Add `/contact`; add `/terms` and `/privacy` **only when their file is published**, so search engines never index a 404 (gate review S1) |
| `tests/anchored/legal-pages.test.tsx` | AC-LP-01 to AC-LP-06 and AC-LP-13; fixtures under `tests/fixtures/legal/` |
| (AC-LP-13) | A tripwire test: reads `package.json` dependencies against a list of analytics, tracking and session-replay packages (Vercel Analytics and Speed Insights, PostHog, Google Analytics, Segment, Mixpanel, Amplitude, Hotjar, Microsoft Clarity, FullStory). A match fails with a message naming privacy policy § 6 Cookies and § 7 sub-processors (gate review M2) |
