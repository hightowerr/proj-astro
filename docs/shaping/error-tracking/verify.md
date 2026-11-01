# VERIFY Report — Error Tracking V1 (#145)

**Verdict: PASS WITH FLAGS.** The code is mergeable. All three gates run clean, checks 4 to 7
hold, both discrimination mutations fail a test, and check 8 (build tolerance) is now verified
rather than flagged. TC1 to TC3 stay BLOCKED on the owner setting the DSN on Vercel, so **#145
stays OPEN** until the owner confirms them.

- **Session:** fresh, independent verifier. Did not implement the slice.
- **Branch:** `feat/145-error-tracking` at `52ac798`. **Base:** `origin/master` at `265649b`.
- **Rigor:** lightweight (two anchored behaviours, R5 and R6). No UC, no AC ids.
- **Tree discipline:** two source files were mutated for the discrimination checks, each backed up
  first and restored byte-identical (hashes re-matched). The build probe (check 8) rewrote
  `tsconfig.json` and wrote an output tree into the repo; both were cleaned. `git status --short`
  is empty and `HEAD` is unchanged at `52ac798`.

## Gates

| # | Command | Exit | Result |
|---|---------|------|--------|
| 1 | `pnpm check` | 0 | PASS. Two warnings only (`services/actions.ts`, `messages.ts`), both pre-existing. The new files add none. |
| 2 | `pnpm test:anchored` | 0 | PASS. 69/69 across 10 files. `error-tracking.test.ts` runs 4 tests. `criteria-isolation` 9/9 green. |
| 3 | `BASE=origin/master pnpm blocklist` | 0 | PASS. "pass (3 commits checked against origin/master)". No `--color-` added under `src`. |

## Behaviour checks

**Check 4 — R5 fail-open boot. PASS, discriminates.**
`register()` imports and calls `checkEnv()` on the nodejs runtime before `initSentry()`
(`instrumentation.ts:28-31`), so the boot check stays fail-closed. `initSentry()` returns early
when neither `SENTRY_DSN` nor `NEXT_PUBLIC_SENTRY_DSN` is set (`:14-15`), so a missing key never
crashes the boot. Discrimination: removing the DSN guard so `Sentry.init` always runs made the
test "resolves without initializing Sentry when no DSN is set" FAIL (Sentry.init called once;
`1 failed | 3 skipped`, exit 1). Restored.

**Check 5 — R6 PII scrub. PASS, discriminates.**
`scrubEvent` (`error-scrub.ts:35-54`) redacts phone and email across `message`, each
`exception.values[].value`, `request.query_string`, `request.data`, and each `breadcrumbs[].message`.
Discrimination: weakening `redact` to a pass-through made both R6 scrub tests FAIL
(`2 failed | 2 skipped`, exit 1). Restored.

**Check 6 — onRequestError exported. PASS.**
`instrumentation.ts:38` exports `onRequestError = Sentry.captureRequestError`.

**Check 7 — No hallucinated dependency. PASS.**
`@sentry/nextjs@^11.10.0` in `package.json`, `11.10.0` in `pnpm-lock.yaml`, `11.10.0` installed.
The `./config` subpath exists in the package exports, and `withSentryConfig` resolves as a
function. `next.config.ts` imports it from `@sentry/nextjs/config`.

**Check 8 — Build tolerance. PASS (upgraded from flag).**
`next build` was run with `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, and `SENTRY_AUTH_TOKEN` forced
empty. It exited 0, compiled successfully, and prerendered all 58 static pages with no Sentry or
source-map error. So `withSentryConfig` is build-tolerant without the DSN or the auth token, which
is the exact concern the prompt raised. Note: `next build` is not side-effect-free on the tree — it
rewrites `tsconfig.json`'s `include` array, and because Next forces `distDir` relative to the
project root, an absolute `NEXT_DIST_DIR` landed its output inside the repo. Both were cleaned and
the tree confirmed clean.

## Adversarial checks (beyond the prompt)

- **Client capture is scrubbed too.** `instrumentation-client.ts` wires the same `scrubEvent` through
  `beforeSend`, DSN-guarded and fail-open, and exports `onRouterTransitionStart`. `global-error.tsx`
  reports through `Sentry.captureException`, which passes through that client `beforeSend`. So the
  TC2 client path does not leak raw PII. No finding.
- **Redaction order is safe.** `redact` replaces email before phone, so an email's digits cannot be
  re-matched as a phone. The phone rule redacts only runs of 7+ digits, so short ids survive. Both
  are pinned by the R6 test.
- **beforeSend returns the event.** Both inits return the scrubbed event, so the scrub never drops a
  report.

## Flags

- **F1 — TC1 to TC3 BLOCKED (human, runtime).** These need a real Sentry destination and a deployed
  environment with the DSN set. A code verifier cannot perform them. Per the #101 and #140
  precedent, **#145 stays OPEN** until the owner confirms them. Note: the local `.env.local` already
  carries a Sentry DSN, auth token, org, and project; this proves local provisioning, not that the
  Vercel preview or production has the DSN set, which is the gating condition.
- **F2 — scrub wiring is unpinned (coverage, low risk).** The R6 test pins `scrubEvent` and `redact`
  as pure functions. No anchored test asserts that the two client-side inits
  (`instrumentation-client.ts`, and by extension `global-error.tsx`) wire `beforeSend` to the scrub.
  Removing `beforeSend` from the client init would leak client-side PII and no gate would catch it.
  A grep confirms both inits reference `scrubEvent` today.
- **F3 — scrub handles only string `request.data` (defense-in-depth, low risk).** A structured
  (object) request body would pass through unredacted. Low risk here because the config does not set
  `sendDefaultPii`, so the SDK does not attach request bodies by default. `beforeSend` is the last
  line of defense if that changes.
- **F4 — build probe mutates the tree (trajectory, process).** `next build` edits `tsconfig.json`
  and writes its output under the project root. A future verify prompt should warn that check 8 is
  not a read-only probe, and should name a `.gitignore`d output path.

## Human checks (owner, after the DSN is set on Vercel) — the TCs

| TC | Check | Status |
|----|-------|--------|
| TC1 | A triggered server error reaches Sentry within a minute, carrying no raw phone or email | **EXECUTED 2026-11-01 — initially FAIL, now PASS after a scrub fix (see below)** |
| TC2 | A client error on the booking page reaches Sentry | Not yet run (#148) |
| TC3 | A Sentry email alert rule reaches the owner on the new issue | Not yet run (#149) |

## TC1 executed 2026-11-01 — R6 breadcrumb-data leak found and fixed

The owner provisioned the Sentry project (`showup-19/sentry-carmine-plank`, EU region) and ran TC1
against a local dev server (the DSN resolves via `NEXT_PUBLIC_SENTRY_DSN`; the server init falls
back to it). A throwaway route threw an error carrying a phone and an email. The event reached
Sentry, but a full-event scan found **raw personal data the scrub had missed**:

1. **Real gap — console breadcrumb `data`.** Sentry's default console breadcrumb integration
   records the logged `Error` under `breadcrumbs[].data.arguments`, keeping its raw `message` and
   `stack`. The scrub redacted `breadcrumbs[].message` but did not recurse into `breadcrumbs[].data`,
   so the personal data survived there. This reproduces in production wherever an error whose
   message carries personal data is logged to the console — the exact "Twilio rejected +44…" case
   the scrub's own comment cites. This confirms verify flags F2 and F3: the scrub's field coverage
   was narrower than R6 requires.
2. **Test artifact — stack-frame source context.** The first throwaway route hardcoded the personal
   data in a string literal, so Sentry's source context echoed it. Production source does not hold
   customer data, so this is not a real leak; the test was redesigned to inject the data at runtime.

**Decision (owner, 2026-11-01): fix the scrub.** `src/lib/error-scrub.ts` gained `deepRedact`, a
recursive string-leaf redactor, now applied to `breadcrumbs[].data` and to an object `request.data`
(closing F3's structured-body case too). `tests/anchored/error-tracking.test.ts` gained a fifth
test that pins the nested-breadcrumb and object-body scrub; it fails when `deepRedact` is neutered.

**Re-run: PASS.** A second event carried `[email]` and `[phone]` in the exception value **and** the
breadcrumb data; a full-event scan found zero occurrences of the raw email domain or phone digits
(the only `test@` hits were the `@playwright+test` dependency path in module metadata). Gates stay
green: `pnpm check` 0 errors, `pnpm test:anchored` 70/70, `BASE=origin/master pnpm blocklist` pass.

**Owed:** this is a code change to an anchored R6 behaviour, made in an assist session by the agent
that proved it — so a **fresh-session independent re-verify of amended R6 is owed before merge**
(new discrimination: neuter `deepRedact`, confirm the fifth test fails). TC2 (#148) and TC3 (#149)
remain unrun. **#145 stays OPEN.**
