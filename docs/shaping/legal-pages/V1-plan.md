# V1 plan — terms and privacy pages (#175)

**Implements:** specs/V1-terms-privacy-pages.md. **Gate:** `shape:pending` until the owner approves.

| File | Change |
|------|--------|
| `package.json` | Add `react-markdown` and `remark-gfm` |
| `src/content/legal/terms.md`, `privacy.md` | First line `status: draft`; body copied from `docs/legal/` without the draft banner and REVIEW notes; placeholders stay until the owner fills them |
| `src/lib/legal-documents.ts` | `parseLegalFile(raw)` splits the status line from the body; `assertPublishable(text)` throws on `\[[A-Z][A-Z0-9 ,.—-]+\]`, `REVIEW` or `DRAFT`; `loadLegalDocument(name)` reads the file with `fs`, returns null for a draft, calls `assertPublishable` for a published one |
| `src/components/legal/legal-document.tsx` | Server component: `react-markdown` with `remark-gfm`; heading ids for anchors; `legal-prose` class |
| `src/app/globals.css` | `.legal-prose` block: max width, heading, list, table and link styles from `--al-*` tokens |
| `src/app/terms/page.tsx`, `src/app/privacy/page.tsx` | Load the document; `notFound()` when null; metadata title and description |
| `src/app/sitemap.ts` | Add `/terms`, `/privacy`, `/contact` |
| `tests/anchored/legal-pages.test.tsx` | AC-LP-01 to AC-LP-06; fixtures under `tests/fixtures/legal/` |
