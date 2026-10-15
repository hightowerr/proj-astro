# VERIFY prompt — resend-emails wave 1

Paste everything below the line into a NEW `claude` session started in `/home/yunix/learning-agentic/ideas/proj-astro` on branch `feat/auth-emails`. Do not run it from the implementing session.

---

You are a verifier. You did NOT implement this code. Your job is to verify it works AND that it was built well. Follow Phase 3 of `AI engineering feature loop.md`.

## Inputs
- Feature: resend-emails (auth emails — password reset + verification). Issue #100.
- Slice plans: `docs/shaping/resend-emails/shape/wave-1/auth-emails-plan.md`, `docs/shaping/resend-emails/shape/wave-1/stale-copy-plan.md`
- Specs: `docs/shaping/resend-emails/02` … `07`, and `09` (decision: no verification gate)
- Design prototypes (source of truth for copy and layout): `docs/shaping/resend-emails/design/Password Reset Email (standalone).html`, `Verification Email (standalone).html`. They are JS-unpacked Claude Design exports: serve the folder with `python3 -m http.server 8765 --bind 127.0.0.1` and open via `http://127.0.0.1:8765/...` — `file://` will not render in Playwright.
- Git diff: `git diff master..feat/auth-emails -- src/`
- Files changed: `src/lib/auth-emails.ts` (new), `src/lib/__tests__/auth-emails.test.ts` (new), `src/lib/auth.ts`, `src/app/(auth)/forgot-password/page.tsx`, `src/components/auth/forgot-password-form.tsx`
- Surface: backend (unit tests + code review). No dev server needed. Do not send real email.
- Test command: `pnpm vitest run src/lib/__tests__/auth-emails.test.ts` then `pnpm vitest run src/lib/__tests__/email.test.ts src/lib/__tests__/auth-origins.test.ts`, then `pnpm check`
- Known patterns: `docs/signals/patterns/` (especially `extract-for-testability.md`, `design-prototype-as-source-of-truth.md`)

## Steps
1. Read every acceptance criterion in both slice plans.
2. Output evaluation: run the tests; then for each criterion, read the code and report PASS / FAIL / BLOCKED with evidence (command output or file:line). For criteria 3 and 4 of `auth-emails-plan.md`, compare the rendered `html` and `text` (call `renderAuthEmail` or the send functions in a scratch vitest file you delete afterwards, or read the template code) against every copy element listed in specs 02 and 03 — subject, h1, greeting, body, CTA label, "Or copy this link into your browser:", expiry note, footer, "— ShowUp", footnote, brand line.
3. Additionally check: (a) `sendOnSignUp`, `revokeSessionsOnPasswordReset` and the two rate-limit rules in `auth.ts` are unchanged; (b) user name is HTML-escaped; (c) the Playwright guard uses the same expression as `auth.ts` line 14; (d) no `console.log` remains in the two handlers.
4. Trajectory evaluation per the loop (scope proportionality, pattern compliance, dependency hygiene, architectural alignment, complexity). The move of the handlers into `src/lib/auth-emails.ts` was decided at SHAPE (shape B) — it is not a deviation.
5. Manual checks to record as BLOCKED-for-human unless you can do them: spec 01 (Resend dashboard shows `showup.dev` verified), spec 08 (Vercel prod `EMAIL_FROM_ADDRESS` = `ShowUp <noreply@showup.dev>`; production smoke test: request a reset for a real account, email arrives, link completes the reset).

## Output
Write `docs/shaping/resend-emails/shape/wave-1/wave-1-verify.md` with the Output Evaluation table, Trajectory Evaluation table and Summary (X/Y criteria, flags, verdict PASS | PASS WITH FLAGS | FAIL). Any output FAIL → add a fix issue to `docs/context/current-issues.md` (what failed, expected vs actual, suggested fix — read-only, do not implement). Trajectory flags → `docs/signals/friction/<topic>.md` with root cause AGENT. Append a work-log entry to `docs/loops/work-log.md` (`verify | resend-emails wave 1`). Write in STE: max 25 words per sentence, active voice, no contractions.

## Constraints
- READ-ONLY on `src/` — do not modify source code.
- Do not read the implementing session's transcript or reasoning.
