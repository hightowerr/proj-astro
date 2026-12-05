# Spec — V1 terms and privacy pages

**Goal:** a visitor reads ShowUp's terms and privacy policy at `/terms` and `/privacy`, and an unreviewed draft never shows.
**Actors:** Visitor (anyone on showup.dev). System.

## Main flow
1. Visitor opens `/terms` from the footer.
2. System shows the published terms, with headings, tables and the last-updated date.
3. Visitor opens `/privacy` and System shows the published privacy policy the same way.

## Alternative flows
- **A1 (step 2): the file is a draft.** System shows the not-found page. Ends.
- **A2 (step 2): a published file still holds a placeholder, REVIEW note or DRAFT banner.** System refuses to render it and the test suite fails. Ends.

## Acceptance criteria

| ID | Criterion | Verification |
|----|-----------|--------------|
| AC-LP-01 | Visitor sees the published terms, with their headings, at /terms. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-01"` |
| AC-LP-02 | Visitor sees the privacy policy at /privacy, with its tables rendered as tables. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-02"` |
| AC-LP-03 | System shows not-found for a legal page whose file is a draft. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-03"` |
| AC-LP-04 | System rejects published text holding any bracketed placeholder, REVIEW note or DRAFT banner. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-04"` |
| AC-LP-05 | System refuses to render a published fixture that still holds a placeholder. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-05"` |
| AC-LP-06 | System lists a legal page in the sitemap only when its file is published. |
| AC-LP-13 | System fails when an analytics or tracking package is added without the privacy policy changing. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-13"` | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-06"` |

AC-LP-01 and AC-LP-02 render the page on a fixture file marked published; the real files stay drafts until review.

AC-LP-04 fixtures must include `[90]`, `[REGION — e.g. EU/US]`, a placeholder split across a line break, and an unreplaced `{{support_email}}`, plus a real Markdown link that must pass (gate review I1). AC-LP-05 walks the defect path on a fixture, because the real files are drafts and a check on them would pass vacuously (gate review S3). The real files are checked by the page itself at build once published.

## Non-goals
- Final wording: the owner and reviewer own it (D1).
- Links in SMS and email: SMS length; after launch.
