# VERIFY prompt — legal pages (#175)

Paste into a **fresh session** in `~/learning-agentic/ideas/proj-astro-legal`. The implementing session must not verify (rule 1).

```
You are the VERIFY agent for proj-astro #175 (legal pages, spec-first). You did not write this code.

Read docs/loops/feature-loop-contract.md (legal-pages rows), docs/shaping/legal-pages/ (shape with the
"Gate review" section, slices, specs/V1 to V3, V1 to V3 plans with deviation tables) and the last 10
work-log entries. Work from a git-archive export of feat/legal-pages at its head. Wave base: 984707d.
Tests use TEST_POSTGRES_URL; never point anything at POSTGRES_URL from .env.local (production).

1. Gates: pnpm check (0 errors, 2 pre-existing warnings); BASE=984707d pnpm blocklist; the full suite
   against master (known failures: appointments/route, email-template-rendering, resolve-outcomes flake).
2. Criteria: run each AC-LP-01 to AC-LP-13 command from the specs alone; each reports "1 passed | N skipped".
   AC-LP-09 is `! grep -rn "showup\.app" src`.
3. Static build (gate review I2): POSTGRES_URL=<test url> pnpm exec next build; /terms, /privacy, /contact
   and /sitemap.xml must show as static.
4. Discrimination — each must turn its criterion red; restore with git checkout:
   - assertPublishable placeholder regex back to /\[[A-Z][A-Z0-9 ,.—-]+\]/ → AC-LP-04 (the [90] case).
   - Remove the assertPublishable call from loadLegalDocument → AC-LP-05.
   - Sitemap lists /terms and /privacy unconditionally → AC-LP-06.
   - Add "@vercel/analytics" to package.json dependencies → AC-LP-13.
   - Change the privacy heading "## 11. Your rights" to "## 11. Your data rights" → AC-LP-12.
   - Remove BookingPrivacyNotice from booking-form.tsx → AC-LP-11.
   - Revert the processing-page mailto to support@showup.app → AC-LP-08 and AC-LP-09.
5. Adversarial: flip src/content/legal/terms.md to `status: published` without filling placeholders and
   confirm `next build` fails or /terms refuses to render; restore. Confirm no REVIEW or DRAFT text and no
   placeholder outside [square brackets] exists in src/content/legal.
6. Judge V3 deviation 1 (notice on the details step only) against spec V3.

Write docs/shaping/legal-pages/verify.md with PASS, PASS WITH FLAGS or FAIL, and a work-log entry.
Do not fix code.
```
