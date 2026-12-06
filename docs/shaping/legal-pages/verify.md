# VERIFY — legal pages (#175) at `5a11d24`

**Verdict: PASS.** Fresh session, implementing session did not verify (rule 1). Wave base `984707d`.
No behaviour deviation, no failing criterion, no regression. Content files stay `status: draft` by
design (D1), so go-live stays owner-gated — see § Standing (owner-owed), not a flag on this wave.

## Method

Two independent `git archive` exports of `5a11d24` in the session scratchpad, each a one-commit repo with
`.git/objects/info/alternates` to the project object store (skill `verify-from-archive-export`), so
history-reading checks (`BASE=984707d blocklist`) and per-mutation `git checkout` restores work.
`node_modules` symlinked to the worktree store. `exp` ran the gates/criteria/suite; `exp2` ran the
discrimination mutations, so a mutation in one never touched the other.

- **DB safety:** vitest redirects `POSTGRES_URL`→`TEST_POSTGRES_URL` (`ep-winter-bonus`) in
  `src/test/setup-db-env.ts` before any `db` import. `next build` was given the test URL inline
  (Next gives an already-set `process.env` var precedence over `.env.local`). Production `POSTGRES_URL`
  (`ep-little-dream`) was never read; no production or live call was made.
- **Build note:** Turbopack rejects a `node_modules` symlink pointing outside the export root, so the two
  `next build` checks (static route table, adversarial) were run in the dedicated **`proj-astro-legal`**
  worktree, clean at `5a11d24`, with the test URL inline. `git status` empty before and after each build;
  no source changed permanently; verifier wrote no fix.

## 1. Gates — PASS

- `pnpm check`: **0 errors, 2 pre-existing `import/order` warnings** (`settings/services/actions.ts`,
  `messages.ts`); typecheck clean.
- `BASE=984707d pnpm blocklist`: **pass**, 1 commit checked (`5a11d24` beyond base).
- Full suite (branch export): **847 passed, 2 failed (849 total, 95 files)**. The 2 failures are the known
  pre-existing ones — `email-template-rendering` and `appointments/route`. The third known failure, the
  `resolve-outcomes` flake, passed this run. No regression.

## 2. Criteria — PASS (13/13)

Each run from the spec command alone; none rests on a suite-wide pass.

| AC | Result | AC | Result |
|----|--------|----|--------|
| AC-LP-01 | 1 passed \| 11 skipped | AC-LP-08 | 1 passed \| 11 skipped |
| AC-LP-02 | 1 passed \| 11 skipped | AC-LP-09 | `! grep -rn "showup\.app" src` → no match (pass) |
| AC-LP-03 | 1 passed \| 11 skipped | AC-LP-10 | 1 passed \| 11 skipped |
| AC-LP-04 | 1 passed \| 11 skipped | AC-LP-11 | 1 passed \| 11 skipped |
| AC-LP-05 | 1 passed \| 11 skipped | AC-LP-12 | 1 passed \| 11 skipped |
| AC-LP-06 | 1 passed \| 11 skipped | AC-LP-13 | 1 passed \| 11 skipped |
| AC-LP-07 | 1 passed \| 11 skipped | | |

## 3. Static build (gate review I2) — PASS

`next build` with the test URL: `✓ Generating static pages (61/61)`, exit 0. All four legal surfaces are
`○ (Static)` in the route table:

```
○ /contact   ○ /privacy   ○ /sitemap.xml   ○ /terms
```

## 4. Discrimination — PASS (8/8)

Each mutation turned its criterion red; `git checkout` restored it green. Done in `exp2`.

| Mutation | Criterion | Mutated | Restored |
|----------|-----------|---------|----------|
| Guard regex → `/\[[A-Z][A-Z0-9 ,.—-]+\]/` (upper-case only) | AC-LP-04 (`[90]`) | fail | pass |
| Remove `assertPublishable(filled)` from `loadLegalDocument` | AC-LP-05 | fail | pass |
| Sitemap lists `/terms`,`/privacy` unconditionally (`if (true)`) | AC-LP-06 | fail | pass |
| Add `@vercel/analytics` to `package.json` deps | AC-LP-13 | fail | pass |
| Privacy heading `## 11. Your rights` → `## 11. Your data rights` | AC-LP-12 | fail | pass |
| Remove `<BookingPrivacyNotice>` from `booking-form.tsx` | AC-LP-11 | fail | pass |
| Processing mailto → `support@showup.app` | AC-LP-08 | fail | pass |
| (same) | AC-LP-09 | match found (fail) | no match (pass) |

## 5. Adversarial — PASS

- **Publish with placeholders:** flipped the real `src/content/legal/terms.md` to `status: published`
  (placeholders intact) and rebuilt. Build **failed (exit 1)** during static generation of `/terms`:

  > Error occurred prerendering page "/terms" — Error: Legal text is not publishable: placeholder
  > [EFFECTIVE DATE]; placeholder [OWNER FULL LEGAL NAME]; placeholder [TRADING ADDRESS, UK]; placeholder [90]
  > — Export encountered an error on /terms/page, exiting the build.

  Restored to draft; worktree clean. (A first attempt on a warm `.next` hit an unrelated Turbopack
  `next/font/google` module-not-found flake; a clean `rm -rf .next` rebuild produced the guard error above.
  The guard was also confirmed at the loader boundary in `exp2`: `loadLegalDocument("terms")` on a published
  copy of the real file throws `/not publishable/`.)
- **Content scan:** `src/content/legal/{terms,privacy}.md` both `status: draft`; **no** `REVIEW`/`DRAFT`
  text; every owner placeholder is in `[...]` form; `{{support_email}}` / `{{support_reply_time}}` are
  render-filled tokens, not loose placeholders.

## 6. V3 deviation 1 (notice on the details step only) — ACCEPTED

The plan named both booking submits (~:399, ~:1508); the code renders `BookingPrivacyNotice` above the
**"Confirm booking"** (details-step) submit only. That is the step collecting name, phone and email — the
personal data the notice exists for (shape Frame S4; UK GDPR Art. 13, notice at the point of collection).
The ~:399 button is the **payment** step: it gates on Stripe Elements / card number and collects card data
inside Stripe's own form (a sub-processor with its own notice), after the ShowUp notice was already shown.
So no Article-13 gap. AC-LP-11 asserts the notice precedes the "Confirm booking" submit and passes.
Spec-faithful structural deviation; no behaviour change.

## Standing (owner-owed — keeps #175 open, by design, not a flag)

- Content stays `status: draft` until the owner fills the `[...]` placeholders (legal name, trading
  address, effective date, ICO number, hosting regions, retention periods), registers with the ICO, and
  gets the review (D1); then flips both files to `status: published` — gate review **I3**, added to #174 step 0.
  Until then every footer legal link 404s, as today, and the sitemap omits `/terms` and `/privacy`.
- **Known residual (M2 / #176):** AC-LP-13's tripwire checks a fixed analytics-package list; a new analytics
  package not on the list would not trip it. Documented design, not a regression.

## Hygiene

11 mutations across 6 files (exp2) + 2 content-file flips (worktree), each reverted with `git checkout --`;
one throwaway test created and deleted. `git status` empty on both exports and the worktree before and after.
No source file changed permanently; the verifier wrote no fix.

**Owed next:** DRIFT AUDIT, then RETRO. #175 stays OPEN until the owner completes the go-live inputs above.
