# Verification Report: resend-emails Wave 1

**Verifier:** Independent agent (did not implement)
**Date:** 2026-09-13 (automated verification); updated the same day with human check results
**Surface:** Backend (unit tests + code review)
**Branch:** `feat/auth-emails` vs `master`
**Slices verified:** auth-emails (specs 02–06), stale-copy (spec 07); human checks for specs 01 and 08
**Files reviewed:** `src/lib/auth-emails.ts`, `src/lib/__tests__/auth-emails.test.ts`, `src/lib/auth.ts`, `src/app/(auth)/forgot-password/page.tsx`, `src/components/auth/forgot-password-form.tsx`

---

## 1. Build and Test Check

| Check | Result |
|-------|--------|
| `pnpm vitest run src/lib/__tests__/auth-emails.test.ts` | **PASS** — 9/9 tests, 44 ms |
| `pnpm vitest run src/lib/__tests__/email.test.ts src/lib/__tests__/auth-origins.test.ts` | **PASS** — 9/9 tests (5 + 4); stderr lines are expected error-path logs |
| `pnpm typecheck` (`tsc --noEmit`) | **PASS** — exit 0 |
| `pnpm exec eslint src/` | **PASS** — 0 errors, 2 pre-existing `import/order` warnings in files the branch does not touch |
| `pnpm check` (repo-wide) | **PASS with caveat** — repo-wide `eslint .` reports 2128 errors, all in gitignored `tests/#*/assets/*.js` recorder bundles that predate the branch; no error in tracked files |

Method for copy checks: a scratch vitest file in the session scratchpad mocked `@/lib/email`, called both send functions, and dumped `subject`, `html` and `text`. The scratch file lives outside `src/` and is deleted. The design prototypes were served over `http://127.0.0.1:8765` and read in Playwright.

---

## 2. Output Evaluation (Does It Work?)

### Slice: auth-emails

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | `sendResetPassword` calls `sendPasswordResetEmail` and contains no `console.log` | **PASS** | `src/lib/auth.ts:250` delegates in one line; `grep console.log src/lib/auth.ts` returns nothing. |
| 2 | `sendVerificationEmail` calls the module function and contains no `console.log` | **PASS** | `src/lib/auth.ts:255` delegates in one line; same grep result. |
| 3 | `renderAuthEmail` output contains every copy element in spec 02 | **PASS** | Rendered reset email: subject, h1, `Hi Jane,`, body, `Reset password →`, copy-link line, expiry, footer, `— ShowUp`, footnote, brand line all match spec 02 and the prototype. |
| 4 | `renderAuthEmail` output contains every copy element in spec 03 | **PASS** | Rendered verification email: subject, h1, greeting, body, `Verify email →`, copy-link line, expiry, footer, `— ShowUp`, footnote, brand line all match spec 03 and the prototype. |
| 5 | The reset send throws when `sendEmail` fails | **PASS → INVALIDATED** (2026-09-14) | Original: `auth-emails.ts:164–170` logs and throws; test passes. PR review found the criterion tested a proxy, not the outcome: better-auth's `runInBackgroundOrAwait` swallows the throw and `/request-password-reset` returns 200 regardless, so spec 05's acceptance line "the user sees an error" was never met. Throw removed; criterion now reads "does not throw, logs `[auth-email]`" and the test asserts `resolves`. See spec 05 "Failure semantics". |
| 6 | The verification send does not throw when `sendEmail` fails | **PASS** | `src/lib/auth-emails.ts:214–219` logs only; test "resolves without throwing" passes. |
| 7 | Neither function calls `sendEmail` when `PLAYWRIGHT=true` | **PASS** | Guard at `auth-emails.ts:128` and `:178`; both E2E tests assert `sendEmailMock` not called and the banner logged once. |
| 8 | All nine tests pass | **PASS** | `9 passed (9)` in 44 ms. |
| 9 | `pnpm check` passes | **PASS** | `tsc` exit 0; `eslint src` 0 errors; repo-wide lint noise comes only from gitignored recorder assets (see §1). |

**Slice verdict: PASS (9/9)**

#### Copy comparison detail (criteria 3 and 4)

| Element | Spec 02 / prototype (reset) | Rendered | Spec 03 / prototype (verify) | Rendered |
|---------|-----------------------------|----------|------------------------------|----------|
| Subject | `Reset your ShowUp password` | match | `Verify your ShowUp email` | match |
| h1 | `Reset your password` | match | `Verify your email address` | match |
| Greeting | `Hi {{firstName}},` | `Hi Jane,` | same | `Hi Jane,` |
| Body | "You asked to reset … choose a new one." | match | "Thanks for signing up … your email address." | match |
| CTA | `Reset password →` → `{{url}}` | match, `href` = url | `Verify email →` → `{{url}}` | match, `href` = url |
| Copy-link line | `Or copy this link into your browser:` + url link | match | same | match |
| Expiry | `This link expires in 1 hour.` | match | same | match |
| Footer | "If you didn't ask for this … won't change." | match | "If you didn't create a ShowUp account …" | match |
| Sign-off | `— ShowUp` | match (`&mdash;`) | same | match |
| Footnote (`em-foot`) | "This is an account-security message … don't reply to this email." | match | same | match |
| Brand line | `SHOWUP · Stop losing money to no-shows.` | match | same | match |
| Plain text | spec 02 block | byte-for-byte match | spec 03 block | byte-for-byte match |

Layout note: the prototype computed styles match the template inline styles for logo (22px/800/#001e40), h1 (24px/800/#001e40), body (15.5px/#111827), muted (13px/#737780) and CTA (14px 36px, 15.5px/700, min-height 50px). The prototype uses a table layout with wrap padding `40px 44px`; the implementation uses the billing-email div layout with `44px 56px`, as the plan directed. This is not a copy divergence.

### Slice: stale-copy

| # | Acceptance Criterion | Verdict | Evidence |
|---|---------------------|---------|----------|
| 1 | `grep -rn -i "terminal" src/app/\(auth\) src/components/auth` returns nothing | **PASS** | Command returned no matches. |
| 2 | Subtitle reads "Enter your email and we'll send you a reset link." | **PASS** | `src/app/(auth)/forgot-password/page.tsx:19`. |
| 3 | Success state reads "If an account exists with that email, we've sent a password reset link. Check your inbox." | **PASS** | `src/components/auth/forgot-password-form.tsx:50–51`. |
| 4 | `pnpm check` passes | **PASS** | Same evidence as auth-emails criterion 9. |

Line endings: both files keep their CRLF counts (form 23, page 2) between `master` and the branch.

**Slice verdict: PASS (4/4)**

### Additional checks requested in the verify prompt

| Check | Verdict | Evidence |
|-------|---------|----------|
| (a) `sendOnSignUp`, `revokeSessionsOnPasswordReset`, both rate-limit rules unchanged | **PASS** | `git show` on both refs: identical lines (`auth.ts:239–242, 249, 254` on the branch). |
| (b) User name HTML-escaped | **PASS** | `auth-emails.ts:40` escapes `firstName`; test asserts `Hi &lt;script&gt;…` and no raw `<script>`. Heading, paragraphs, CTA label, expiry, footer and footnote are escaped too. |
| (c) Playwright guard uses the same expression as `auth.ts:14` | **PASS** | `auth.ts:14–15` and `auth-emails.ts:6–7` both read `process.env.PLAYWRIGHT === "true" && process.env.NODE_ENV !== "production"`. |
| (d) No `console.log` in the two handlers | **PASS** | No `console.log` anywhere in `auth.ts`; the E2E banner lives in `auth-emails.ts:117` with an eslint-disable comment. |

### Human checks (specs 01 and 08)

| Spec | Check | Verdict | Evidence |
|------|-------|---------|----------|
| 01 | Resend dashboard shows `showup.dev` = verified | **PASS (human, 2026-09-13)** | Owner confirmed the dashboard status; #104 closed. Public DNS shows the DKIM, SPF and MX records, and Preview sent from `noreply@showup.dev` (TC1). |
| 08 | Vercel Production `EMAIL_FROM_ADDRESS` set to the branded sender | **PASS (human, 2026-09-13)** | Owner confirmed Production and Preview = `noreply@showup.dev`; #105 closed. The spec's `ShowUp <…>` form fails the zod `.email()` check in `src/lib/env.ts:50–53`, so the bare address is the only valid value. Spec 08 corrected. |
| 08 | Production smoke test: request a reset, email arrives, link completes the reset | **PENDING (human)** | Needs the production deploy; tracked in #106. The same flow passed on Preview (TC1 below). |

GitHub tracking for the human checks (parent #102). Each issue carries junior-tester steps and an expected-results table.

| TC | Issue | Scope | Status |
|----|-------|-------|--------|
| TC1 | #103 | Smoke test on the Preview deployment (or localhost) | PASS 2026-09-13 — result posted, issue open for the optional negative checks |
| TC2 | #104 | Resend dashboard: `showup.dev` verified | PASS — closed |
| TC3 | #105 | Vercel Production `EMAIL_FROM_ADDRESS` | PASS — closed; spec 08 corrected |
| TC4 | #106 | Production smoke test | PENDING — needs merge to `master` and a production deploy |

#### Preview smoke test result (TC1, #103) — 2026-09-13

| Check | Verdict | Evidence |
|-------|---------|----------|
| Sign-up sends the verification email | **PASS** | Recording `tests/service emails/TC1 - 13-09-2026.html` step 19: subject `Verify your ShowUp email`, all copy elements present, link opens the app. |
| Forgot password sends the reset email | **PASS** | Steps 25–27: subtitle and success copy correct; subject `Reset your ShowUp password`; all copy elements present. |
| Reset link completes the reset | **PASS** | Steps 28–39: `/login?reset=success` banner, then sign-in with the new password reaches `/app`. |
| Sender domain | **PASS** | Preview sent from `noreply@showup.dev`, so Resend treats `showup.dev` as verified (supports spec 01). |
| Sender display name | **FOLLOW-UP** | Gmail shows the bare address. A display name needs a code change in `src/lib/email.ts`, not a config change. Parked in `current-issues.md`. |
| Negative checks, session revocation, dark mode, phone | **NOT EXERCISED** | The recording covers the happy path only. |

Spec 08 assumed Preview uses `onboarding@resend.dev`; Preview already uses the branded domain. #105 corrected.

---

## 3. Trajectory Evaluation (Was It Built Well?)

| Slice | Check | Status | Finding |
|-------|-------|--------|---------|
| auth-emails | Scope proportionality | OK | Five files changed, exactly the files the plan named; `auth.ts` net −7 lines. |
| auth-emails | Pattern compliance | OK | Follows `extract-for-testability` (shape B) and `design-prototype-as-source-of-truth`; tests follow the `email.test.ts` mocking style. |
| auth-emails | Dependency hygiene | OK | No change to `package.json` or `pnpm-lock.yaml`; imports only `./email` and `./html`. |
| auth-emails | Architectural alignment | OK | Module sits in `src/lib`, sends through `sendEmail()`, keeps the billing email untouched, and leaves spec 09 (no gate) intact. |
| auth-emails | Complexity | FLAG | `renderAuthEmail` builds a `text` body that neither sender uses; each sender builds its own spec-exact text, so two plain-text paths coexist (`auth-emails.ts:97–106, 146–155, 196–205`). |
| stale-copy | Scope proportionality | OK | Two files, three lines, exactly as planned. |
| stale-copy | Pattern compliance | N/A | Copy-only change. |
| stale-copy | Dependency hygiene | OK | No dependencies touched. |
| stale-copy | Architectural alignment | OK | No layout, class or other string changed. |
| stale-copy | Complexity | OK | Minimal change. |

Observations that are not flags:
- `ctaUrl` is inserted raw into `href` and as link text, per the plan ("better-auth supplies it"). A `&` in a callback query string would be valid HTML5 but not strict XHTML. No action needed. **Corrected 2026-09-14 (PR #107 review):** now passed through `escapeHtml` at both insertion points, so the template has no unescaped field left to rely on upstream URL construction. Test 10 asserts `&` → `&amp;` and `"` → `&quot;` in the `href`, and the verbatim URL in plain text.
- The `AuthEmailInput` and `RenderAuthEmailInput` named interfaces replace the plan's inline types. This is a readability improvement with no behaviour change.

---

## 4. Summary

- Output: **13/13** criteria passed (auth-emails 9/9, stale-copy 4/4); 4/4 additional checks passed.
- Human checks: **2/3 PASS** (spec 01 Resend domain, spec 08 env value); the production smoke test (spec 08, #106) waits for the deploy.
- Preview smoke test (TC1, #103): **PASS** — both emails delivered from `noreply@showup.dev`, reset completed, sign-in with the new password succeeded.
- Spec correction: spec 08's `ShowUp <noreply@showup.dev>` fails the zod `.email()` check in `env.ts`; the bare address is correct. Display-name follow-up parked in `current-issues.md` (Low).
- Trajectory: **1** flag raised (unused renderer `text` output) → `docs/signals/friction/unused-renderer-text-output.md`, root cause AGENT.
- Codebase friction (not a trajectory flag): repo-wide `pnpm check` fails on gitignored `tests/#*` recorder assets → `docs/signals/friction/lint-scans-gitignored-recorder-assets.md`, root cause CODEBASE.
- Verdict: **PASS WITH FLAGS**

Next: Phase 4 DRIFT AUDIT (fresh session). TC4 can run in parallel once production is deployed. Expected divergences to classify: handler extraction to `auth-emails.ts` (EVOLUTION, decided at SHAPE), spec-exact text built in senders, named input interfaces, all builder inputs escaped.

---

## 5. Change log

| Date | Change |
|------|--------|
| 2026-09-13 | Automated verification: 13/13 criteria, 1 trajectory flag, verdict PASS WITH FLAGS. |
| 2026-09-13 | Human checks filed as #102–#106. Branch pushed; Preview deployment used for TC1. |
| 2026-09-13 | TC1 PASS on Preview (recording `tests/service emails/TC1 - 13-09-2026.html`, gitignored). TC2 PASS (#104 closed). TC3 PASS (#105 closed); spec 08 sender value corrected. |
