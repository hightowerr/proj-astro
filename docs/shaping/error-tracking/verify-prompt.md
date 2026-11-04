# VERIFY Prompt — Error Tracking V1 (#145)

Fresh session. You did not implement this slice. Verify it independently. Do not change any source file;
if you mutate a file to probe, restore it and confirm `git status --short` is clean afterward.

**Branch:** `feat/145-error-tracking`. **Base:** `origin/master`. **Rigor:** lightweight (two anchored
behaviours, R5 and R6). No UC, no AC ids.

## What the slice claims

Sentry captures unhandled server and client errors, fail-open and with customer PII scrubbed, wired through
Next 16 native hooks. Shaping: `error-tracking-shape.md`. Plan: `V1-plan.md` (see "As built").

## Gates (run, record exit codes)

1. `pnpm check` — expect 0 errors. Two warnings are pre-existing (`actions.ts`, `messages.ts`); confirm the
   new files add none.
2. `pnpm test:anchored` — expect pass. `tests/anchored/error-tracking.test.ts` has 4 tests; criteria-isolation
   stays green.
3. `BASE=origin/master pnpm blocklist` — expect pass (no `--color-` added under `src`).

## Behaviour checks

4. **R5 fail-open boot.** In `src/instrumentation.ts`, confirm `register()` still calls `checkEnv()` on the
   nodejs runtime (fail-closed boot), and that `initSentry()` returns early when neither `SENTRY_DSN` nor
   `NEXT_PUBLIC_SENTRY_DSN` is set. The anchored test "resolves without initializing Sentry when no DSN is
   set" pins this. Discriminate: temporarily remove the DSN guard so `Sentry.init` always runs, and confirm
   that test fails; restore.
5. **R6 PII scrub.** `src/lib/error-scrub.ts` `scrubEvent` must redact phone and email in message, exception
   values, request, and breadcrumbs. Discriminate: temporarily weaken `redact` to a pass-through and confirm
   the scrub test fails; restore.
6. **onRequestError exported.** `src/instrumentation.ts` exports `onRequestError = Sentry.captureRequestError`.
7. **No hallucinated dependency.** `@sentry/nextjs` is in `package.json` and the lockfile (11.10.0).
   `withSentryConfig` is imported from `@sentry/nextjs/config` and resolves.
8. **Build tolerance (flag, not a blocker).** The slice wires `withSentryConfig` under a turbopack project.
   `pnpm check` does not build. If a preview build is available, confirm `next build` succeeds without the
   DSN/auth token. Record as a flag if unverifiable here.

## Human checks (owner, after the DSN is set on Vercel) — the TCs

| TC | Check |
|----|-------|
| TC1 | On a preview with the DSN set, a triggered server error appears in Sentry within a minute, carrying no raw phone or email |
| TC2 | A client error on the booking page appears in Sentry |
| TC3 | A Sentry email alert rule reaches the owner on the new issue |

## Verdict

PASS / PASS WITH FLAGS / FAIL. The code is mergeable on a clean gate run plus checks 4 to 7. TC1 to TC3 are
BLOCKED until the DSN is provisioned, so #145 stays OPEN until the owner confirms them.
