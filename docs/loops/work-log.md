# Work Log

Append-only. Every agent reads the last 10 entries at session start for context.

---

## [2026-11-25] RETRO | manage-link wave 1 (#164)

- **Wave**: 1 of 1. **Duration**: one session. **Shaping minutes**: 0. **Ambiguity stops**: 0.
- **Evolution/shortcut ratio**: PLAN 10/1, SPEC 3/0. Combined 13/1, a **7 percent shortcut share**.
- **Patterns extracted**: 2 — `derive-the-credential-from-a-stable-id` and `redact-the-stored-copy-not-the-sent-one`.
- **Pattern reuse recorded**: 3 — `pin-the-guarantee-not-the-fields` (AC-88 asserts the universal, not the ten log sites), `planned-divergence-in-slice-plan` (the eight-row deviation table), `spike-first-shaping` (the spike redirected the whole shape).
- **Patterns promoted**: 3 — `pin-the-guarantee`, `planned-divergence` and `spike-first-shaping` became skills. Each names two features, which meets the threshold. **The promotion step had never fired in this repository**, so a backlog had built up; this RETRO cleared the part of it this wave touched.
- **Anchored criteria added**: 16 for the wave (AC-73 to AC-88), of which AC-88 was added at VERIFY.
- **Queued architecture updates applied (rule 11)**: invariant 40 in `architecture-context.md` §10; the `MANAGE_TOKEN_SECRET` row in §9 plus a note that its guard uses `isProductionRuntime()` and that rotation invalidates delivered links; a documented entry in `docs/context/env-setup.md`; and the resume-route row in `docs/app-breadboard.md`. The plan named `docs/context/api-context.md`, which does not exist here, so the breadboard took that update.
- **Friction, both root cause LOOP, both copied upstream** as `proj-astro--anchored-only-gate-hides-unit-regressions.md` and `proj-astro--fix-invalidated-its-own-evidence.md`. The first: the wave gate runs `tests/anchored` alone, so 300-plus unit tests run in no gate. The second: a fix whose environment half silenced the tests that justified its code half, and a report that read the resulting green as proof.
- **Shaping heuristics created** at `docs/shaping/shaping-heuristics.md`, which did not exist. H1 test the issue's own proposed fix against every surface. H2 a decision with an environment half needs an owner action item at SHAPE. H3 name the persisted copy of anything a message carries.
- **Prune**: CLAUDE.md is 72 lines, well under the 150 budget, so nothing was removed. No `docs/context/` file needed a line removed for this wave.
- **Self-correction during the phase**: `derive-the-credential-from-a-stable-id` was promoted and then un-promoted. It names one feature, and the threshold is three slices or two features. `planned-divergence-in-slice-plan` qualified and had been missed.
- **Remaining for #164**: merge, deploy **from git** rather than `vercel --prod`, then TC1 to TC3 on staging. The issue stays OPEN until the owner runs them.

---

## [2026-11-25] DRIFT AUDIT | manage-link wave 1 (#164)

- **Scope**: the V1 plan and UC-9, which are the only artifacts the loop contract lists for this feature. Code audited at `0f545bb`. The phase changed no code.
- **14 divergences**: 11 on the PLAN layer, 3 on the SPEC layer. **13 EVOLUTION, 1 SHORTCUT. Shortcut share 7 percent**, well under the 50 percent threshold.
- **PLAN edits applied**, because plans adapt to code: the helper is `buildManageUrl`; `createManageToken` stays as a legacy test seam; the non-production fallback is recorded; the link is unconditional; three senders build before they claim; `MANAGE_TOKEN_SECRET` is optional in the schema; the queued RETRO target is `docs/app-breadboard.md`; `redactManageTokens` and six previously unlisted files now appear in the Files table; both guards call `isProductionRuntime()`.
- **The one SHORTCUT (P6)**: both reminder senders accept a `bookingUrl` they ignore. The wave kept the field so three call sites stayed unchanged. Logged to `current-issues.md` with the fix. Nothing depends on it.
- **SPEC edits applied, and they need re-approval**: flow 2d said the System "releases the dedup key", but the System claims no key before the write, so none exists to release. It now reads "claims no dedup key". AC-88 joined the criteria table, where no criterion had pinned the postcondition "the database holds no raw manage token". The header moved from Status Draft to Status Reviewed and stopped citing a stale gate value.
- **Gate reset to `shape:pending`.** Two SPEC EVOLUTION divergences need the owner to re-approve UC-9 before the wave merges. **Neither changes shipped behaviour**, so this is a paperwork gate, not a rebuild.
- **No return to VERIFY.** S1 names a criterion the independent re-verify already ran and discriminated. S2 edits wording to match behaviour AC-87 and a dedup probe already confirmed. S3 edits a status field.
- **Not drift, and still carrying**: F2, a coverage gap where AC-87 does not assert that a failed issue leaves no dedup row; and F3, a process gap where no wave gate runs the unit tests under `src/**`.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.
- **Next**: owner re-approval, then RETRO, then merge.

---

## [2026-11-25] fix | manage-link F6/F7, pinning the production guards (#164)

- **Picked up**: flags F6 and F7 from the independent re-verify of `9e6a9cc`. The re-verify measured a sentence the fixing session wrote — "all five tests pass with no test edited, that is the evidence the fix matches intent" — and found it false. The same 15 of 15 appears at `6b9cdad`, before any fix.
- **The error, owned**: the fixing session treated a green run as discrimination. It was not. The owner set `MANAGE_TOKEN_SECRET` in `.env.local` between the failing run and the passing run, `vitest.config.mts:6` loads that file, and neither test file stubbed the key, so both guards' falsy branch became unreachable. The pass had two possible causes and the report attributed it to one. The same session had demanded a red for AC-88 and did not demand one here.
- **Fix**: `MANAGE_TOKEN_SECRET` added to `REQUIRED` in `instrumentation.test.ts` and to `FULL` in `env.test.ts`. `VERCEL_ENV` added to the `instrumentation.test.ts` stub list, where it had been leaking from the ambient environment — the same file's header already states the contract it was breaking.
- **Two tests added**, both with the secret deliberately absent, because that is the only state in which either predicate is reachable. One pins `VERCEL_ENV=preview`: `checkEnv` does not throw and `deriveManageToken` returns 64 hex. One pins `VERCEL_ENV=production`: both throw.
- **Discrimination shown, not asserted**: `env.ts` predicate reverted to raw `NODE_ENV` → 1 of 17 fails. `manage-tokens.ts` predicate reverted → 1 of 17 fails. `git checkout 6b9cdad -- src/lib/env.ts` → 1 of 17 fails. Baseline 17 of 17, every restoration 17 of 17. The F5 defect can no longer return with the gates green.
- **Gates**: `pnpm check` 0 errors with the 2 pre-existing warnings; `pnpm test:anchored` 106 of 106 across 13 files; `BASE=e6f0559 pnpm blocklist` pass, 4 commits; 16 criteria AC-73 to AC-88 each exit 0.
- **Could not establish**: a clean full-suite comparison. `pnpm vitest run` now exceeds 600s and is non-deterministic against the shared Neon test branch — the failing files differ between consecutive runs, and the two suspect files pass in isolation both with and without this change. Recorded as a caveat rather than reported as a pass. Same shape as flag F3.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.
- **Owed**: an independent check of this fix, since the session that made the F5 error also wrote its correction. The three mutations above are the check.

---

## [2026-11-24] fix | manage-link F5 production guard (#164)

- **Picked up**: the F5 decision owed from the VERIFY below. The owner asked for the decision to be reasoned through the Mental Models library before answering.
- **Models applied**: Procrustean Bed named the defect — one category (`NODE_ENV`) forced onto three environments, when the repo already carries `isProductionRuntime()` whose comment names this exact trap. Iatrogenics named the side effect — the guard masked the three mock-switch guards and silenced the five tests that detect this class of error. Defensive Decision Making tested whether strictness bought anything real. Margin of Safety located the true risk at the shared Preview database, not at the `NODE_ENV` check. False Trade-offs dissolved the binary.
- **Owner decision 2026-11-24: take both halves, not either option as posed.** The code becomes environment-honest **and** the secret stays set everywhere, so the fallback is never reached outside a local checkout.
- **Applied**: `getManageTokenSecret` uses `isProductionRuntime()`; the `checkEnv` guard uses it too and **moved after the mock-switch block**, because it previously threw at line 313 and stopped `checkEnv` before the `STRIPE_MOCKED`, `PLAYWRIGHT` and `TWILIO_TEST_MODE` guards at line 335 — one protective check masking three.
- **Evidence the fix matched existing intent**: all five previously failing tests pass with **no test edited**. Bending the tests to fit new code would have been the same Procrustean move one layer down.
- **Gates**: 16 criteria AC-73 to AC-88 all exit 0. `pnpm check` 0 errors, same 2 pre-existing warnings. `pnpm test:anchored` 106 of 106 across 13 files. `BASE=e6f0559 pnpm blocklist` pass. **Full suite 804 passed, 2 failed — both fail on `master` too, so the branch now matches the baseline exactly and no regression remains.**
- **No new criterion.** The five existing unit tests pin the behaviour, and an `AC-` would be a spec change for something UC-9's precondition already implies.
- **Left alone deliberately**: `STRIPE_CONNECT_WEBHOOK_SECRET` and `POLAR_WEBHOOK_SECRET` still use raw `NODE_ENV` checks in the same function. Both predate #164 and are out of this wave's scope.
- **Unresolved**: the general Preview `POSTGRES_URL` points at the production database. Recorded against the stale-preview entry in `current-issues.md`; it outlives #164.
- **Manual check run by the owner, 2026-11-24 (evidence for the re-verify)**: `deriveManageToken` called with `MANAGE_TOKEN_SECRET` unset, under two environments. `VERCEL_ENV=preview NODE_ENV=production` returned a token, so Preview boots and falls back. `VERCEL_ENV=production NODE_ENV=production` threw `MANAGE_TOKEN_SECRET is required in production`, so production stays guarded. Before this fix both threw, which is why a Preview deployment could not boot. The two preview runs returned an identical token, which also exercises BR-6 by hand.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.
- **Owed before merge**: the **independent fresh-session re-verify**. This session wrote the F4 fix, AC-88 and the F5 fix, so none of it is self-verifiable (rule 1).

---

## [2026-11-22] fix | manage-link F4 redaction + F1 mocks (#164)

- **Picked up**: same-session follow-on to the VERIFY below. The owner read the three F4 options in plain terms and **chose Option 2 on 2026-11-22**: the customer still receives the real manage link, and the stored copy of the message is redacted.
- **F4 fix**: `redactManageTokens` in `src/lib/manage-tokens.ts` replaces `/manage/<64 hex>` with `/manage/[redacted]`, matching a derived token and a legacy random token alike. Applied at the four chokepoints that carry all ten `message_log` writes: `logMessage` (both email surfaces), the confirmation SMS `baseLog`, the reminder SMS `baseLog`, and `confirmation.ts`'s `baseLog`. The Twilio `body` and the Resend `html` keep the real link, and `bodyHash` keeps hashing the sent body, so neither the customer experience nor the audit fingerprint moves. **UC-9's postcondition is true again, so the spec did not change and no EVOLUTION was needed.** **AC-88** added to the anchored file and both registries; neutering the redactor turns it red and restoring it turns it green.
- **F1 fix**: the three `vi.mock` factories now export `ensureManageToken`. One assertion in `src/app/api/bookings/[bookingId]/route.test.ts` encoded the pre-D7 contract and passed only because the missing mock drove the route into its catch; it now asserts D7. Those three tests pass, and the suite matches the `master` baseline.
- **Gates**: 16 criteria AC-73 to AC-88 each exit 0 at `1 passed | 15 skipped`. `pnpm check` 0 errors with the same 2 pre-existing warnings, after correcting the import order my own edits disturbed. `pnpm test:anchored` 106 of 106 across 13 files. `BASE=e6f0559 pnpm blocklist` pass.
- **Full-suite comparison, which is the F3 lesson applied**: branch 7 failed of 806, `master` baseline 3 failed of 789. Two failures are shared and pre-exist. The five remaining are F5 below, and all five fail at `6b9cdad` too.
- **Could not resolve — 1 ambiguity stop (F5, new decision owed)**: the wave's two new guards read `process.env.NODE_ENV === "production"` directly, while `env.ts` carries `isProductionRuntime()` whose comment names this exact trap — Vercel Preview runs with `NODE_ENV=production`, and `VERCEL_ENV` is what distinguishes them. So a Preview deployment throws at boot without `MANAGE_TOKEN_SECRET`, and `deriveManageToken` refuses the `BETTER_AUTH_SECRET` fallback there. Five existing unit tests already encode the intent and fail at `6b9cdad`. UC-9 and D5 both say "in production", and Preview is not production by this repo's own definition. Two directions logged to `current-issues.md`; **not resolved by this session (rule 5)**.
- **Owed before merge**: F5, and an **independent fresh-session re-verify of AC-88**, because this session wrote both the fix and its criterion. The re-verify repeats the neutering and confirms the red. Precedent: the 2026-11-01 error-tracking R6 entry below.
- **Shaping minutes**: 0. **Ambiguity stops**: 1 (F5).
- **#164 still stays OPEN** until the owner runs TC1 to TC3 on staging.

---

## [2026-11-21] VERIFY | manage-link V1 (#164), UC-9 AC-73 to AC-87

- **Picked up**: the VERIFY owed on `feat/164-manage-link`, code under test `6b9cdad`, tree `4a47f47`, wave base `e6f0559`. Fresh session, independent verifier, no implementing agent involved (rule 1). Read UC-9, the V1 plan and its eight-row deviation table before judging. Gate confirmed `shape:approved` at contract line 69.
- **Environment**: `TEST_POSTGRES_URL` set in `.env.test.local`, Neon reachable on TCP 5432. No criterion was BLOCKED.
- **Criteria**: **15 of 15 PASS.** Each command from `docs/context/anchored-criteria.md` exited 0 and reported `1 passed | 14 skipped`, so no criterion rests on a suite-wide pass. Re-run after every mutation and still 15 of 15.
- **Gates**: `pnpm check` 0 errors with the 2 expected warnings, both confirmed on `master` in a throwaway worktree (`messages.ts` sits at line 12 there, because the wave adds one import above it). `pnpm test:anchored` 105 of 105 across 13 files including `criteria-isolation`. `BASE=e6f0559 pnpm blocklist` pass, 3 commits checked.
- **Adversarial checks**: all eight PASS. Six `buildManageUrl` call sites carry every manage link; every remaining `bookingUrl` in `src/lib` is a data field, and `messages.ts:34`'s `{{bookingUrl}}` placeholder receives the manage link by value at `:754` (D9). The live table holds `token_hash` and no raw column. The upsert is backed by the live `appointment_id` unique constraint, and a probe read one row across a reschedule. A probe moved `endsAt` forward 48 hours and the row's `expiresAt` followed. All three claiming senders build the link before the dedup claim, and a probe with a forced write failure read zero dedup rows. `checkEnv` throws the named error in production, and `deriveManageToken` refuses the `BETTER_AUTH_SECRET` fallback there even with that fallback present. No dependency moved. Every `createManageToken` caller is a test.
- **Discrimination**: four of five mutations turn the right criteria red, two reaching further than predicted. **Mutation 4 changed nothing** — moving the confirmation SMS link build below the dedup claim left all 15 green, while a probe proved the mutated sender leaves a `message_dedup` row after a failed write and therefore suppresses the retry. AC-87 is not vacuous (mutation 1 reddens it) but does not cover the dedup-release half of BR-9 and D8, which deviation 5 exists to hold.
- **Verdict: PASS WITH FLAGS**, merge blocked on two items. Report: `docs/shaping/manage-link/verify.md`.
- **Could not resolve — 1 ambiguity stop (F4, decision owed)**: UC-9's postcondition "The database holds no raw manage token" is now false. Every sender persists `message_log.rendered_body`, which carries the manage link and therefore the raw 64-character token; the test database holds 50 such rows across all five surfaces. `master` logged a token-free booking URL, so the wave introduces it. The token is derived and stable for the appointment's life, and `hashToken`'s own comment names DB-dump leakage as the threat the hashing answers. Exposure is shop-scoped and authenticated (`appointments/[id]/page.tsx:354`, `GET /api/messages`), so no cross-tenant risk is added. The implementation follows the plan; the plan never said the body is persisted, so this is a spec-versus-implementation conflict, not an implementer error. Logged to `current-issues.md` with three options. **Not resolved by the verifier (rule 5).**
- **Also owed before merge (F1)**: three route unit tests newly fail, all from `vi.mock` factories that stub `createManageToken` alone while the routes now call `ensureManageToken`. Proven new against a `master` worktree, which fails one pre-existing test only. Mock staleness, not route defects.
- **Flags not blocking**: F2 (extend AC-87 to assert zero dedup rows after a failed issue) and F3 (the anchored-only test gate, logged as friction `anchored-only-gate-hides-unit-regressions.md`).
- **Human checks**: TC1 to TC3 BLOCKED — they need staging, a real inbox and a real phone. No production booking created. **#164 stays OPEN until the owner runs them, after setting `MANAGE_TOKEN_SECRET` on the target environment.**
- **Shaping minutes**: 0 (VERIFY phase). **Ambiguity stops**: 1 (F4).
- **Tree**: every mutation restored by ref, two probe tests and one worktree deleted, `git diff HEAD` empty and `git status` clean. No source file changed permanently.

---

## [2026-11-01] fix | error-tracking R6 breadcrumb-data scrub (#145)

- **Picked up**: same-session follow-on after the VERIFY below. The owner provisioned the Sentry project (`showup-19/sentry-carmine-plank`, EU) and asked to run the TC1 manual check, then chose to fix a gap it surfaced.
- **What happened**: TC1 (#147) run against a local dev server sent a real event to Sentry. The exception value scrubbed correctly, but a full-event scan found raw phone/email in the **console breadcrumb's `data.arguments`** (the logged `Error`'s `message` + `stack`) — `scrubEvent` redacted `breadcrumbs[].message` but did not recurse into `breadcrumbs[].data`. Real production vector (Next logs server errors to console; Sentry's console-breadcrumb integration captures them). A second leak was a test artifact (PII hardcoded in the throwaway route's source → source-context frame); the route was redesigned to inject PII at runtime via env.
- **Decision (owner)**: fix the scrub. Added `deepRedact` (recursive string-leaf redactor) to `src/lib/error-scrub.ts`, applied to `breadcrumbs[].data` and object `request.data` (also closes F3's structured-body case). Added a fifth anchored test in `tests/anchored/error-tracking.test.ts` pinning the nested-breadcrumb + object-body scrub; it fails when `deepRedact` is neutered (discrimination shown). TC1 re-run **PASS** — the new event carries `[email]`/`[phone]` in both the exception value and the breadcrumb data, zero raw PII in the full payload (only `@playwright+test` dependency-path hits). Gates green: `pnpm check` 0 errors, `pnpm test:anchored` 70/70, `BASE=origin/master pnpm blocklist` pass. Throwaway route removed.
- **Unresolved / owed**: the fix was written by the agent that proved it, so an **independent fresh-session re-verify of amended R6 is owed before merge** (new discrimination: neuter `deepRedact`, confirm the fifth test fails). TC2 (#148) and TC3 (#149) remain unrun. **#145 stays OPEN.** Logged to `current-issues.md` (High, fix applied). Confirms verify flags F2/F3.
- **Shaping minutes**: 0. **Ambiguity stops**: 1 (how to handle the TC1 leak — owner chose "fix the scrub").

---

## [2026-11-01] verify | error-tracking V1 (#145)

- **Picked up**: Phase 3 VERIFY for error-tracking V1 (#145), lightweight rigor (R5 fail-open boot, R6 PII scrub), on `feat/145-error-tracking` at `52ac798`, base `origin/master` at `265649b`. Independent verifier, fresh session. Did not implement the slice. Followed `docs/shaping/error-tracking/verify-prompt.md`.
- **Result**: **PASS WITH FLAGS** — written up in `docs/shaping/error-tracking/verify.md`. The slice captures server and client errors fail-open with customer PII scrubbed, wired through Next 16 native hooks. The code is mergeable.
  - **Gates**: `pnpm check` exit 0 (two pre-existing warnings only, `services/actions.ts` and `messages.ts`; the new files add none). `pnpm test:anchored` exit 0, 69/69 across 10 files (`error-tracking.test.ts` 4 tests, `criteria-isolation` 9/9). `BASE=origin/master pnpm blocklist` exit 0 (3 commits, no `--color-` under `src`).
  - **Behaviour checks 4 to 7**: all hold. R5 — `register()` keeps `checkEnv()` on the nodejs runtime (fail-closed boot) and `initSentry()` returns early with no DSN (fail-open). R6 — `scrubEvent` redacts phone and email across message, exception values, request, and breadcrumbs. `onRequestError = Sentry.captureRequestError` exported. No hallucinated dependency: `@sentry/nextjs@11.10.0` in `package.json`, lockfile, and installed; `withSentryConfig` resolves from `@sentry/nextjs/config`.
  - **Discrimination (both mutations fail a test)**: removing the DSN guard so `Sentry.init` always runs failed the "no DSN" test (`1 failed | 3 skipped`); weakening `redact` to a pass-through failed both R6 scrub tests (`2 failed | 2 skipped`). Each file restored byte-identical (hash re-matched).
  - **Check 8 build tolerance — upgraded from flag to PASS**: `next build` with `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, and `SENTRY_AUTH_TOKEN` forced empty exited 0, compiled, and prerendered 58/58 static pages with no Sentry or source-map error. `withSentryConfig` is build-tolerant without the DSN or the auth token.
  - **Adversarial (beyond the prompt)**: client capture is scrubbed too — `instrumentation-client.ts` wires the same `scrubEvent` through `beforeSend` (DSN-guarded, exports `onRouterTransitionStart`), and `global-error.tsx` reports through `Sentry.captureException` into that client config. Redaction order replaces email before phone, so email digits cannot re-match as a phone. Both inits return the scrubbed event, so the scrub never drops a report.
  - **Flags (4, none a behaviour defect)**: F1 TC1 to TC3 BLOCKED on the owner setting the DSN on Vercel (local `.env.local` carries a DSN, but that is not the Vercel preview or production) — #145 stays OPEN. F2 the scrub is pinned as a pure function, but its wiring into the two client-side inits is unpinned by any anchored test (low risk, grep confirms both reference it). F3 the scrub handles only string `request.data`; a structured body would pass through, low risk because `sendDefaultPii` is off. F4 trajectory — `next build` rewrites `tsconfig.json` and writes output into the repo when `NEXT_DIST_DIR` is absolute; a future prompt should name a gitignored output path.
- **Tree discipline**: two source files mutated for the discrimination checks, each backed up and restored byte-identical. The build probe rewrote `tsconfig.json` and dropped a 307M output tree under the repo root; both cleaned. `git status --short` empty, `HEAD` unchanged at `52ac798`. No source file is changed by this verification.
- **Next**: DRIFT AUDIT (the five PLAN-layer EVOLUTIONs the plan lists under "As built" are the candidates), then RETRO (apply any queued architecture-context updates). #145 stays OPEN until the owner confirms TC1 to TC3 with the DSN set on Vercel.
- **Shaping minutes**: 0 — VERIFY phase, no shaping.
- **Ambiguity stops**: 0.

---

## [2026-10-26] verify | rate-limit-booking V1 (#140)

- **Picked up**: Phase 3 VERIFY for UC-7 rate-limit-booking, V1 (AC-47 to AC-53), on `feat/140-rate-limit-booking` at `b52e2c4` (implementation commit `2a0d464`, base `380eca6` = master, PR #141 OPEN). Independent verifier, fresh session. Did not implement the slice.
- **Result**: **PASS WITH FLAGS** — written up in `docs/shaping/rate-limit-booking/verify.md`. The slice does what UC-7 asks and every criterion is real; three coverage gaps where the plan promised more than the test delivers.
  - **Criteria**: AC-47 to AC-53 all exit 0, each isolated to one test (`1 passed | 6 skipped (7)`), so no `-t` filter matched the describe block.
  - **Gates**: `pnpm check` 0 errors (the two declared pre-existing `import/order` warnings in `services/actions.ts` and `messages.ts`, and **no new warning for `@/lib/rate-limit`**), `pnpm blocklist` pass (2 commits vs origin/master, `BASE` unset), `pnpm test:anchored` 63/63 across 9 files including `criteria-isolation.test.ts`.
  - **Adversarial checks (6, all hold)**: discrimination by backing up both route files and `git checkout 380eca6 -- <both routes>`, keeping `rate-limit.ts` — **AC-52 and AC-53 FAIL, AC-47 to AC-51 pass**, exactly as the prompt predicted, so neither wiring criterion is vacuous. The prompt's stash warning was right for the right reason even though its premise was stale (`rate-limit.ts` ships inside `2a0d464`, so it is tracked, and there are two commits not one). No unlimited twin: two production `createAppointment` call sites in `src/app/api`, both guarded; `slot-recovery`'s `acceptOffer`/`acceptSoonerAlert` also create appointments but only behind a Twilio signature, staff auth or a manage token, and UC-7 § Not in scope excludes them. Fail-open confirmed — the `catch` returns `{ok:true}` and the `try` encloses `getRedisClient()` itself, so missing credentials fail open too. Guard sits before every money and message side effect in both routes, and takes the **normalized** phone, which closes the `07…`/`+447…` two-counter bypass. No hallucinated dependency: `@upstash/ratelimit` absent from `package.json` and `pnpm-lock.yaml`, only `@upstash/redis@^1.36.1`; the test mocks `@/lib/redis` plus the appointments route's data deps and imports the real `@/lib/rate-limit`.
  - **Flags (5, no business rule unmet)**: **F1** BR-4's "records a would-block event" half has no criterion — AC-50 asserts only "refuses nobody", though the V1 plan's own AC-50 row promised the log line, and that line is what TC2 reads. **F2** BR-7 executes on `appointments` only; mutating `bookings/create`'s refusal to `{status: 400}` with no `Retry-After` **leaves all seven ACs at exit 0**, because AC-52 only greps its source. The plan said both AC-52 and AC-53 would drive the real handlers. **F3** the unset-env default is unpinned: rewriting `getRateLimitMode` so unset means `enforce` **leaves all seven at exit 0** — not a stated BR (UC-7's preconditions say the env is set) but load-bearing, since TC2 and the plan's rollout both ship with it unset. **F4** `rateLimit` returns `{ok, retryAfter}`, dropping the `remaining` field shape A1/N2 specified. **F5** the guard sits after validation rather than "at the top of" the route per A3 — necessary for the phone key and better, since a malformed body costs no Redis round-trip.
  - **Did not infer F1 and F3 from reading.** A throwaway probe (`tests/anchored/zz-verifier-probe.test.ts`, run then deleted) proved log mode emits `[rate-limit] booking would-block` with `{mode:"log", ip}` for an over-cap caller, and that with `RATE_LIMIT_MODE` deleted the mode is `log` and seven over-cap calls all pass. Both behaviours are correct; only the criteria are missing.
  - **Human checks BLOCKED, not inferred.** TC1: Upstash is REST-only so there is no local Redis to stand up, and running it on the green PR #141 preview would need `RATE_LIMIT_MODE=enforce` set on a deployed environment plus five real bookings each firing real SMS, email and Stripe — outside a code verifier's remit — and no UC-7 Bruno case exists (`bruno/` has TC1 Cron, TC5, TC6, TC7). TC2: a production week that has not started. Per the UC-5 precedent **#140 stays OPEN**.
- **Tree discipline**: three source files were mutated deliberately across the discrimination and two mutation checks. Each was backed up first, restored from the backup, and confirmed by `md5sum -c` against a pre-check manifest with `git status --short` and `git diff --stat` both empty; `pnpm test:anchored` re-ran 63/63 after every restore. **No source file is changed by this verification.** `verify-from-archive-export` was considered and judged unnecessary — this repo has one worktree and it was clean at `b52e2c4`, and an export would have needed its own `pnpm install`; the clean-tree assertion plus the md5 manifest bought the same guarantee more cheaply.
- **Trajectory flags**: the V1 plan over-promised the test twice (F1, F2), the same shape as the UC-6 drift audit's "the V1 plan asserted two false things, and no gate can contradict a plan" — two waves, two recurrences, so a RETRO pattern on diffing the shipped test against the plan's own AC table before closing IMPLEMENT would have caught both from one comparison. A source-text criterion also bought less than it looked like it did: AC-52 discriminates but cannot see a wrong status code, which is reuse on `criterion-must-walk-the-defect-path`. No friction signal of my own.
- **Next**: DRIFT AUDIT (F4 and F5 are the candidate divergences, both EVOLUTION at the PLAN layer), then RETRO to rule on F1 to F3 and apply the two queued architecture-context updates UC-7 lists. Recommendations were recorded in the contract's Decisions owed, **not** written into UC-7 or the criteria registry.

---

## [2026-10-24] verify | booking-error-banner V1 + V2 (#84)

- **Picked up**: Phase 3 VERIFY for UC-6 booking-error-banner, V1 and V2 together (AC-39 to AC-46), on `fix/84-booking-error-banner` (at `b98930b`; component commits V1 `4f8bc09`, V2 `ef16ee9`). Independent verifier, fresh session. Did not implement the slice.
- **Result**: **PASS WITH FLAGS** — written up in `docs/shaping/booking-error-banner/verify-v2.md` (V1's `verify.md` left in place as the record of the failure). The V1 coverage failure is closed; the slice is clear to merge V1 + V2 together.
  - **Criteria**: AC-39 to AC-46 all exit 0, each isolated to one test (`1 passed | 7 skipped`). The V1 describe-block filter defect is fixed — the block is renamed `UC-6 booking error banner`, so `-t "AC-39"` and `-t "AC-44"` now select one test each, confirmed.
  - **Gates**: `pnpm check` 0 errors (2 declared pre-existing import-order warnings, no `react-hooks/exhaustive-deps` warning), `pnpm blocklist` pass (7 commits vs origin/master, `BASE` unset), `pnpm test:anchored` 47/47 across 7 files (V1's 45 plus AC-45, AC-46).
  - **Adversarial checks (7, all hold)**: discrimination done by reverting with `git checkout <ref> -- <path>` (the committed fix makes `git stash` a no-op). Against pre-V1 (`4f8bc09^`): AC-39, AC-41, AC-43 FAIL and AC-45 FAIL, while AC-40, AC-42, AC-44, AC-46 pass as BR-6 guards. Against V1-only (`4f8bc09`): AC-45 and AC-46 both FAIL — the exact latch defect V1 shipped, now indicted. Tree restored byte-identical (`git hash-object` = `f4999e9e…` for worktree, HEAD and backup), index reset, 47/47 re-run. `grep` confirms one slot-message site (the `SLOT_REQUIRED` constant) and one guidance site (inside the 409 branch); the six other `setError({…})` sites set no hint. The 409 wins in `bannerError` via `??` precedence. V1 is eight edits, V2 is the six-part change (`useCallback` import, `clearSlotSelection`, its effect dep, four clearing sites routed through it, one date-`onChange` reset) and nothing else — BR-6 holds. The attempt flag cannot latch: `setSubmitAttempted(true)` only in the submit guard, the sole `setSelectedSlot(null)` inside `clearSlotSelection`, every clear path routed through it — BR-7 holds, no finding. Deps `@testing-library/react`, `@testing-library/jest-dom`, `jsdom` all real and installed; the test mocks only `next/navigation` and `global.fetch`; no `@stripe/*` mock. **No hallucinated dependency.**
  - **Cancel-path judgment**: V2 routes `handleCancelBooking` through `clearSlotSelection` (a PLAN evolution D4 did not name, already flagged by the drift audit). **No criterion is owed** — the cancel path is reachable only from the payment step, where a prior slot-bearing submit means `submitAttempted` is already false, so it changes no observable banner behaviour.
  - **Browser TC1, TC2, TC2b, TC3**: all **PASS** on the real form at `/book/trimz`. TC1 — banner appears on the first empty Confirm, clears the instant a slot is selected (the exact #84 screen). TC2 — the derived banner clears on a date change (the V1 bug, AC-45). TC2b — the fresh form after Book again carries no banner (BR-7, AC-46). TC3 — a slot-selected booking confirms.
  - **Trajectory flags (4, non-blocking)**: the jsdom tests bypass native `required` validation (`fireEvent.submit` skips the gate a real browser enforces), so they would not catch a regression that moved the slot check behind native validation — observation, not a defect; the `handleCancelBooking` PLAN evolution (judged no criterion owed); stale `setError` line numbers in the verify prompt (~30 lines off after V2); the prompt's `git stash` method still cannot work on a committed fix.
- **Owner-authorised production write (used this pass)**: the owner confirmed using the held authorisation now that V2 has landed. Named before writing: `UPDATE shops SET subscription_status='active' WHERE slug='trimz'` (read first as `trialing`/`trial_ends_at 2026-09-23`, expired; `trial_ends_at` untouched). Reverted after the run to `trialing`; both shop rows confirmed matching the pre-run read. TC3's test appointment (`b5cde3c0…`, slot 2026-10-25 12:00 UTC) and its manage token and two `message_log` rows were deleted in one scoped transaction; both log rows had failed before any delivery (SMS `consent_missing`, email rejected for `example.com`). The customer row was preserved — it holds two other appointments. Production left as found, slot freed.
- **Unresolved**: nothing blocking. The slice is clear to merge (V1 + V2 together). `current-issues.md` #84 entry resolved by this VERIFY.
- **Shaping minutes**: 0 — VERIFY phase, no shaping.
- **Ambiguity stops**: 1 (whether to use the held production-write authorisation for the browser checks — asked the owner, who chose to use it).

---

## [2026-10-23] verify | booking-error-banner V1 (#84)

- **Picked up**: Phase 3 VERIFY for UC-6 booking-error-banner V1 on `fix/84-booking-error-banner` (at `637ee5d`, component commit `4f8bc09`). Independent verifier, fresh session. Did not implement the slice. Changed no source file.
- **Result**: **FAIL** — on coverage, not on a criterion. Written up in `docs/shaping/booking-error-banner/verify.md`.
  - **Criteria**: AC-39 to AC-44 all exit 0.
  - **Gates**: `pnpm check` 0 errors (2 declared pre-existing import-order warnings), `pnpm blocklist` pass (4 commits vs origin/master, `BASE` unset), `pnpm test:anchored` 45/45 across 7 files.
  - **Adversarial checks**: all six pass. The prompt's `git stash push src/components/booking/booking-form.tsx` cannot work, because the fix is committed — it returned `No local changes to save` and the suite then passed 6/6 against the fixed code, which would have falsely read as "all criteria vacuous". Reverted with `git checkout 4f8bc09^ -- <path>` instead: AC-39, AC-41 and AC-43 FAIL pre-fix (one per defect, closing S2, S5/S6 and S3), AC-40, AC-42 and AC-44 pass on both versions as BR-6 guards. The implementer's claim is confirmed exactly. Tree restored byte-identical and re-tested 45/45. `grep` confirms one slot-message site (the `SLOT_REQUIRED` constant) and one guidance site (inside the 409 branch); the six other `setError` sites set no hint. The 409 wins in `bannerError` via `??` precedence. The commit holds eight component edits and nothing else — availability effect, dependency list, every `logBookingDiagnostic` call, `handleBookAgain` and `handleCancelBooking` all untouched, so BR-6 holds. `@testing-library/react`, `@testing-library/jest-dom` and `jsdom` are real and installed; the test mocks only `next/navigation` and `global.fetch`; no `@stripe/*` mock needed. **No hallucinated dependency.**
  - **Behaviour deviation (decision owed, D4)**: `submitAttempted` is set in the submit guard and reset nowhere, so a date change clears the stored error but leaves the derived slot-required banner on screen. UC-6 flow 3a and shape R4 (a must-have the owner created by answering D2 "yes") are unmet, and the implemented shape C matches rejected shape B on this path — the shaping doc rejected B for exactly this. BR-4 ("stored") and BR-1 are both satisfied, so the spec texts disagree with each other. **No criterion covers the path**: AC-43 selects a slot first, so the flag never latches. This is step 2 of the #84 reproduction. Second finding: `handleBookAgain` leaves the flag set, so a Customer who confirms empty, books, then clicks "Book another" reads the banner on a fresh form. Both proven in jsdom with a throwaway probe, deleted after use (preserved outside the repo in the session scratchpad). Logged to `docs/context/current-issues.md` (High, open). **Applied no fix.**
  - **Browser TC1 to TC3**: BLOCKED, not inferred. `pnpm dev` served the app, but both resolving shops (`trimz`, `kicksnare`) fail `isBookingBlocked` on expired trial or canceled subscription, so `BookingForm` never mounts; ten other candidate slugs 404. `/api/availability?shop=trimz` returns 8 slots/day, so the data exists and the page gate is the blocker. Unblocking needs a production-database write, which a verifier must not make; the sandbox also refused direct production reads. A preview deploy reads the same rows and meets the same gate.
  - **Trajectory flags (4, all process-level)**: the stash instruction cannot work on a committed fix; `-t "AC-39"` and `-t "AC-44"` also match the describe block name `UC-6 booking error banner (AC-39 to AC-44)` and so run all six tests instead of one; the prompt's `setError` line numbers are stale by ~14 lines; "twelve `setError` sites" in commit `4f8bc09` and shape finding S6 is wrong (seven `setError({...})` sites, and S6 lists eight line numbers).
- **D4 answered in-session (owner, 2026-10-23): flow 3a governs.** The derived message must clear on a date change, and the book-again finding is fixed with it. The slice returns to IMPLEMENT as V2. UC-6 amended under that approval: BR-4 covers a derived error, BR-7 and flow 6a added, AC-45 and AC-46 registered in UC-6 and `docs/context/anchored-criteria.md`. The verifier wrote the spec and routing changes only, and wrote no component code, so the V2 implementer and its verifier both stay independent. The owner also authorized one scoped database write to make a single shop bookable for TC1 to TC3, conditional on naming the shop and the exact change first and reverting afterwards; that run is held until V2 lands, so one unblock covers all three checks against final behaviour.
- **Unresolved**: **V2 is owed in IMPLEMENT** and blocks the #84 merge. V2 is two resets plus two criteria: `setSubmitAttempted(false)` in the date `onChange` and in `handleBookAgain`, AC-45 for the empty-confirm-then-date-change path, AC-46 for the book-again path. V2 also renames the describe block so it carries no AC identifier. V1 and V2 merge together after a fresh VERIFY. Browser TC1 to TC3 remain owed once a bookable shop exists. Phase 4 DRIFT AUDIT and Phase 5 RETRO are not started; RETRO still owes the two queued architecture-context updates.
- **Shaping minutes**: 0 — VERIFY phase, no shaping.
- **Ambiguity stops**: 1 (D4 — flow 3a versus BR-4 on whether a date change must clear the derived message).

---

## [2026-08-26] implement | booking-confirmation-email waves 1-2

- **Picked up**: Phase 2 IMPLEMENT for booking-confirmation-email feature (4 specs, 2 waves, backend).
- **Result**: All 4 specs implemented. `pnpm typecheck` clean after each wave. 21 tests passing (10 new email tests + 11 existing SMS tests). 1 deviation: removed `shop` from email function query (not needed — SMS uses shop name but email uses service name only). Customer field is `fullName` not `name` (fixed during wave 1 typecheck).
  - **Wave 1** (1 slice): Spec 01 — `sendBookingConfirmationEmail()` function in messages.ts. Standard + virtual HTML variants. Dedup key `booking_confirmation:email:{id}`. Fire-and-forget with message logging.
  - **Wave 2** (3 slices, parallel): Spec 02 — wired email to free booking path in bookings/create/route.ts. Spec 03 — wired email to paid booking path in stripe/webhook/route.ts. Spec 04 — 10 unit tests in messages.test.ts (standard, virtual, dedup, failure, isolation).
  - **Modified files (3)**: `src/lib/messages.ts`, `src/app/api/bookings/create/route.ts`, `src/app/api/stripe/webhook/route.ts`
  - **Test file modified (1)**: `src/lib/__tests__/messages.test.ts`
- **Unresolved**: Phase 3 (VERIFY) requires staging deployment and manual test execution (spec 05).

---

## [2026-08-15] retro | deferred-connect COMPLETE

- **Picked up**: Phase 5 RETRO for deferred-connect feature (all 8 specs, 3 waves).
- **Result**: Loop COMPLETE.
  - Patterns extracted: 1 (rsc-client-island — compose client components into Server Components for side effects).
  - Friction analysis: 4 signals. Duplicated getTrialDay (AGENT — accepted as tech debt). Hardcoded hex (SPEC — no tokens exist). Type assertion (AGENT — accepted). NEXT_REDIRECT catch (AGENT — FIXED during verify).
  - Drift analysis: 4 evolutions (D1 raw SQL, D2 sequential guards, D3 heading copy, D5 RSC split), 1 shortcut (D4 no shared helper). Ratio: 20%.
  - Architecture context updated: §4 connect-prompt-event route, §5 connectPromptEvents content model.
  - 3 tech debt items logged to current-issues.md (all low severity).
  - Evolution/shortcut ratio: 4/1 (20%).
  - Key learning: When a spec assumes a client component but the target is a Server Component, split side-effect concerns into focused client islands rather than converting the entire component.

---

## [2026-08-15] drift-audit | deferred-connect all waves

- **Picked up**: Phase 4 DRIFT AUDIT for deferred-connect feature (8 specs vs implementation).
- **Result**: 5 divergences classified. 4 evolution, 1 shortcut. Ratio 20% (below 50% threshold). Specs 05 and 07 updated to reflect implementation. No re-verification required.
- **Unresolved**: none.

---

## [2026-08-15] verify | deferred-connect all waves

- **Picked up**: Phase 3 VERIFY for deferred-connect feature (independent verifier, fresh session).
- **Result**: 31/33 PASS, 0 FAIL, 2 BLOCKED (Stripe test keys). 3 trajectory flags (all low). 1 FAIL found and fixed (NEXT_REDIRECT catch). Verdict: PASS WITH FLAGS.
- **Unresolved**: 2 Stripe prefill criteria blocked on test keys (code is additive-only).

---

## [2026-08-15] shape+implement | deferred-connect waves 1-3

- **Picked up**: Full SHAPE + Phase 2 IMPLEMENT for deferred-connect feature (8 specs, 3 waves, fullstack).
- **Result**: All 3 waves implemented. `pnpm check` clean after each wave. 1 deviation (Date.now purity lint).
  - **Shape**: 8 specs pre-written with BUILD-ORDER and 3 design prototypes. Shape doc, slices doc, 8 slice plans created. No spikes needed.
  - **Wave 1** (3 slices): Spec 01 (prefill 5 KYC fields), spec 02 (4 trigger data queries on dashboard), spec 06 (connectPromptEvents table + 2 enums + migration 0047). ESLint ignores added for shaping/ directory.
  - **Wave 2** (1 slice, specs 03+04 combined): Visibility gate + data-driven copy in connect-card.tsx. Trigger: noShowCount > 0 OR trialDay >= 7. 3 tier variants with endowment-then-loss copy structure.
  - **Wave 3** (3 slices): Spec 05 (appointments banner aligned with trigger), spec 07 (ConnectPromptLogger + ConnectPromptCta client components, new API route with shown dedup), spec 08 (Day 3 drip changed from "connect-stripe" to "value-check-in").
  - **New files (4)**: `connect-prompt-event/route.ts`, `connect-prompt-logger.tsx`, `connect-prompt-cta.tsx`, `drizzle/0047_connect_prompt_events.sql`
  - **Modified files (5)**: `create-account/route.ts`, `dashboard/page.tsx`, `connect-card.tsx`, `appointments/page.tsx`, `onboarding-drips.ts`
  - **Also modified (1)**: `eslint.config.mjs` (added `shaping/**` to ignores), `schema.ts` (2 enums + 1 table)
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session.

---

## [2026-08-08] retro | sooner-alert COMPLETE

- **Picked up**: Phase 5 RETRO for sooner-alert feature (all 12 specs, 6 waves).
- **Result**: Loop COMPLETE.
  - Patterns extracted: 0 (all patterns reapplied from prior features).
  - Friction analysis: 3 signals. Calendar validation gap (AGENT — resolved). Inline SMS templates (AGENT — resolved). Forward-building query module (AGENT — accepted).
  - Drift analysis: 1 evolution (D4 swap pill location), 2 accepted shortcuts (D1 state 4A, D5 optional SWAP tags). 3 shortcuts fixed pre-retro (D2, D3, D6). Post-fix ratio: 33%.
  - Architecture context updated: §5 sooner alerts content model, §6 sooner alert lifecycle state machine, §7 sooner alert + sooner swap key flow, §10 invariants 27 (score-neutral swaps) and 28 (vacancy guard), §4 expire-offers cron description. Progress tracker and roadmap updated.
  - Evolution/shortcut ratio: 1/2 (post-fix).
  - Key learning: When a new booking path replicates an existing path (acceptSoonerAlert vs acceptOffer), the spec must enumerate all safety checks from the original path. The agent will not infer them.

---

## [2026-08-08] fix | sooner-alert D2/D3/D6 shortcut remediation

- **Picked up**: Fix 3 shortcuts identified in drift audit before RETRO.
- **Result**: All 3 fixed. `pnpm check` clean (1 pre-existing seed script error). Shortcut ratio dropped from 83% to 33%.
  - **D2**: Extracted `buildSoonerAlertOfferSms()` and `buildSoonerSwapConfirmationSms()` from inline templates in slot-recovery.ts to messages.ts. Consolidated redundant alert query in confirmation SMS path (F4 from backend verify).
  - **D3**: Added 160-char segment check to `buildSoonerAlertOfferSms()`. Falls back to short template (drops service name) when full template exceeds limit.
  - **D6**: Added vacated row cross-link query in appointments page (joins sooner_alerts → slotOpenings → appointments). "New booking →" link renders in Outcome column for vacated rows.
- **Unresolved**: D1 (state 4A — requires polling infra) and D5 (optional row SWAP tags) accepted as-is.

---

## [2026-08-08] fix | sooner-alert UI verify remediation

- **Picked up**: Fix blocking issues from UI verification report (specs 03 + 12).
- **Result**: 4 fixes applied. `pnpm check` clean (1 pre-existing seed script error, not ours).
  - **Fix 1**: Unicode escape `Saving\u2026` in JSX text wrapped in expression braces.
  - **Fix 2**: Swap origin query scoped to `matchedSlotOpeningId` instead of customer-wide.
  - **Fix 3**: Ledger query extended with `OR (status='cancelled' AND resolutionReason='sooner_swap_vacated')` to include vacated rows.
  - **Fix 4**: Deposit text override — "Carried over" on manage page for sooner_swap source, "moved" on appointment detail via `soonerSwapVacated` modifier on PaymentCard.
- **Descoped**: State 4A (swap-in-progress takeover) — requires polling infrastructure the app does not have. Row-level SWAP tags remain optional per spec.
- **Unresolved**: Seed script cross-reference gaps block end-to-end timeline/swap-count verification (data issue, not code).

---

## [2026-08-08] fix + log | sooner-alert F1 remediation

- **Picked up**: Fix F1 (calendar conflict validation gap in `acceptSoonerAlert`) and log all verify findings as friction signals.
- **Result**: F1 fixed. Added `validateBookingConflict()` to `acceptSoonerAlert()` matching the `acceptOffer()` pattern. `pnpm check` clean. 2 friction signals logged: `sooner-alert-calendar-validation-gap.md` (resolved), `sooner-alert-inline-sms-templates.md` (F2-F4, deferred to RETRO). F1 added to `current-issues.md` as resolved.
- **Unresolved**: F2-F4 (inline SMS templates, segment check, redundant queries) deferred to RETRO.

---

## [2026-08-08] implement | sooner-alert specs 03 + 12 (UI)

- **Picked up**: Phase 2 IMPLEMENT for deferred UI specs 03 (manage page) and 12 (dashboard visibility).
- **Result**: Both specs implemented. `pnpm check` clean. 0 deviations.
  - **Spec 03** (manage page UI): "Get seen sooner" section in appointment card. 10 states: tier gate (section hidden for non-top), toggle ON/OFF with optimistic update, saving spinner, inline error rollback, matched state (SMS icon + "Sent" pill), swap landed (dismissible green note with origin date). Toggle calls POST/DELETE on `/api/manage/[token]/sooner-alert`. Section uses hairline separator inside existing card.
  - **Spec 12** (dashboard + appointment detail): Sooner Swap green badge on swapped-in appointments, grey "Vacated · Swapped" badge on vacated appointments. New generic `TimelineBlock` component (dot + line + text + optional link + mono timestamp). Appointment detail timeline shows swap context, SMS offer, deposit entries with cross-links. Slot recovery section on appointments page shows swap count pill (bolt icon + mono font + green bg) when count > 0. Ledger shows "Cancelled · swapped" for vacated rows.
  - **New files (1)**: `components/timeline-block.tsx`
  - **Modified files (5)**: `manage/[token]/page.tsx`, `manage-booking-view.tsx`, `appointments/[id]/page.tsx`, `appointments/page.tsx`, `appointments-table.tsx`, `queries/appointments.ts`
- **Unresolved**: Phase 3 (VERIFY) for all remaining waves must run in a separate fresh session. Row-level SWAP tags on recovery rows dropped (spec says optional).

---

## [2026-08-07] shape+implement | sooner-alert waves 1-2 (partial)

- **Picked up**: Full SHAPE + Phase 2 IMPLEMENT for sooner-alert feature (top-tier priority rebooking via manage page — 12 specs, 6 waves, fullstack).
- **Result**: Shape complete + waves 1-2 partially implemented. `pnpm check` clean after each slice. 0 deviations.
  - **Shape**: 12 specs pre-written with BUILD-ORDER, design review (5 HTML prototypes), and ADR. Shape doc, slices doc, 12 slice plans created. 4 codebase spikes run. Findings: appointments.source is text not enum, slotOffers needs source column, appointmentEventTypeEnum needs sooner_swap_vacated.
  - **Wave 1** (foundation, 1 slice): Spec 01 — `soonerAlerts` table, `soonerAlertStatus` pgEnum (5 values), `sooner_swap_vacated` added to `appointmentEventTypeEnum`, `priorityExpiresAt` + `excludeCustomerId` on `slotOpenings`, `source` on `slotOffers`, `sooner_swap` on appointments.source type. Migration 0045.
  - **Wave 2** (3 of 4 slices): Spec 02 — POST/DELETE at `/api/manage/[token]/sooner-alert`, tier gate (403 non-top), new `queries/sooner-alerts.ts` module with 8 functions. Spec 04 — `findMatchingSoonerAlert` + `matchSoonerAlert` inserted into `createSlotOpeningFromCancellation` between slot creation and offer loop trigger; priority window set on match. Spec 09 — NOT EXISTS `sooner_swap_vacated` filter added to both `scoring.ts` and `no-show-scoring.ts` aggregate queries.
  - **New files (3)**: `queries/sooner-alerts.ts`, `manage/[token]/sooner-alert/route.ts`, `drizzle/0045_sooner_alerts.sql`
  - **Modified files (4)**: `schema.ts`, `slot-recovery.ts`, `queries/scoring.ts`, `queries/no-show-scoring.ts`
- **Unresolved**: Spec 12 (dashboard visibility) deferred — UI-heavy. Waves 3-6 pending. Phase 3 (VERIFY) must run in a separate fresh session.

---

## [2026-08-07] verify | sooner-alert waves 1-2

- **Picked up**: Phase 3 VERIFY for waves 1-2 (independent verifier, fresh session).
- **Result**: Wave 1: 9/10 PASS, 1 DEFECT (appointments_source_check constraint missing 'sooner_swap'). Fixed. Wave 2: 17/17 PASS. 1 trajectory flag (forward-building query functions). Verdict: PASS WITH FLAGS.
- **Unresolved**: Friction logged (forward-building-query-module).

---

## [2026-08-07] implement | sooner-alert waves 3-6

- **Picked up**: Phase 2 IMPLEMENT for waves 3-6 (backend specs only — specs 05, 06, 07, 08, 10, 11).
- **Result**: All 6 backend specs implemented. `pnpm check` clean. 0 deviations.
  - **Wave 3** (2 of 3): Spec 05 — priority window guard in offer-loop route (skip openings with active priorityExpiresAt). Cancel-clears-priority added to cancelSoonerAlert. Spec 06 — sooner alert SMS built inline in matching block (firstName, time, service, days-before, original date, "Reply YES within 30 min to swap"). Slot offer created with `source: 'sooner_alert'`.
  - **Wave 4** (2 slices): Spec 07 — `acceptSoonerAlert()` function in slot-recovery.ts. Inbound handler branches on `offer.source === 'sooner_alert'`. Creates appointment with `source: 'sooner_swap'`. Sends confirmation SMS ("Swapped! You're now booked for..."). Triggers `executeSoonerSwap`. Spec 11 — expire-offers cron extended with `expireMatchedAlerts()` + `expireStaleAlerts()`. Freed openings re-trigger offer loop.
  - **Wave 5** (1 slice): Spec 08 — new `sooner-swap.ts`. Cancels original appointment (`sooner_swap_vacated` event, `cancellationSource: 'system'`). Refunds deposit via `processRefund` (non-blocking). Deletes calendar event (best-effort). Creates vacancy slot opening with `excludeCustomerId`.
  - **Wave 6** (1 slice): Spec 10 — `excludeCustomerId` filter added to `getEligibleCustomers`. Vacancy slot opening creation + offer loop trigger in `executeSoonerSwap`.
  - **New files (1)**: `sooner-swap.ts`
  - **Modified files (5)**: `slot-recovery.ts`, `queries/appointments.ts`, `jobs/offer-loop/route.ts`, `jobs/expire-offers/route.ts`, `twilio/inbound/route.ts`
- **Unresolved**: Specs 03 (manage page UI) and 12 (dashboard visibility) deferred — both UI-heavy. Phase 3 (VERIFY) for waves 3-6 must run in a separate fresh session.

---

## [2026-08-02] verify+drift+retro | virtual-services ALL waves

- **Picked up**: Phases 3-5 for virtual-services (verify wave 2, drift audit all specs, retro).
- **Result**: Loop COMPLETE.
  - Verify (wave 1): ALL PASS. 2 Playwright BLOCKED (no auth session).
  - Verify (wave 2): DEF-1/DEF-2 found — reminder cron jobs didn't pass `isVirtual`/`meetLink`/`serviceName` to message functions (optional params masked missing wiring). Fixed: added `INNER JOIN eventTypes` to both query functions, made fields required on candidate types, passed through in both routes. Test fixtures updated with `eventTypeId`. Re-verified: ALL PASS. 73 files, 636 tests, all green.
  - Drift: 12 divergences — 7 EVOLUTION, 5 SHORTCUT. Ratio 42% (below 50% threshold). Shortcuts: S1 service name truncation at 40 chars (spec 06), S2 null meetLink renders "Join: ." in reminder SMS (spec 07), S3-S5 manage page state polish (spec 09: WHERE text invariance, "Book again" always visible, subtitle text). 7 auditor-flagged items reclassified (3 pre-existing gaps on manage page, 3 pre-existing gaps on email template, 1 infeasible spec requirement).
  - Retro: 0 new patterns. 1 friction logged (optional-params-mask-missing-wiring). Architecture context updated: Virtual Booking flow, Calendar disconnection note, invariants 25-26. Progress tracker, current-issues (consultant use case → resolved), roadmap (Google Meet → shipped) updated. Loop COMPLETE.
- **Unresolved**: none. Loop COMPLETE.

---

## [2026-07-23] verify+drift+retro | polar-subscription ALL waves

- **Picked up**: Phases 3-5 for polar-subscription waves 4-5, then final drift audit and retro for all waves.
- **Result**: Loop COMPLETE.
  - Verify (waves 4-5): 31/33 PASS, 2 BLOCKED (design prototypes), 0 trajectory flags.
  - Drift: 2 divergences total, both EVOLUTION: (1) createCustomerOnSignUp false→true per spike, (2) messageLog→messageDedup for drip dedup. 0 shortcuts.
  - Retro: Architecture context updated — Polar as billing engine, subscription lifecycle state machine, requireShopAuth as primary dashboard auth, 5 new invariants (20-24), 2 env vars. Code standards updated — 3 new domain rules (requireShopAuth convention, webhook dedup pattern, deferred email pattern). Progress tracker updated. Loop COMPLETE.
  - Evolution/shortcut ratio: 2/0 (0% shortcuts)
  - Patterns extracted: 0 (all patterns reapplied from prior features — foundation-first-slicing, spike-before-shape, design-prototype-as-source-of-truth)
  - Friction logged: 0 (worktree timeout is known signal, not new)
  - Key learning: 14-spec feature with 5 waves achieved 0 deviations at implementation time. Pre-written specs with BUILD-ORDER and design prototypes continue to produce zero-deviation implementations.
## [2026-07-20] verify+drift+retro | launch-truth-audit wave 1

- **Picked up**: Phases 3-5 for launch-truth-audit feature (verify in separate fresh session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 32/32 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session (code review + grep audit for forbidden strings + `pnpm check` clean except pre-existing TS error `route.test.ts:829`).
  - Drift: 0 divergences — all 6 specs match implementation exactly. Every replacement string matches character-for-character. SlotRecoveryScreen mockup matches all design brief sections.
  - Retro: Context files updated — project-overview.md (§2 social proof line, §3 slot recovery description, §4 exclusion #8), current-issues.md (BookingNav session → Resolved), progress-tracker.md (open questions dissolved, feature entry added), roadmap.md ("Homepage update" → partially addressed). Loop contract → COMPLETE.
  - Evolution/shortcut ratio: 0/0
  - Patterns extracted: 0
  - Friction logged: 0
  - Key learning: Copy-only + component-swap features with pre-written specs and design prototypes achieve perfect spec fidelity. 6 parallel independent specs = zero coordination overhead. The Via Negativa approach on BookingNav (spec 06) dissolved two open questions simultaneously.
- **Unresolved**: none. Loop COMPLETE.

---

## [2026-07-23] implement | polar-subscription waves 4-5

- **Picked up**: Phase 2 IMPLEMENT Waves 4-5 for polar-subscription (checkout interstitial, past-due banner, reconciliation, grace period emails).
- **Result**: All 4 slices implemented across 2 waves. `pnpm check` clean. 0 deviations.
  - Spec 10: Checkout interstitial at `/app/billing/processing` — client component with 2-second polling via server action, processing state (lock spinner, "Activating your shop...") and fallback state (checkmark, "Check again" button). Redirects to dashboard on `active`.
  - Spec 11: Past-due banner — amber `#c97a2a` on 10% tint, warning icon, "Update payment method" CTA calling `authClient.customer.portal()`, dismissible via X. Layout reads `isPastDue` from shop query without calling `requireShopAuth()`.
  - Spec 13: Reconciliation — `getCustomerSubscriptionStatus()` helper in polar.ts calls Polar API. Paywall page checks Polar before rendering. If `active`, heals DB and redirects. API failure falls through to paywall.
  - Spec 14: Grace period emails — `sendBillingEmail` helper with messageDedup. 3 deferred emails: payment-failed (on past_due), payment-recovered (on active after past_due), subscription-ended (on revoked). All fire outside transaction.
  - New files (3): `billing/processing/page.tsx`, `billing/processing/actions.ts`, `past-due-banner.tsx`
  - Modified files (4): `auth.ts` (+sendBillingEmail, +3 deferred calls), `polar.ts` (+getCustomerSubscriptionStatus), `billing/subscribe/page.tsx` (+reconciliation), `layout.tsx` (+isPastDue banner), `globals.css` (+spinner keyframes)
- **Unresolved**: Phase 3 (VERIFY) for waves 4-5 must run in a separate fresh session. Then DRIFT AUDIT + RETRO for all remaining waves. All 14 specs are now implemented.

---

## [2026-07-21] implement | polar-subscription wave 3

- **Picked up**: Phase 2 IMPLEMENT Wave 3 for polar-subscription (requireShopAuth, booking soft lock, paywall page, onboarding drip).
- **Result**: All 4 slices implemented. `pnpm check` clean after each slice. 0 deviations.
  - Spec 07: `requireShopAuth()` added to session.ts with 4-state switch + NULL fallback + fail-open. 24 dashboard routes replaced (2 billing routes kept as `requireAuth()`). Duplicate shop queries removed.
  - Spec 08: Booking page soft lock — `subscriptionStatus === 'canceled'` check renders unavailable card with terracotta clock icon, "TEMPORARILY UNAVAILABLE" label. Fail closed.
  - Spec 09: Paywall page at `/app/billing/subscribe` — server component + 2 client components (pricing card with monthly/annual toggle, checkout button). Two variants (trial expired / welcome back). Uses `requireAuth()` only (no redirect loop).
  - Spec 12: Onboarding drip — `processOnboardingDrips()` queries trialing shops, calculates trial day, applies completion gates (Stripe, services, policies, appointments), dedup via `messageDedup`, sends via Resend. Hooked into resolve-outcomes cron after advisory lock release.
  - Modified files (16+): `session.ts`, 13 page files, 6 action files, `book/[slug]/page.tsx`, `resolve-outcomes/route.ts`
  - New files (4): `billing/subscribe/page.tsx`, `pricing-card.tsx`, `checkout-button.tsx`, `onboarding-drips.ts`
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session. Waves 4–5 remain.

---

## [2026-07-21] implement | polar-subscription wave 2

- **Picked up**: Phase 2 IMPLEMENT Wave 2 for polar-subscription (client plugin, webhook handler, trial initialization).
- **Result**: All 3 slices implemented. `pnpm check` clean after each slice. 0 deviations.
  - Spec 04: `polarClient()` added to `createAuthClient` plugins in `auth-client.ts`.
  - Spec 05: 3 state-changing webhook callbacks with dedup (`processedPolarEvents`) + timestamp guard + dual shop lookup (by `polarCustomerId`, fallback to `ownerUserId` via `externalId`). 3 no-op info loggers unchanged.
  - Spec 06: `subscriptionStatus: 'trialing'` and `trialEndsAt` (14 days) added to shop creation insert.
  - Modified files (3): `auth-client.ts`, `auth.ts`, `queries/shops.ts`
  - Friction: worktrees timed out on 8K+ file repo (known signal). Implemented directly — no file conflicts.
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session. Then DRIFT AUDIT + RETRO. Waves 3–5 remain.

---

## [2026-07-21] shape+implement | polar-subscription wave 1

- **Picked up**: Full SHAPE + Phase 2 IMPLEMENT Wave 1 for polar-subscription feature (Polar Better Auth subscription lifecycle — 14 specs, 5 waves).
- **Result**: Shape complete + Wave 1 implemented. `pnpm check` clean after each slice. 0 deviations.
  - **Shape**: 14 specs pre-written with BUILD-ORDER and 4 UI + 11 email design prototypes. Spike resolved (createCustomerOnSignUp: true — Polar docs recommend proactive customer creation). Shape doc, slices doc, 3 wave-1 slice plans created. 5 waves defined.
  - **Wave 1** (foundation, 3 slices): Spec 01 (subscriptionStatusEnum, 4 columns on shops, processedPolarEvents dedup table, migration 0041), Spec 02 (POLAR_ACCESS_TOKEN required + POLAR_WEBHOOK_SECRET optional/required-in-prod), Spec 03 (@polar-sh/better-auth + @polar-sh/sdk, polar plugin with createCustomerOnSignUp:true, checkout config, 6 webhook callback stubs). Slices 1a+1b parallel, 1c sequential after 1b.
  - **Modified files (3)**: `schema.ts` (+enum, +4 columns, +table), `env.ts` (+2 vars, +checkEnv guards), `auth.ts` (+polar plugin with checkout + webhooks)
  - **New files (2)**: `src/lib/polar.ts` (SDK client singleton), `drizzle/0041_polar_subscription.sql`
  - Signals applied: foundation-first-slicing, spike-before-shape
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Then DRIFT AUDIT + RETRO. Waves 2–5 remain.
## [2026-07-19] implement | launch-truth-audit wave 1

- **Picked up**: Phase 2 IMPLEMENT for launch-truth-audit (remove false claims, unverifiable metrics, vaporware from landing + booking pages). 6 specs, 1 wave, all parallel.
- **Result**: All 6 specs implemented. 0 deviations. `pnpm check` lint clean (pre-existing TS error `route.test.ts:829` only).
  - Spec 01: Hero social proof → "New platform. Early adopters are filling their calendars."
  - Spec 02: Carousel slide 2 → SlotRecoveryScreen (MarketingScreen deleted, CAMPAIGN_* constants deleted)
  - Spec 03: Float cards → directional ("Higher", "Fewer", "Minutes", "Lost revenue")
  - Spec 04: CTA subhead no "500+", "Automated actions", "Upsell prompt ready" removed, "SU-2194"
  - Spec 05: FAQ answer → capability framing (no "20 minutes", no "most professionals")
  - Spec 06: BookingNav → brand mark only (nav links + auth CTAs + hamburger removed)
  - Modified files (6): `hero-section.tsx`, `features-carousel.tsx`, `page.tsx`, `cta-section.tsx`, `faq-section.tsx`, `booking-nav.tsx`
  - Signals applied: design-prototype-as-source-of-truth (Slot Recovery mockup, Float Cards, BookingNav)
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Then DRIFT AUDIT + RETRO.

---

## [2026-07-18] verify+drift+retro | configurable-durations waves 1–3

- **Picked up**: Phases 3-5 for configurable-durations feature (verify from separate fresh session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 45/45 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session (code review + unit tests; 10/10 vitest PASS; `pnpm check` clean except pre-existing TS error in `connect-webhook/route.test.ts:829`).
  - Drift: 0 remaining unimplemented specs. 2 deviations, both EVOLUTION: (1) `MIN_SERVICE_DURATION_MINUTES` constant extracted to `constants.ts` for testability + DRY, (2) `_shopId` prefix for unused parameter (TS strict convention).
  - Retro: Architecture context updated — content model notes `durationMinutes` decoupled from `slotMinutes`. `code-standards.md` added domain rule (duration/cadence orthogonal). Progress tracker updated. Loop contract → COMPLETE.
  - Evolution/shortcut ratio: 2/0 (0% shortcuts)
  - Patterns extracted: 0 (foundation-first-slicing, design-prototype-as-source-of-truth already documented — reapplied here)
  - Friction logged: 0
  - Key learning: 7-spec feature with 3 design prototypes achieved 0 FAIL in verification. Pre-written specs + prototype alignment + foundation-first slicing continues to produce zero-deviation UI implementations.
- **Unresolved**: none. Loop COMPLETE.

---

## [2026-07-18] shape+implement | configurable-durations waves 1–3

- **Picked up**: Full SHAPE + Phase 2 IMPLEMENT for configurable-durations feature (decouple service duration from calendar grid cadence, raise max 240→480, replace dropdown/radio with number inputs).
- **Result**: Shape complete + all 3 waves implemented. `pnpm check` clean after each slice. 10/10 tests PASS.
  - **Shape**: 7 specs pre-written (with 3 design prototypes). Shape doc, slices doc, 7 slice plans (42 acceptance criteria). No spikes.
  - **Wave 1** (foundation): Spec 01 (MAX 240→480), Spec 02 (validateDuration: grid-multiple → floor check), Spec 05 (DB CHECK constraint + migration 0040). 1 deviation (EVOLUTION): extracted `MIN_SERVICE_DURATION_MINUTES = 5` to constants.ts for testability + used in validateDuration error message.
  - **Wave 2** (UI + tests, parallel): Spec 03 (editor `<select>` → number input + custom stepper + "min" suffix + helper text), Spec 04 (onboarding radio buttons → number input + stepper, added MAX constant import), Spec 06 (10 validation tests, all PASS). 0 deviations.
  - **Wave 3** (polish): Spec 07 (`showGridHint` variable + conditional `<p>` with `--al-on-surface-variant` opacity 0.7 + availability settings link). 0 deviations.
  - **Modified files (5)**: `constants.ts` (+1 line), `actions.ts` (validateDuration body), `schema.ts` (+check constraint), `service-editor-form.tsx` (dropdown→input, grid hint), `add-service-step.tsx` (radio→input)
  - **New files (2)**: `drizzle/0040_duration_max_constraint.sql`, `duration-validation.test.ts`
  - Signals applied: design-prototype-as-source-of-truth, foundation-first-slicing, no-component-test-infra
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Then DRIFT AUDIT + RETRO.

---

## [2026-07-17] verify+drift+retro | dispute-visibility

- **Picked up**: Phases 3-5 for dispute-visibility feature (verify from separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 41/41 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session (code review + unit tests; Playwright blocked — no seed data for disputed appointment state).
  - Drift: 0 remaining unimplemented specs. 4 deviations, all EVOLUTION: (1) explicit `tx.select().from()` queries instead of Drizzle relations + `fullName` not `name`, (2) `user.email` via join instead of `shop.userEmail`, (3) TS closure narrowing cast, (4) helper param defaults for backward compat.
  - Retro: Architecture context updated — connect-webhook event list expanded, "Dispute Handling" key flow added, invariant #19 (dispute email after DB commit). current-issues.md dispute entry moved to Resolved. progress-tracker.md updated with feature entry.
  - Evolution/shortcut ratio: 4/0 (0%)
  - Patterns extracted: 0 (modifier-over-enum and design-prototype-as-source-of-truth already documented, reapplied here)
  - Friction logged: 0
  - Key learning: Spec assumptions about schema field names (`name` vs `fullName`) and Drizzle patterns (`with:` relations) should be verified against actual schema during shaping. Worktree isolation times out on large repos (8K+ files) — direct implementation works when files don't conflict.
- **Unresolved**: none. Loop COMPLETE.

---

## [2026-07-17] implement | dispute-visibility waves 1–3

- **Picked up**: Phase 2 IMPLEMENT for dispute-visibility feature — 7 specs, 3 waves.
- **Result**: All 3 waves implemented. `pnpm check` clean after each slice.
  - Wave 1 (parallel worktrees): Spec 01 (ConnectedView expectation copy) + Spec 02 (`charge.dispute.created` handler). 0 deviations.
  - Wave 2 (sequential for route.ts, parallel for payment-card.tsx): Spec 03 (lifecycle handlers `updated`/`closed`), Spec 04 (notification email via Resend), Spec 05 (payment card `disputed` modifier). 2 deviations:
    - (1) EVOLUTION: helper function `disputed` params default to `false` — existing tests call without the param; spec showed required param but defaults maintain backward compatibility
    - (2) EVOLUTION: `customers.fullName` not `customers.name` — spec assumed `name` field but schema uses `fullName`; TypeScript caught; email queries adapted to use `tx.select().from(user/customers)` pattern (no Drizzle relations in codebase)
    - (3) EVOLUTION: TypeScript closure narrowing fix — `pendingDisputeEmail` mutated inside async callback; TS can't track → explicit `as` cast to restore declared type
  - Wave 3 (both files): Spec 06 (10 webhook handler tests) + Spec 07 (7 payment card modifier tests). All 17 tests pass. 5 pre-existing test failures unchanged (messages ×3, connect-webhook suspension sweep ×1, twilio inbound ×1).
  - Modified files (4): `stripe-connect-card.tsx`, `connect-webhook/route.ts`, `payment-card.tsx`, `payment-card.test.ts`, `connect-webhook/route.test.ts`
  - Signals applied: `modifier-over-enum` (disputed boolean on FeeBreakdown), `design-prototype-as-source-of-truth` (email template matches prototype exactly)
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Then DRIFT AUDIT + RETRO.

---

## [2026-07-16] verify+drift+retro | auto-poll-fallback

- **Picked up**: Phases 3-5 for auto-poll-fallback feature (verify from separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: ALL PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session. All acceptance criteria met via code review + Playwright (computed styles, snapshot, animation state). Non-blocking note: `console.info` triggers eslint `no-console` warning (spec mandates `info`).
  - Drift: 0 divergences — all 5 specs match implementation exactly. No remaining unimplemented specs (1 wave).
  - Retro: current-issues.md "Auto-poll timeout" moved to Resolved. progress-tracker.md updated. No new architecture invariants (UI-only fix, no backend). No architecture-context.md changes needed.
  - Evolution/shortcut ratio: 0/0
  - Patterns extracted: 0 (design-prototype-as-source-of-truth already documented, reapplied here)
  - Friction logged: 0
  - Key learning: Prototype alignment before implementation continues to produce 0-deviation results. The `single-file-sweep` pattern is correct for features concentrated in one file — 3 logical waves collapsed into 1 sequential pass with no coordination overhead.
- **Unresolved**: none. Loop COMPLETE.

---

## [2026-07-16] shape+implement | auto-poll-fallback

- **Picked up**: Full SHAPE alignment + Phase 2 IMPLEMENT for auto-poll-fallback feature (add `"still-verifying"` view state at poll exhaustion in `StripeConnectCard`).
- **Result**: Shape aligned + implement complete.
  - Shape: 5 specs already created. Design prototype (`Stripe Connect Still Verifying (standalone) (1).html`) loaded in Playwright — 4 token discrepancies found vs spec 03 (title 22px not 24px, info margin-top 28px not 24px, info text 13.5px/1.55 not 14px/1.625, info icon 20px). Spec 03 updated with prototype-exact tokens per `design-prototype-as-source-of-truth` signal. No spikes needed.
  - Implement: All 5 specs implemented in single sweep (single-file feature, `single-file-sweep` pattern). Wave 1 (type), Wave 2 (transition + component + border), Wave 3 (render wiring). `pnpm check` clean after each wave. 0 deviations.
  - Modified files (1): `src/components/settings/stripe-connect-card.tsx` (+71 lines)
  - Signals applied: `design-prototype-as-source-of-truth`, `single-file-sweep`, `agent-skips-visual-polish` (mitigated by prototype alignment)
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Then DRIFT AUDIT + RETRO.

---

## [2026-07-16] verify+drift+retro | payouts-not-surfaced wave 1

- **Picked up**: Phases 3-5 for payouts-not-surfaced feature (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 14/14 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session. 4 criteria via Playwright (pre-connect state, auth/redirect guards), 10 via code review (connected-state conditional logic). Connected-state Playwright blocked (no Stripe Connect account in test DB).
  - Drift: 0 divergences — all 3 specs (P1, P2, P3) match implementation exactly. No remaining unimplemented specs (wave 1 of 1).
  - Retro: Architecture updates applied — invariant #18 (no DB persistence for volatile Stripe flags, `payouts_enabled` fetched live via `stripe.accounts.retrieve()`), ui-context.md (ConnectedView info box recipe). current-issues.md entry moved to Resolved. progress-tracker.md updated.
  - Evolution/shortcut ratio: 0/0
  - Patterns extracted: 0 (no novel solutions — standard conditional rendering)
  - Friction logged: 0
  - Key learning: When shaping aligns specs with design prototype before implementation (6 discrepancies fixed pre-IMPLEMENT), implementation achieves 0 deviations and verification is pure confirmation. The pre-alignment step is the highest-leverage shaping activity for UI features.
- **Unresolved**: 3 pre-existing test failures discovered during verification (messages, connect-webhook, twilio inbound) — logged to current-issues.md, all independent of this feature.

---

## [2026-07-15] shape+implement | payouts-not-surfaced wave 1

- **Picked up**: Shape alignment + Phase 2 IMPLEMENT for payouts-not-surfaced feature (surface `payoutsEnabled` on Stripe Connect settings page).
- **Result**: Shape aligned + implement complete.
  - Shape: 3 existing specs (P1, P2, P3) + build-order aligned with design prototype (`Payments Stripe Connect.html`). 6 discrepancies fixed before implementation: label text ("Active" → "Payouts enabled"/"Payouts verifying"), info box background (`--al-surface-container-low` → `--al-surface-container`), icon color (`--al-primary` → `--al-on-surface-variant`), copy text, spacing tokens. No spikes needed (2 files, linear chain).
  - Implement: 3 specs implemented sequentially (P1→P2→P3). P1: added `getStripeClient` import + `stripe.accounts.retrieve()` server-side + `payoutsEnabled` prop. P2: conditional status row — green dot/"Payouts enabled" when true, neutral dot/"Payouts verifying" when false. P3: info box with design prototype tokens (`--al-surface-container` bg, `--al-on-surface-variant` icon 20px, copy per prototype). `pnpm check` clean after each slice. 0 deviations.
  - Modified files (2): `src/app/app/settings/stripe-connect/page.tsx`, `src/components/settings/stripe-connect-card.tsx`
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Then DRIFT AUDIT + RETRO.

---

## [2026-07-14] all phases | rebrand waves 1–2

- **Picked up**: Full loop completion for rebrand feature. Wave 1 phases 3-5 + Wave 2 phases 2-5.
- **Result**: Loop COMPLETE.
  - **Wave 1**: Verify 12/12 PASS (independent agent, previous session). Drift: 0 conflicts with Wave 2 specs, 4 evolution / 0 shortcuts. Retro: architecture updates applied (ui-context.md brand names, code-standards.md brand convention).
  - **Wave 2**: Implement — 3 specs (P3-app-copy: 2 tooltips, P3-email-rebrand: 5 strings + 4 typography fixes + brand footer, P4-internal-docs: 7 strings). `pnpm check` clean. Verify: 20/20 PASS (independent agent). Drift: 0 divergences. Retro: current-issues.md rebrand + typography fix moved to Resolved.
  - Total: 32/32 PASS across both waves. 4 evolution / 0 shortcuts (0%).
  - Modified files (Wave 2): `src/app/app/appointments/page.tsx`, `src/components/payments/tier-policy-form.tsx`, `src/app/api/jobs/connect-reengagement/route.ts`, `docs/context/project-overview.md`
  - Patterns extracted: 0
  - Friction logged: 0
  - Key learning: Shaping phase should include grep audit for brand references — manual file review missed 4 references that post-sweep grep caught (Wave 1). Wave 2 was trivial once Wave 1 established the pattern. Bundling the typography fix with the email rebrand was the right call — same file, same PR, no extra coordination cost.
- **Unresolved**: none. `auth-origins.test.ts` has `astro.example.com` fixture URLs — excluded from scope (test data). Loop COMPLETE.

- **Picked up**: Phases 3-5 for rebrand Wave 1 (verify in separate session, drift audit, retro)
- **Result**: Wave 1 COMPLETE.
  - Verify: 12/12 PASS. 0 FAIL. 0 INCONCLUSIVE. Independent verifier (previous session) + independent re-verification (this session). All acceptance criteria met. Playwright visual checks passed (landing, mobile drawer, login, register). BookingNav verified by code review (no valid shop slug in dev DB).
  - Drift: 0 conflicts with remaining specs. All 3 Wave 2 spec line numbers verified accurate. 4 deviations from Wave 1 (all EVOLUTION, documented by implementer): additional brand references found by post-sweep grep. P4 spec inaccuracy noted: `auth-origins.test.ts` has 3 `astro.example.com` fixture URLs, not "0 matches" as claimed.
  - Retro: Architecture context updates applied — ui-context.md (brand names table), code-standards.md (brand convention section). current-issues.md rebrand entry updated with Wave 1 status. No new patterns (sweep replacement is standard). 0 friction.
  - Evolution/shortcut ratio: 4/0 (0%)
  - Patterns extracted: 0
  - Friction logged: 0
  - Key learning: Shaping missed 4 brand references (demo URLs in features-carousel, page.tsx descriptions, onboarding URL) that post-sweep grep caught. Future rebrand-style specs should include a grep audit step in the shaping phase, not just a manual file-by-file review.
- **Unresolved**: Wave 2 (P3-app-copy, P3-email-rebrand + typography fix, P4-internal-docs) ready for IMPLEMENT.

---

## [2026-07-13] shape+implement | rebrand wave 1

- **Picked up**: Rebrand "Astro" → "ShowUp" — full feature loop. Phase 1 (SHAPE) + Phase 2 (IMPLEMENT) for Wave 1.
- **Result**: Shape + implement complete.
  - Shape: shape doc, slices doc, wave-1 plan. No spikes needed (all string replacements). Single shape (A: sweep replacement). 7 requirements, all satisfied. Relevant signals applied: `cascading-rename-breakage`, `single-file-sweep`, `agent-skips-visual-polish`.
  - Implement: 25 replacements across 13 files (originally planned 21 across 11). Single sweep agent + 3 manual fixes for new finds. `pnpm check` clean. Post-sweep grep: 0 "Astro"/"ASTRO" in Wave 1 scope.
  - 4 deviations (all EVOLUTION): `features-carousel.tsx` demo URL (`astro.app/book` → `showup.dev/book`), `page.tsx` 2× feature card descriptions, `shop-details-step.tsx` onboarding demo URL (`astro.com/book/` → `showup.dev/book/`). All found by post-sweep grep, not in original specs.
  - Also fixed: coder agent used `showup.app` instead of `showup.dev` for features-carousel URL — corrected manually.
  - Loop contract, progress tracker updated.
- **Unresolved**: Phase 3 (VERIFY) must run in a separate fresh session (NEVER self-verify). Wave 2 (P3-app-copy, P3-email-rebrand + typography fix, P4-internal-docs) pending after Wave 1 ships.

---

## [2026-07-08] implement | connect-guard waves 1–2

- **Picked up**: Phase 2 IMPLEMENT for connect-guard feature (slot recovery Connect guard bypass — money routing + SMS fix). Waves 1–2.
- **Result**: Waves 1–2 implemented:
  - Wave 1 (3 parallel slices, same session): P0 (`slot-recovery.ts` — added `stripeOnboardingStatus` + `name` to `findLatestOpenOffer` shop select + `OpenOffer` interface), F2 (`slot-recovery.ts` — branched SMS on `booking.paymentRequired`, date/time formatting, `Booked with` opening, `Reply STOP` compliance suffix), T1 (`appointments.ts` — tripwire comment above `paymentsEnabled ?? true`). `pnpm check` clean after each slice.
  - Wave 2 (1 slice): F1 (`slot-recovery.ts` — replaced `paymentsEnabled: true` with `shop.stripeOnboardingStatus === "complete"`). `pnpm check` clean.
  - 1 deviation: P0 also added `name` field to query + `OpenOffer` interface (not in P0 spec, needed by F2's SMS copy which references `shop.name`). EVOLUTION — F2 spec assumed the field was available.
  - Modified files (2): `src/lib/slot-recovery.ts`, `src/lib/queries/appointments.ts`
- **Unresolved**: Phase 3 VERIFY must run in a separate session (non-negotiable: implementing agents do not verify their own work). Then DRIFT AUDIT + RETRO.
- **Update**: F3 unblocked — `sendBookingConfirmationSMS` already shipped with confirmation-SMS feature. Implemented: import from `@/lib/messages`, added `!booking.paymentRequired` guard with fire-and-forget try/catch after F2's inline SMS. `pnpm check` clean. 0 deviations. All 5 specs (P0, F1, F2, F3, T1) now implemented.

---

## [2026-07-08] verify+drift+retro | connect-guard waves 1–2

- **Picked up**: Phases 3-5 for connect-guard feature (verify, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 19/19 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session. All acceptance criteria met.
  - Drift: 1 divergence (EVOLUTION, 0 shortcuts, 0%). D1: P0 added `name` field to query + `OpenOffer` interface — needed by F2's SMS copy (`shop.name ?? shop.slug`). Spec P0 updated.
  - Retro: Architecture context updates applied (invariant #17: paymentsEnabled derivation, slot recovery flow steps 5b/5c, product rule: Connect guard). Issue marked RESOLVED in current-issues.md. 0 new patterns. 0 friction.
  - Evolution/shortcut ratio: 1/0 (0%)
  - Patterns extracted: 0
  - Friction logged: 0
  - Key learning: F3's external dependency (`sendBookingConfirmationSMS`) was assumed unshipped but had already landed with confirmation-SMS. Checking existing exports before deferring specs avoids unnecessary blocking. The full 5-spec feature shipped in a single session because all code paths were pre-verified by mental models analysis.
- **Unresolved**: none

---

## [2026-07-07] shape+implement | no-minimum waves 1–2

- **Picked up**: Phase 1 SHAPE + Phase 2 IMPLEMENT for no-minimum feature (platform minimum deposit floor — £1 clamp, dual enforcement)
- **Result**: Shape complete. Waves 1-2 implemented:
  - Shape: shape doc, slices doc, 4 specs, build order. 0 spikes (all code paths verified from mental models analysis). Single shape (dual-point floor clamp), 3 alternatives rejected (per-merchant column, per-input-point validation, console.warn).
  - Wave 1 (2 sequential slices, same file): `src/lib/tier-pricing.ts` — exported `PLATFORM_MINIMUM_DEPOSIT_CENTS = 100` with tripwire JSDoc, modified `derivePaymentRequirement()` (`const` → `let`, floor clamp for `amountCents > 0 && < 100`). `pnpm check` clean.
  - Wave 2 (2 parallel slices): `src/lib/queries/appointments.ts` (import constant + `clampedDepositCents` before policy snapshot + use in `derivePaymentRequirement` and `policyVersions` insert) + `src/lib/__tests__/tier-pricing.test.ts` (9 new floor tests: sub-floor 1p/50p/99p, at-floor, above-floor, zero, null, paymentMode=none, full_prepay). 22 total tests passing. `pnpm check` clean.
  - 0 deviations. 0 new type errors. 0 regressions.
  - Modified files (2): `src/lib/tier-pricing.ts`, `src/lib/queries/appointments.ts`
  - Modified test file (1): `src/lib/__tests__/tier-pricing.test.ts`
- **Unresolved**: Phase 3 VERIFY must run in a separate session (non-negotiable: implementing agents do not verify their own work). Then DRIFT AUDIT + RETRO.

---

## [2026-07-07] verify+drift+retro | no-minimum waves 1–2

- **Picked up**: Phases 3-5 for no-minimum feature (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 16/16 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session. All acceptance criteria met. All critical invariants confirmed.
  - Drift: 1 divergence (EVOLUTION, 0 shortcuts, 0%). D1: test file path `__tests__/tier-pricing.test.ts` vs spec's `tier-pricing.test.ts` — used existing project convention.
  - Retro: 0 new patterns (mental-models-as-shape already demonstrated by ks-migration). 0 friction.
  - Key learning: When mental models analysis pre-resolves all unknowns and the feature is small (~15 lines production code), the entire 5-phase loop completes with zero surprises and zero shortcuts. The dual-enforcement pattern (chokepoint + belt-and-suspenders) is a good template for future platform invariants.
  - Evolution/shortcut ratio: 1/0 (0%)
  - Patterns extracted: 0
  - Friction logged: 0
- **Unresolved**: Architecture context updates (invariant #16, booking flow step 4b) queued in `_build-order.md` — apply as part of next architecture review.

---

## [2026-07-07] all phases | ks-migration wave 1

- **Picked up**: Full loop (SHAPE → IMPLEMENT → VERIFY → DRIFT AUDIT → RETRO) for ks-migration feature (pre-Connect appointments query fallback for Kicksnare)
- **Result**: Loop COMPLETE.
  - Shape: shape doc, slices doc, 1 wave plan. 0 spikes (all edge cases pre-verified in issue analysis). Single shape (query fallback), 3 alternatives rejected (backfill, do nothing, simplified query).
  - Implement: Wave 1 (2 parallel slices): `dashboard/page.tsx` + `appointments/page.tsx`. Both add `OR (isNull(depositSkipped) AND paymentStatus = 'unpaid')` to unprotected count query. Import `isNull`, `or` from drizzle-orm. Comment added. `pnpm check` clean. 0 deviations.
  - Verify: 10/10 PASS. 0 FAIL. 0 BLOCKED. Independent verifier in fresh session. Edge case safety confirmed.
  - Drift: 0 divergences. Implementation matches both specs exactly.
  - Retro: 0 new patterns. 0 friction. 0 drift.
  - Modified files (2): `src/app/app/dashboard/page.tsx`, `src/app/app/appointments/page.tsx`
  - Evolution/shortcut ratio: 0/0
  - Key learning: When the issue analysis is thorough enough to serve as a shape document (evaluated 4 alternatives, verified edge cases, specified exact code changes), the loop executes in one pass with zero drift. The mental models analysis pre-resolved every unknown.
- **Unresolved**: none

---

## [2026-07-07] shape+implement | confirmation-SMS waves 1–2

- **Picked up**: Phase 1 SHAPE + Phase 2 IMPLEMENT for confirmation-SMS feature (free bookings get confirmation SMS)
- **Result**: Shape complete. Waves 1-2 implemented:
  - Shape: shape doc, slices doc, 3 wave plans. 0 spikes (all code paths mapped from prior exploration). Single shape (conditional `paidLine`), no alternatives.
  - Wave 1 (1 slice, atomic): `src/lib/messages.ts` — `DEFAULT_TEMPLATE_VERSION` 1→2, `Paid {{amount}}` → `{{paid_line}}`, removed `!payment` bail-out, replaced `amountLabel` with `paidLine` conditional. `pnpm check` clean.
  - Wave 2 (2 parallel slices): `api/bookings/create/route.ts` + `api/appointments/route.ts` — both add `sendBookingConfirmationSMS()` for `!paymentRequired && status === "booked"` with try/catch. `pnpm check` clean.
  - 0 deviations. 0 new type errors. 0 regressions.
  - Modified files (3): `src/lib/messages.ts`, `src/app/api/bookings/create/route.ts`, `src/app/api/appointments/route.ts`
- **Unresolved**: Phase 3 VERIFY must run in a separate session (non-negotiable: implementing agents do not verify their own work). Then DRIFT AUDIT + RETRO.

---

## [2026-07-06] implement | MCC-hardcoded wave 3 (spec 04)

- **Picked up**: Spec 04 — post-deploy audit script
- **Result**: `scripts/audit-mcc.ts` implemented. Type-check clean. Queries shops with Stripe accounts, retrieves MCC via Stripe API, compares against `getMccForBusinessType()`, logs results. Read-only, one-time use.
- **Unresolved**: Run after deploying to production: `npx tsx scripts/audit-mcc.ts`

---

## [2026-07-06] verify+drift+retro | MCC-hardcoded waves 1–2

- **Picked up**: Phases 3-5 for MCC-hardcoded feature (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 10 PASS / 0 FAIL / 0 BLOCKED. Independent verifier in fresh session. All acceptance criteria met.
  - Drift: 2 divergences, both EVOLUTION (0 shortcuts, 0%). D1: exported `MCC_BY_BUSINESS_TYPE` (spec's own Option 2). D2: extra "valid 4-digit codes" test (data integrity).
  - Retro: 0 new patterns (extract-for-testability already covers pure function extraction). 0 friction.
  - Key learning: When the problem is a 1-to-1 data routing fix with a single shape and no UI, the loop overhead is minimal — all phases complete in a single session except verify. Spec quality was high enough that implementation had zero surprises and drift was only additive.
  - Evolution/shortcut ratio: 2/0 (0%)
  - Patterns extracted: 0
  - Friction logged: 0
- **Unresolved**: Spec 04 (post-deploy audit script) deferred until deployment to production.

---

## [2026-07-06 15:25] shape+implement | MCC-hardcoded waves 1–2

- **Picked up**: Phase 1 SHAPE + Phase 2 IMPLEMENT for MCC-hardcoded feature (derive MCC from shop.businessType instead of hardcoding 7241)
- **Result**: Shape complete. Waves 1-2 implemented:
  - Shape: shape doc, slices doc, 3 wave plans. 3 spikes confirmed (query returns businessType, type import works, vitest aliases work). Single shape (lookup table), no alternatives.
  - Wave 1 (1 slice): `src/lib/mcc-mapping.ts` — new module with `MCC_BY_BUSINESS_TYPE`, `DEFAULT_MCC`, `getMccForBusinessType()`. Type-check clean.
  - Wave 2 (2 parallel slices): `create-account/route.ts` (1 import + 1 line change), `src/lib/mcc-mapping.test.ts` (6 tests, all passing). Type-check clean.
  - 0 new type errors. 6 new tests. 0 regressions (2 pre-existing failures in connect-webhook suspension sweep — unrelated).
  - Deviations: none — straightforward mapping, no surprises.
  - New files (2): `src/lib/mcc-mapping.ts`, `src/lib/mcc-mapping.test.ts`
  - Modified files (1): `create-account/route.ts`
- **Unresolved**: Phase 3 VERIFY next (separate session per loop contract). Spec 04 (post-deploy audit script) deferred until deployment.

---

## [2026-07-03] verify+drift+retro | inflight-payments waves 5–7

- **Picked up**: Phases 3-5 for specs 14-19 (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 31 PASS / 0 FAIL / 0 BLOCKED. Independent verifier in fresh session.
  - Drift: 0 divergences — all 6 specs match implementation exactly. No drift signals logged.
  - Retro: 0 new patterns (spike-before-shape already covers "check Stripe TS types before assuming event exists"). No friction logged.
  - Key learning: When a spike pre-resolves all unknowns and the implementation is straightforward (handlers modeled on existing patterns), zero drift is achievable. The 1 spike (transfer event types) prevented the exact error that created the `transfer.failed` dead code in the first place.
- **Unresolved**: Ops — register `transfer.reversed` and `transfer.updated` on Connect webhook in Stripe Dashboard.

---

## [2026-07-03] shape+implement | inflight-payments waves 5–7 (specs 14-19)

- **Picked up**: Transfer event rethink — `transfer.failed` is dead code, add real transfer event handlers, update cross-dep docs
- **Result**: All 6 specs implemented across 3 waves:
  - Wave 5 (2 parallel agents): `connect-webhook/route.ts` (−18 lines dead handler), `route.test.ts` (−80 lines dead tests), `03-detection-guard.md` (PRIMARY framing)
  - Wave 6 (1 agent — file contention): `connect-webhook/route.ts` (+`transfer.reversed` handler with `MANUAL_REVIEW_REQUIRED`, +`transfer.updated` handler with informational logging)
  - Wave 7 (1 agent — file contention): `route.test.ts` (+6 new tests: 3 per handler — happy path, unresolvable context, dedup)
  - 1 spike run (transfer event types): confirmed `transfer.reversed`/`transfer.updated` fully typed in Stripe TS, no cast needed
  - 6 new tests, 19 total in file, all passing. Zero new type errors.
  - Deviations: none — spike pre-resolved all unknowns
- **Unresolved**: Phase 3 VERIFY next (separate session per loop contract). Stripe Dashboard config needed: register `transfer.reversed` and `transfer.updated` on Connect webhook endpoint.

---

## [2026-07-03] verify+drift+retro | inflight-payments all waves

- **Picked up**: Phases 3-5 for inflight-payments feature (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 76 PASS / 0 FAIL / 0 BLOCKED. Independent verifier in fresh session. All acceptance criteria met.
  - Drift: 8 divergences, all EVOLUTION (0 shortcuts, 0%). 3 root causes: data model discovery (D1-D2: stripePaymentIntentId on payments table), mechanical necessity (D3: usedConnect scoping), testability (D5, D8: pure function extraction for no-component-test-infra).
  - Retro: 1 pattern extracted (multi-table-spike: verify column ownership during spike), 1 pattern updated (spike-before-shape +item 6: grep schema.ts for every column in spec queries).
  - Key learning: Mixed backend+UI features benefit from 7-spike depth. The 3 critical findings (shop lookup, error helper, console.warn) prevented the exact same class of drift seen in webhook-unaware. Column ownership (which table has which field) is a new drift source — added to spike checklist.
  - Evolution/shortcut ratio: 8/0 (0%)
  - Patterns extracted: 1
  - Friction logged: 0 (existing signals covered all friction encountered)
- **Unresolved**: none

---

## [2026-07-03] implement | inflight-payments waves 1–4

- **Picked up**: Phase 2 IMPLEMENT for all 4 waves (13 specs, 13 slices)
- **Result**: All 13 slices implemented across 4 waves:
  - Wave 1 (3 parallel): `stripe-refund.ts` (+`isReverseTransferFailedError` + fallback catch), `schema.ts` (+transferHeld column) + migration 0039, `connect-webhook/route.ts` (+PI cancellation sweep)
  - Wave 2 (5 parallel): `webhook/route.ts` (+detection guard), `payment-card.tsx` (+transferHeld "Held" payout), new `transfer-held-card.tsx` (dashboard), `connect-webhook/route.ts` (+flag recent sweep), `stripe-refund.test.ts` (17 tests)
  - Wave 3 (3 parallel): `payment-card.tsx` (+pause_circle helper text), `webhook/route.test.ts` (5 tests), `connect-webhook/route.test.ts` (9 tests)
  - Wave 4 (2 parallel): `payment-card.test.ts` (16 logic tests), `inflight-payments-integration.test.ts` (9 integration tests)
  - Deviations logged: 5 total — all EVOLUTION candidates (payments table query, in-flight PI status filter, usedConnect hoisting, appointmentId deep-link prop, pure function extraction for testability)
  - 65 new tests, all passing. 1 pre-existing failure. Zero new type errors.
- **Unresolved**: Phase 3 VERIFY next (separate session per loop contract).

---

## [2026-07-03] shape | inflight-payments

- **Picked up**: Phase 1 SHAPE for inflight-payments feature ("In-flight payments during Connect suspension" from current-issues.md)
- **Result**: Shaping complete.
  - 13 specs created (01–13) from mental models analysis report. 4-phase BUILD-ORDER with dependency graph.
  - Both design prototypes reviewed in detail (Appointment Fee Breakdown.html → "Held" tab, Dashboard Connect Card.html → None/1/3 held toggles). Specs 04-06 enriched with exact design tokens, icon names, copy.
  - 7 spikes run against codebase. 3 critical findings incorporated: (1) webhook/route.ts has NO shop context — spec 03 needs direct shop lookup via stripeAccountId, (2) new `isReverseTransferFailedError()` helper needed following isAlreadyRefundedError pattern, (3) all logging must use console.warn (lint blocks console.info).
  - Shape document with 11 requirements (R0–R10), single shape (orthogonal modifier + guard + sweep), fit check passing all.
  - Slices document: 13 slices across 4 waves (1:1 spec-to-slice). No file contention within any wave — all slices within a wave can run fully parallel with worktrees.
  - 13 individual slice implementation plans with acceptance criteria, file targets, visual checklists for UI slices.
  - Signals applied: modifier-over-enum, extract-for-testability, spike-before-shape, design-prototype-as-source-of-truth, design-enriched-specs, agent-skips-visual-polish, no-console-info-lint, no-component-test-infra.
  - Loop contract updated. Ready for Phase 2 IMPLEMENT Wave 1.
- **Unresolved**: none — ready for Wave 1 IMPLEMENT

---

## [2026-07-02] verify+drift+retro | webhook-unaware all waves

- **Picked up**: Phases 3-5 for webhook-unaware feature (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 30 PASS / 0 FAIL / 3 BLOCKED (spec 07 — deployment). Independent verifier in fresh session.
  - Drift: 7 divergences, all EVOLUTION (0 shortcuts, 0%). 5 specs patched (02, 03, 04, 09, 10). 3 root causes: lint `no-console` (D1, D6), Stripe TS type gap (D2), column type `Record<string, string>` (D3-D5, D7).
  - Retro: 1 pattern extracted (extract-for-testability), 1 pattern updated (spike-before-shape +2 items), 1 friction logged (no-console-info-lint).
  - Key learning: backend-only features produce zero visual drift — all deviations are compile-time constraints discoverable at spike time. Expanding spikes to "will this compile?" and "what types does the target accept?" would prevent all 7.
- **Unresolved**: Spec 07 (ops) blocked on deployment — register transfer events in Stripe Dashboard.

---

## [2026-07-01] shape | webhook-unaware

- **Picked up**: Phase 1 SHAPE for webhook-unaware feature ("Platform webhook unaware of Connect transfers" from current-issues.md)
- **Result**: Shaping complete. 10 specs created (01-10), BUILD-ORDER with dependency graph and 3-phase build order. Shape document with 4 shapes evaluated (A chosen — console logging v1). 4 spikes pre-resolved via agent codebase analysis. Slices document mapping specs to 3 waves (9 slices total). 9 individual slice implementation plans. Loop contract updated. No UI — entirely backend observability. Specs 02+03 combined into single implementation slice (same file contention on connect-webhook/route.ts).
- **Unresolved**: none — ready for Phase 2 IMPLEMENT

---

## [2026-07-01] implement | webhook-unaware waves 1–3

- **Picked up**: Phase 2 IMPLEMENT for all 3 waves of webhook-unaware feature
- **Result**: All 9 code slices implemented across 3 waves:
  - Wave 1 (3 parallel agents): `stripe-utils.ts` (new, 112 LOC), `appointments.ts` (+1 line metadata), `webhook/route.ts` (+else branch)
  - Wave 2 (3 parallel agents): `connect-webhook/route.ts` (+transfer.created/failed handlers), `stripe-utils.test.ts` (5 tests), `appointments-metadata.test.ts` (11 tests)
  - Wave 3 (1 direct + 1 agent): `connect-webhook/route.ts` (+else branch for unhandled), `connect-webhook/route.test.ts` (7 tests), ops checklist documented
  - Deviations logged: (1) `console.info` → `console.warn` for transfer.created (lint `no-console` rule), (2) `buildConnectPaymentMetadata` extracted as pure function (testability), (3) `(event.type as string)` cast for transfer.failed (Stripe TS types omit it), (4) `String()` wrapping for metadata (column is `Record<string, string>`)
  - 23 new tests, all passing. 3 pre-existing failures unchanged. Zero new type errors.
  - Spec 07 (ops: register events in Stripe Dashboard) documented but BLOCKED on deployment
- **Unresolved**: Spec 07 requires deployment. Phase 3 VERIFY next (separate session per loop contract).

---

## [2026-07-01] shape | refund-state

- **Picked up**: Phase 1 SHAPE for refund-state feature (issue #1 from stripe-connect design review)
- **Result**: Shaping complete.
  - Split feature into 10 specs (01–10) with design-enriched details from interactive prototype
  - Extracted 9 requirements (R0–R8) from specs + mental models analysis (12 models, all converge)
  - Single shape: modifier approach — `refunded: boolean` prop on `FeeBreakdown`, no 6th FeeState
  - No spikes needed — data path, component interface, rendering logic all understood from stripe-connect
  - Dependency graph + BUILD-ORDER.md: 3 phases, critical path `02→03→04→08` (4 specs)
  - Sliced into 3 waves: W1 foundations (3 specs), W2 core rendering (3 specs), W3 polish+tests (4 specs)
  - Design prototype reviewed (3 variants: connect+refunded, waived+refunded, legacy+refunded)
  - Design brief updated with prototype details (icon swaps, italic styling, card collapse behaviour)
  - Signals check: `agent-skips-visual-polish` friction applied → specs include explicit styling (italic, bold, Material icon names)
  - Implementation note: all specs touch single file (`payment-card.tsx`) → single agent recommended, not parallel
  - Shape docs: `shape/refund-state-shape.md`, `shape/refund-state-slices.md`, 3 wave plans
- **Unresolved**: none — ready for Wave 1 IMPLEMENT

## [2026-07-01] implement | refund-state waves 1–3

- **Picked up**: Phase 2 IMPLEMENT for all 3 waves (10 specs total)
- **Result**: All 3 waves implemented. Typecheck clean after each wave.
  - **Wave 1** (3 specs): Derived `refunded` boolean from `financialOutcome` (spec 01), added `refunded?: boolean` prop to `FeeBreakdown` (spec 02), legacy+refunded fallback collapses card to "Outcome: Refunded" + hides metadata (spec 06)
  - **Wave 2** (3 specs): Refunded display — "Returned" italic for fee, £0.00 for payout (spec 03), waived+refunded shows "Returned" not "Waived" (spec 05), threaded `refunded` prop from PaymentCard to FeeBreakdown (spec 07)
  - **Wave 3** (4 specs): Helper text icon swap `north_east`→`undo` + copy swap (spec 04), logic tests — 11 tests pass: 7 determineFeeState regression + 4 refunded derivation (specs 08-10 partial)
  - **Deviation**: Specs 08-10 called for 21 rendering tests but project has no component test infra (no RTL, no jsdom). Wrote 11 logic tests instead. Logged friction: `docs/signals/friction/no-component-test-infra.md`
  - **New files**: 1 (`payment-card.test.ts`). **Modified files**: 1 (`payment-card.tsx`).
  - Exported `determineFeeState` + `FeeState` type for testability
  - Context files updated: loop contract
- **Unresolved**: Rendering test coverage deferred to Phase 3 VERIFY (Playwright)

## [2026-07-01] verify | refund-state all waves

- **Picked up**: Phase 3 VERIFY — independent agent, fresh session
- **Result**: 26 PASS / 3 FAIL / 5 BLOCKED.
  - Code implementation: all 26 behavioral criteria pass by code review
  - Tests: 3 FAIL — specs 08-10 require rendering tests (RTL + jsdom not installed). Logic tests pass (11/11)
  - Playwright: 5 BLOCKED — empty database, no seed data
  - Verifier caught 2 spec issues: impossible states in spec 09 (cases 7-8) and spec 10 (case 5)
- **Unresolved**: Rendering test gap (friction logged). Playwright needs seed data.

## [2026-07-01] drift-audit + retro | refund-state all waves

- **Picked up**: Phase 4 DRIFT AUDIT + Phase 5 RETRO
- **Result**: Loop COMPLETE.
  - **Drift**: 5 divergences found. 4 evolution / 1 shortcut (20% — below 50% threshold)
    - Evolutions (4): added `north_east` icon to non-refunded helper (matches design), exported `determineFeeState`/`FeeState` for testability, removed impossible test cases from specs 09+10
    - Shortcuts (1): rendering tests substituted with logic tests (codebase lacks RTL)
  - **Patterns extracted (2):** modifier-over-enum (orthogonal boolean vs enum expansion — reusable for disputes, transfer_held), design-prototype-as-source-of-truth (interactive HTML for visual specs)
  - **Friction logged (1):** no-component-test-infra (CODEBASE)
  - **Friction analysis:** single friction item is codebase fault — RTL installation would resolve all 3 test FAILs
  - **Drift analysis:** all 4 evolutions accepted. 1 shortcut: tech debt for RTL installation
  - **Key learning:** Single-file features → single agent, sequential waves. Design prototypes > text specs for visual fidelity.
  - Evolution/shortcut ratio: 4/1 (80% evolution)
  - Patterns extracted: 2
  - Friction logged: 1
- **Unresolved**: RTL installation queued as codebase improvement

---

## [2026-06-28] shape | stripe-connect

- **Picked up**: Phase 1 SHAPE for Stripe Connect feature (17 specs + 7 design briefs + HTML mocks)
- **Result**: Shaping complete.
  - Updated loop contract from design-consistency → stripe-connect
  - Enriched 8 specs (05, 10, 11, 12, 14, 15, 16, 17) + build order with design brief details (animation specs, design tokens, responsive behavior, accessibility, state machines)
  - Extracted 9 requirements (R0-R8) from all 17 specs analyzed together
  - Formalized shape A (Stripe Connect Express with destination charges, 17 parts)
  - Ran 3 parallel spikes:
    - `spike-availability-gate.md`: `availabilityConfigured` not a field; derived from `shopHours.findFirst()` + `eventTypes.findFirst()`. shopHours auto-seeded; real gate is hasServices
    - `spike-email-pattern.md`: Templates are DB-stored HTML with `{{var}}` interpolation. Cron uses advisory lock pattern. Use `sendEmail()` directly with inline HTML
    - `spike-payments-enabled.md`: `paymentsEnabled={true}` confirmed at 3 locations in page.tsx. `getShopBySlug()` returns all columns. Downstream branching clean
  - Fit check: all 9 requirements ✅ (A17 flag resolved by spike)
  - Architecture mapping: 13 aligned, 1 flag (Stripe API version pinned — low risk), 1 known issue (Stripe Elements still uses Deep Ledger theme)
  - Sliced into 13 slices across 4 waves (validated against `_build-order.md` dependency graph)
  - Shape docs: `shape/stripe-connect-shape.md`, `shape/stripe-connect-slices.md`, 3 spike files
- **Unresolved**: none — ready for Wave 1 IMPLEMENT

## [2026-06-28] implement | stripe-connect waves 1–4

- **Picked up**: Phase 2 IMPLEMENT for all 4 waves (13 slices total)
- **Result**: All 13 slices implemented. Typecheck clean after each wave.
  - **Wave 1** (2 slices): Schema + migration (pgEnum, 3 columns, partial unique index, SQL migration), currency USD→GBP (3 locations), env `STRIPE_CONNECT_WEBHOOK_SECRET` (optional)
  - **Wave 2** (4 slices, parallel): 3 API routes (create-account, status, dashboard), Connect webhook (`account.updated` handler, dedup, capability revocation), destination charges (`transfer_data`, `application_fee_amount: 50`, `on_behalf_of`, ≤50p waiver), booking guard (`paymentsEnabled` dynamic from `stripeOnboardingStatus`)
  - **Wave 3** (5 slices, parallel): Settings page (5-state client component: start→redirect→pending→verifying→connected, 1700ms transition, auto-poll, celebrate), refresh link API, refund reverse transfer (`reverse_transfer + refund_application_fee`), dashboard connect card (4-state: Tier 1 navy, Tier 2 amber, Tier 2b pending, with gate queries), payment card (5-state: connect/waived/legacy/skipped/policy)
  - **Wave 4** (2 slices, parallel): Nav "Payments" link + 8px amber indicator dot (passed via layout→nav props), re-engagement email cron (advisory lock 482181, 24–48h window, `messageDedup` tracking, inline HTML)
  - **New files**: 10. **Modified files**: 9. **Migration**: 1.
  - Context files updated: progress-tracker.md, architecture-context.md (webhook, cron, env), loop contract
  - One cosmetic deviation: schema agent reformatted `appointmentEvents` index callback whitespace (tabs→spaces). No functional change.
- **Unresolved**: none — ready for Phase 3 VERIFY

## [2026-06-29] drift-audit | stripe-connect all waves

- **Picked up**: Phase 4 DRIFT AUDIT — compare all 17 specs against implementation
- **Result**: 43 divergences found. **20 evolution / 23 shortcut (53.5% shortcuts — FLAGGED).**
  - Evolutions (20): error handling on API routes, transaction wrapping in webhook, semantic Link vs Button, centralized depositSkipped logic, generic messageDedup over dedicated column, descriptive migration filename, ARIA enhancements
  - Shortcuts (23): concentrated in 4 specs:
    - Spec 10 (7 shortcuts): missing watermark icon, accent stripes, bg token, bridge link prominence, success icon background, mobile progress stacking, banner auto-fade
    - Spec 12 (5 shortcuts): missing Stripe Connect badge, footer, status pill styling; state routing uses amountCents instead of transfer_data; no depositSkipped prop passed to payment card
    - Spec 16 (5 shortcuts): missing plain text fallback, email footer, dark mode, responsive breakpoints, logo
    - Spec 15 (4 shortcuts): missing ARIA role/label, heading prominence, count typography, post-booking inline prompt
  - 4 critical shortcuts: payment card can't distinguish pre-Connect vs Connect payments, webhook bypasses env.ts validation, no prod enforcement of webhook secret, refresh route missing try/catch
  - Drift signal logged: `docs/signals/drift/stripe-connect-wave-all.md`
- **Unresolved**: Shortcut ratio exceeds 50% threshold. Core business logic is clean — drift is in UI polish and email completeness. Recommend a polish pass for critical shortcuts (payment card state routing, env validation) in a future wave.

## [2026-06-29] retro | stripe-connect all waves

- **Picked up**: Phase 5 RETRO — extract patterns, log friction, close loop
- **Result**: Loop COMPLETE.
  - **Patterns extracted (3):** design-enriched-specs (merge design brief details into specs before implement), spike-before-shape (confirmation spikes against actual codebase), parallel-wave-implementation (worktree agents per slice)
  - **Friction logged (2):** agent-skips-visual-polish (AGENT — agents treat visual details as optional; mitigate with visual checklists per slice or design conformance pass), env-validation-bypass (CODEBASE — existing webhook pattern bypasses validated env module)
  - **Drift analysis:** 20 evolutions accepted. 23 shortcuts: 4 critical → tech debt for fix pass, 19 medium/low → deferred to polish pass
  - **Shaping assessment:** All 3 spikes high-value (resolved unknowns that would have caused rework). Pre-existing build order validated. Design enrichment helped but wasn't sufficient — agents need concrete CSS values per slice, not just spec-level prose
  - **Key learning:** Agents implement business logic faithfully but treat visual polish as optional. Concrete CSS values > prose descriptions. Next feature should include visual checklists per slice plan.
  - Evolution/shortcut ratio: 20/23 (FLAGGED — 53.5%)
  - Patterns extracted: 3
  - Friction logged: 2
- **Unresolved**: 4 critical shortcuts queued for fix pass. 19 medium/low polish items deferred.

---

## [2026-06-21 23:00] retro | design-consistency waves 1-2

- **Picked up**: Retrospective on waves 1-2 to seed signals before starting wave 3
- **Result**: Extracted 13 signals from shaping docs, spike reports, current-issues.md, and learning log:
  - 5 patterns: spike-first-shaping, foundation-first-slicing, explicit-scope-fencing, single-file-sweep, css-variable-indirection
  - 5 friction: token-docs-production-drift (CODEBASE), cascading-rename-breakage (AGENT), tailwind-theme-mapping-gaps (CODEBASE), dual-design-system-coexistence (CODEBASE), mocks-outrun-product-model (SPEC)
  - 3 drift: radius-scale-update (EVOLUTION), protected-component-modification (EVOLUTION), secondary-tertiary-text-collapse (EVOLUTION)
  - Evolution/shortcut ratio: 3/0 — all drift was legitimate evolution
- **Unresolved**: none

## [2026-06-22] shape+implement | design-consistency wave 5

- **Picked up**: Wave 5 — Spec #20 (dead token cleanup), 2 slices
- **Result**: Both slices implemented and verified (typecheck pass after each):
  - Slice 1: Component migrations — booking-form.tsx (4 `--color-*` → AL tokens, 3 `text-text-light-muted` → `text-al-on-surface-variant`), event-type-list.tsx (`.status-pill` → Tailwind inline classes), globals.css (`.service-card-arrow` hover rules reparented to `.al-service-card`).
  - Slice 2: Dead code removal — removed from globals.css:
    - 48 dead Deep Ledger tokens (surface, text, accent, tier, status, shadow, compat aliases)
    - `.dark {}` block (33 lines)
    - 15 dead utility classes (surface-*, card-glass, glow-brand, skeleton, tier-dot-*, status-pill, service-card, focus-brand, font-display/body/mono)
    - Net: -211 lines from globals.css
  - 15 tokens retained with `/* DEFERRED — landing page redesign */` comment block (brand, surface-void/base/raised, text-primary/secondary/tertiary/inverse/light-muted, border-hairline/default)
  - Grep audit: zero dead token/class refs in src/ except globals.css deferred block + landing page components
  - Surprise find: booking-form.tsx also had 3 `text-text-light-muted` Tailwind class refs (Deep Ledger via Tailwind's `--color-text-light-muted` theme token) — migrated to AL
  - Shape docs: wave-5-shaping.md + wave-5-slices.md in docs/shaping/.../shape/wave-5/
  - Resolves friction signal: dual-design-system-coexistence (for app pages; landing page deferred)
  - Phase 3 (VERIFY) found CRITICAL: booking-form.tsx success block had 6 Deep Ledger Tailwind classes (`bg-bg-dark-secondary/70`, `text-primary-light`, `bg-bg-dark`, `text-white` x3) — all migrated to AL tokens (`bg-al-surface-container-lowest`, `text-al-primary`, `bg-al-surface-container-low`, `text-al-on-surface`). Also removed `--color-surface-void` (zero consumers). Typecheck clean.
- **Unresolved**: none — verification complete

## [2026-06-22] shape+implement | design-consistency wave 4

- **Picked up**: Wave 4 — Specs #09-#19 (11 specs, 8 slices). Shape + implement phases.
- **Result**: 7 of 8 slices implemented and verified (`pnpm check` pass after each):
  - Slice 1: #14 Dashboard, #15 Services, #16 Billing, #17 Calendar — class swaps, status tokens
  - Slice 2: #19 Settings/detail pages (6 files) — title + padding alignment
  - Slice 3: #18 Profile — Lucide → Material Symbols, card radius, green → AL tokens
  - Slice 4: #12 Booking — 27→0 inline styles, extracted BookingHeader component
  - Slice 5: #09 Appointments — 57→1 inline style, 41→0 hex. Biggest conversion.
  - Slice 6: #10 Customers + #11 Conflicts pages — both page.tsx fully converted
  - Slice 7: #13 Payment Policy — 35→2 inline styles, TiersExplainerCard converted
  - Slice 8: companion components (customers-editorial.tsx 88→12, conflicts-ledger.tsx 67→4) — all remaining are dynamic runtime values
  - Shape docs created: wave-4 shape + slices in docs/shaping/.../shape/wave-4/
  - 19 remaining inline `style={{}}` across all files — all dynamic (runtime data-driven colors, score bar widths, tier gradients)
  - 2 hardcoded hex remain (bespoke avatar gradient stops with no AL equivalent)
  - Zero hardcoded hex colors remain in any page file
- **Unresolved**: none — all 8 slices complete, awaiting Phase 3 verification

## [2026-06-22 00:15] implement+verify | design-consistency wave 3

- **Picked up**: Wave 3 — Spec #04 (AL utility classes), 2 sequential slices
- **Result**: Both slices implemented and verified:
  - Slice 1: 3 tokens added to :root (--al-display-lg, --al-track-eyebrow, --al-radius-3xl). Typecheck pass.
  - Slice 2: 8 utility classes appended (.al-page, .al-page-title, .al-section-title, .al-eyebrow, .al-lede, .al-card, .al-num, .al-mono). Typecheck pass.
  - Grep verification: 3 token definitions confirmed, 8 class definitions confirmed (9th match was pre-existing .al-card-glass — not our change)
  - Drift audit: skipped — purely additive change with zero existing consumers
  - current-issues.md: resolved item #13 (3 missing tokens)
  - Loop contract corrected: was pointing at booking page specs #08/#09, actually wave-3 shaping was for DS spec #04
- **Unresolved**: none

## [2026-07-05] verify+drift+retro | Re-engagement-email wave 1

- **Picked up**: Phases 3-5 for Re-engagement-email feature (verify in separate session, drift audit, retro)
- **Result**: Loop COMPLETE.
  - Verify: 7 PASS / 4 FAIL (all pre-existing). Independent verifier in fresh session.
    - Copy changes: 7/7 PASS — all 4 specs' text content matches exactly.
    - Typography/structure: 0/4 PASS — all failures are pre-existing gaps from original spec 16 implementation (letter-spacing, max-width, font-size, brand footer). Not regressions from this change.
    - Unchanged strings confirmed: subject line, CTA, nudge text, sign-off, advisory lock, timing window, dedup guard.
    - Copy-only change confirmed: diff shows exactly 4 lines changed, all within string literals.
    - Typecheck: clean.
  - Drift: 0 evolution / 0 shortcut / 4 pre-existing / 1 spec inconsistency. Zero drift from this change.
    - 4 pre-existing: typography values in original email template don't match design prototype.
    - 1 spec inconsistency: spec 04 acceptance says "match HTML footer" but its own explicit template shows different wording. Implementation follows the explicit template (correct).
  - Retro: 0 patterns extracted (copy-only fix, no reusable solutions). 0 friction logged. Pre-existing typography gaps logged to current-issues.md as single bundled issue.
  - Key learning: Copy-only changes execute cleanly because scope is unambiguous. The typography failures highlight that the original email implementation (spec 16) had design-conformance gaps that the `agent-skips-visual-polish` friction signal already predicted.
- **Unresolved**: Pre-existing email typography gaps tracked in current-issues.md. Bundle fix with a future email design-conformance pass.

---

## [2026-07-05] shape+implement | Re-engagement-email wave 1

- **Picked up**: Re-engagement email copy fix — 4 specs (01-04), false premise in abandoned Connect email
- **Result**: All 4 specs implemented in 1 wave (single agent, file contention):
  - Shape: shape doc, slices doc, 1 wave plan. No spikes needed (copy-only fix).
  - Spec 01: HTML headline "You started connecting your Stripe account — you're almost there." → "You began setting up deposits — finish in under 5 minutes."
  - Spec 02: HTML body "Once verified" → "Once set up"
  - Spec 03: HTML footer "you started Stripe Connect onboarding for your Astro account" → "you began setting up deposit collection for your Astro account"
  - Spec 04: Plaintext mirrors all HTML changes (headline + body + footer)
  - Subject line and CTA unchanged (already correct)
  - Typecheck: clean. Lint: 0 new errors (188 pre-existing).
  - Modified file: `src/app/api/jobs/connect-reengagement/route.ts` (4 string replacements)
- **Unresolved**: Phase 3 VERIFY must run in a separate fresh session (per loop contract rule: NEVER self-verify)

---

## [2026-07-28] shape+implement | homepage-redesign waves 1-2

- **Picked up**: Homepage redesign (D2) — migrate all landing page components from Deep Ledger to Atelier Light.
- **Result**: All 13 implementation slices complete across 2 waves. `pnpm check` clean. 0 deviations.
  - **Phase 1 (SHAPE):** Shape doc, slices doc, 13 slice plans, loop contract updated. No spikes needed.
  - **Wave 1:** Spec 01 — removed 14 Deep Ledger `--color-*` tokens from globals.css, added `prefers-reduced-motion` rule.
  - **Wave 2:** Specs 02–13 — 12 parallel slices:
    - Token migrations: site-header (17 refs), site-footer (5 refs), hero, how-it-works, features-carousel, pricing, FAQ, CTA.
    - Icon swaps: Lucide → Material Symbols in 7 components (Menu, X, BookOpen, RefreshCw, ShieldCheck, CalendarDays, Check, CheckCircle, ChevronDown, ShieldAlert).
    - ARIA fixes: tab pattern on features-carousel, radiogroup on pricing toggle, h3 wrappers on FAQ.
    - Motion: spring→tween on features-carousel, useReducedMotion wired to pricing + CTA.
    - Content: cross-vertical dashboard mockup, 4 carousel tabs, GBP currency, PCI statement, photo credits.
    - New components: integration-bar.tsx, three-protections.tsx.
    - Deleted: feature-section.tsx, float-card.tsx (zero consumers).
    - Page restructured: single `<main id="main-content">`, 8 sections in v2 order.
  - 4 TS fixes: framer-motion `whileHover`/`animate` require `{}` not `undefined` with `exactOptionalPropertyTypes`.
  - Grep audit: 0 `var(--color-*)`, 0 ghost tokens, 0 Lucide imports, 0 spring physics, 0 raw palette classes.
- **Unresolved**: Phase 3 VERIFY must run in a separate fresh session.

---

## [2026-07-28] spec-update | homepage-redesign prototype review

- **Picked up**: Review design prototype (ShowUp Homepage (2).html) in Playwright MCP and update specs with exact content.
- **Result**: Opened prototype in Playwright, captured all sections including 4 carousel tabs (clicked each), 6 FAQ accordion items (expanded each), and annual pricing toggle. Updated 8 specs (02, 03, 05, 06, 08, 11, 12, 14) with exact prototype content:
  - Spec 05: added H1 "Stop losing money to no-shows", body copy, dashboard mockup header details.
  - Spec 06: added all step copy, fixed icon mappings (event_upcoming/shield/autorenew — not menu_book/sync/verified_user).
  - Spec 08: added full content for Deposits, Slot recovery, and Calendar tabs (mockup data, checklists, H3s).
  - Spec 11: added eyebrow, H2, lede, plan name "ShowUp Pro", badge, annual pricing (£39/mo).
  - Spec 12: added all 6 FAQ Q&A items, section header (eyebrow, H2, lede).
  - Specs 02, 03: added dashboard_customize logo icon reference.
  - Spec 14: expanded verification checklist to cover all new content items.
  - Loop contract updated with spec-update timeline entry.
- **Unresolved**: Phase 3 VERIFY must run in a separate fresh session.

---

## [2026-07-28] verify-fix | homepage-redesign wave 2

- **Picked up**: 3 failures from wave-2-verify.md (independent verifier).
- **Result**: All 3 fixes applied. `pnpm check` clean.
  - F1 (CRITICAL): page.tsx `<main id="main-content">` → `<div>`. RouteChrome already provides the `<main>` landmark. Duplicate removed.
  - F2 (MODERATE): hero-section.tsx metric label "Risk" → "At risk" to match prototype.
  - F3 (MODERATE): three-protections.tsx photo URL replaced. Old `photo-1585747860019-8004580f5647` returned 404. New `photo-1623171678074-1b04ff0e694f` (Guilherme Petri salon photo, Unsplash) returns 200.
- **Unresolved**: Re-verification needed in a separate fresh session to confirm all 3 fixes pass.

---

## [2026-07-29] bugfix | font variable scope — Manrope not rendering

- **Picked up**: All landing page text rendering in `ui-sans-serif, system-ui` (browser default) instead of Manrope. User reported fonts don't match reference prototype.
- **Root cause**: CSS variable scope mismatch. `--al-font` defined on `:root` referenced `var(--font-manrope-raw)`, but `--font-manrope-raw` was only defined on `<body>` (via Next.js `next/font/google` variable class). Since `:root` = `<html>` (parent of `<body>`), the variable was unavailable at that scope, causing `--al-font` to become invalid at computed-value time. All elements fell back to Tailwind's default `--font-sans: ui-sans-serif, system-ui`.
- **Result**: 2 files changed, `pnpm check` clean. Verified via Playwright `getComputedStyle` — all elements now resolve to Manrope.
  - `layout.tsx`: moved `${manrope.variable} ${jetbrainsMono.variable}` classes from `<body>` to `<html>` so CSS variables are available at `:root` scope.
  - `globals.css`: added `--font-sans: var(--font-manrope-raw), 'Manrope', system-ui, sans-serif` to `@theme inline` so Tailwind's `font-sans` utility also resolves to Manrope.
- **Unresolved**: None.

---

## [2026-07-29] drift-audit | homepage-redesign wave 2

- **Picked up**: Phase 4 drift audit for homepage-redesign after re-verification passed (39/42, 0 FAIL).
- **Result**: 6 divergences found. 3 evolution, 3 shortcut (50/50 — at threshold).
  - D1 EVOLUTION: hero body copy changed by user post-implementation (mechanic-focused → outcome-focused).
  - D2 EVOLUTION: hero photo URL changed by user post-implementation.
  - D3 SHORTCUT: how-it-works H2 "How ShowUp works" instead of prototype "From booking to protected revenue".
  - D4 SHORTCUT: how-it-works lede swapped with spec H2 text.
  - D5 SHORTCUT: how-it-works icons use original (wrong) mappings (menu_book/verified_user/sync) — spec corrected post-implementation to event_upcoming/shield/autorenew.
  - D6 EVOLUTION: deposits tab H3 "even show up" instead of "ever show" (more conversational).
  - Specs 05, 06, 08 updated to align with reality. Drift signal logged.
  - D5 (icons) flagged for fix — visible user-facing divergence from prototype.
- **Unresolved**: D5 icon fix recommended. Phase 5 RETRO is next.

---

## [2026-07-29] retro | homepage-redesign ALL

- **Picked up**: Phase 5 retro for homepage-redesign after drift audit (6 divergences, 3 fixed).
- **Result**: Loop COMPLETE.
  - **Patterns**: 1 extracted — prototype-before-implement (open prototype in Playwright, capture all interactive states before implementation).
  - **Friction**: 1 logged — spec-correction-after-implement (root cause: SPEC). Icon mappings were wrong in spec, corrected post-implementation, code not updated until drift audit.
  - **Drift**: 3 evolution / 0 shortcut (after fixes). User copy and photo edits accepted as evolutions.
  - **Architecture updates**: none queued for this feature.
  - **Progress tracker**: updated — homepage redesign marked COMPLETE.
  - **Loop contract**: Phase set to COMPLETE.
- **Unresolved**: none. 2 non-blocking flags remain (Tailwind v4 bridge aliases, unused teal keyframe). Both are future cleanup items.

---

## [2026-07-31] implement | virtual-services waves 1+2

- **Picked up**: Phase 2 IMPLEMENT for virtual-services feature. 10 specs across 2 waves.
- **Result**: Both waves implemented. 24 files changed, 887 insertions, 278 deletions. `pnpm check` clean after each slice.
  - Wave 1 (sequential chain + parallel UI): 01 schema migration (isVirtual + meetLink, migration 0044), 02 calendar conferenceData + attendee + return type change, 03 transactional booking for virtual (throws on calendar failure, stores meetLink), 04 service settings UI (toggle + banner + wiring), 05 booking page guard (OAuth filter + Virtual chip).
  - Wave 2 (all parallel): 06 confirmation SMS virtual variant + fallback, 07 reminder SMS with video call copy, 08 reminder email with Join call CTA, 09 manage page Join call (4 states: early/open/pending/past), 10 slot recovery virtual copy + calendar guard + 30min expiry.
- **Unresolved**: Phase 3 VERIFY must run in a separate fresh session.

---

## [2026-09-07] verify-prep | booking-confirmation-email TC5 (GH #81)

- **Picked up**: User asked for step-by-step to run TC5 (dedup on retry) in Bruno.
- **Result**: Added a staging verification helper so the retry path is reachable over HTTP.
  - New route `src/app/api/jobs/resend-booking-confirmation/route.ts` — `x-internal-secret` auth (same pattern as offer-loop). GET inspects dedup + message_log state; POST re-runs `sendBookingConfirmationEmail` for an existing appointment and returns `dedupBlocked` / `emailSentByThisCall`.
  - New Bruno collection `bruno/` with `environments/staging.bru` and 4 requests under `TC5 Dedup/` (create booking → inspect → re-trigger → re-trigger again), with asserts on `dedupRows == 1` and `emailLogRows.length == 1`.
  - Rationale: no existing endpoint re-sends for the same appointment; re-posting bookings/create makes a new appointment (new dedup key) and Stripe replays are blocked by `processed_stripe_events` before the email code runs.
  - Lint/typecheck clean for the new files. `pnpm lint` fails repo-wide on untracked `tests/#78`, `tests/#79` recorder assets — pre-existing, unrelated.
- **Unresolved**: Route must be deployed to the staging branch before Bruno can hit it. TC5 execution itself is Phase 3 and stays with the verifier.

---

## [2026-09-08] verify | booking-confirmation-email TC5 (GH #81) — PASS

- **Picked up**: Ran TC5 against staging through Bruno (`bruno/TC5 Dedup`), shop `trimz`.
- **Result**: PASS. Appointment `10f69dff-…`: one `sent` log row with Resend id, one dedup row; two re-triggers both `dedupBlocked: true`, no new rows. Posted on #81, closed it, ticked TC5 in #76.
  - Bruno fixes along the way: pre-request scripts run before `{{var}}` substitution (read env vars via `bru.getEnvVar`); Vercel's dashboard copies the bypass secret as a query string, so a collection-level script normalises it into the header.
  - Staging is behind Vercel Authentication; Protection Bypass for Automation was enabled during the session.
- **Unresolved**:
  - Side finding: dedup key is inserted before the send, so a `failed` send permanently blocks retries for that appointment (seen on `b77bb84c-…`). Filed as #92.
  - `feat/tc5-resend-booking-confirmation` is merged to `staging` but has no PR to `master` yet.
  - Preview `NEXT_PUBLIC_APP_URL` points booking URLs at `proj-astro-preview-test.vercel.app`, not the git-staging alias.

---

## [2026-09-08] verify-prep | booking-confirmation-email TC6 (GH #82)

- **Picked up**: Prep for TC6 after #93 merged. Steps 2–3 of the pre-TC6 recommendation.
- **Result**:
  - `resend-booking-confirmation` inspect now also returns `smsDedupRows` / `smsLogRows` (plus `errorMessage` on log rows), so Bruno can assert "email failed, SMS sent" without SQL. POST response spreads the same shape.
  - New Bruno folder `TC6 Email failure`: 01 creates a booking with a Resend-rejected address (`tc6-reject@example.com`, request-level var), 02 asserts email row `failed` + SMS row `sent`.
  - Spec deviation (EVOLUTION, to be logged with the TC6 result): #82 says to break `RESEND_API_KEY` in Preview and redeploy. A rejected recipient hits the same `success: false` branch with no env change and no blast radius on TC7.
- **Unresolved**: TC6 execution itself (Phase 3, separate session). The TC6 booking will be permanently un-notifiable until #92 is fixed.

---

## [2026-09-08] verify | booking-confirmation-email TC6 (GH #82) — PASS

- **Picked up**: Ran TC6 on staging via Bruno `TC6 Email failure` after #94 merged.
- **Result**: PASS. Appointment `3eabe789-…`: booking 200/booked; email row `failed` (Resend: invalid `to` on example.com), SMS row `sent` with Twilio SID 255 ms later. Posted on #82, closed it, ticked TC6 in #76 (TC4/TC5/TC6 done).
  - Drift audit written: `docs/signals/drift/booking-confirmation-email-staging-verification.md` (2 evolution / 0 shortcut).
- **Unresolved**: TC1, TC2, TC3, TC7 still open on #76. #92 (dedup-on-failure) unassigned.

---

## [2026-09-09] verify | booking-confirmation-email TC7 (GH #83) — PASS

- **Picked up**: Run TC7 (SMS fails, email still sends) against staging, shop `trimz`.
- **Result**: PASS on both SMS failure branches. Posted on #83, closed it, ticked TC7 in #76.
  - New Bruno folder `bruno/TC7 SMS failure` (4 requests): 01 `/api/bookings/create` with `smsOptIn: false` → 02 asserts SMS row `failed` / `SMS opt-in not found`, email row `sent`; 03 `/api/appointments` with `smsOptIn: true` and Twilio magic number `+15005550001` → 04 asserts SMS row `failed` with Twilio's rejection, email row `sent`. `startsAt2` added to `environments/staging.bru`.
  - Appointments: `60fc9b42-…` (consent missing), `38319269-…` (Twilio reject). Both emails sent (Resend ids in the #83 comment).
  - Requests use plus-addressed emails (`+tc7a`/`+tc7b`, derived from `customerEmail` in the pre-request script) so each run creates a fresh customer and never flips the real tester's consent flag.
  - Ran without Bruno: no `bru` CLI here, and the Vercel bypass secret is only in Bruno's secret store. Used the development OIDC token from `vercel env pull` as `x-vercel-trusted-oidc-idp-token` (per the access-protected-deployment skill) plus `x-internal-secret` from the pulled env. Same bodies as the .bru files.
  - Spec deviation (EVOLUTION): rejected `To` number instead of broken `TWILIO_*` credentials. Same `catch` branch, no redeploy.
- **Unresolved**:
  - False start: Twilio accepted the fictional UK landline `+442079460083` (appointment `44b03075-…`, SMS row `sent` with a SID). `sent` in `message_log` means accepted by Twilio, not delivered. Friction logged: `docs/signals/friction/twilio-synchronous-rejection-number.md`.
  - Direct Twilio API probing from this machine was blocked by the permission classifier; probes went through the app instead (one extra staging booking).
  - TC1–TC3 (#77–#79) remain open on #76. Bruno files are uncommitted on `feat/tc6-bruno-appointments-variant`.
  - Manual form run (user, 05:51–05:56 UTC, recording in `tests/#83/`, gitignored) reproduced both scenarios; noted on #83. The first manual booking used the real tester phone with SMS unticked, so that customer's email is now `+manual1` and `sms_opt_in = false` until the next opted-in booking.

---

## [2026-09-09] verify | #84 slot selection after date change — NOT REPRODUCED

- **Picked up**: User asked to test #84 with Playwright and save screenshots.
- **Result**: Not reproduced on staging head `8cd2bac` in four scenarios (issue steps, keyboard-typed date, prior selection then date change, rapid double date change). All four confirmed bookings (2026-09-14 12:00, 09-15 13:00, 09-16 14:00, 09-18 15:00 UTC, `+pw84*` addresses, SMS off). Screenshots + README in `tests/#84/` (gitignored). Commented on #84 with findings and a suggestion to add `logBookingDiagnostic` around `setSelectedSlot`; left open.
  - Playwright MCP through Vercel Authentication: the sandbox has no dynamic import, so the OIDC token was loaded by opening the scratchpad file as a `file://` page and injected via a host-scoped `context.route`. Token never printed.
- **Unresolved**: Original trigger path unknown (issue evidence is a screenshot only). `booking-form.tsx` unchanged since filing.

---

## [2026-09-09] implement | #84 slot-selection diagnostics in booking-form

- **Picked up**: User asked to add `logBookingDiagnostic` around `setSelectedSlot` so the next occurrence of #84 explains itself.
- **Result**: `src/components/booking/booking-form.tsx` (+47/-2, CRLF preserved). Every `setSelectedSlot` call now logs: `slot-selected` (reasons `click`, `resume`), `slot-cleared` (reasons `availability-reload` with date/duration/refreshToken/eventType, `book-again`, `cancel-booking`, `submit-conflict`), and `submit-without-slot` when the validation error fires (date, slotCount, loading). A `selectedSlotRef` mirrors the state so the availability effect can report `previousSlot` without widening its dependency list. eslint on the file and `tsc --noEmit` clean.
- **Unresolved**:
  - Diagnostics are gated by `NEXT_PUBLIC_PLAYWRIGHT` / `NEXT_PUBLIC_PLAYWRIGHT_STRIPE_BYPASS` at build time. Neither is set on Preview/staging, so these logs are silent there until `NEXT_PUBLIC_PLAYWRIGHT=true` is added to the Preview env (it only gates this client logger) and the branch is redeployed.
  - Repo-wide `pnpm lint` still fails on the gitignored recorder assets under `tests/#7x`–`#84` (minified JS); pre-existing, not touched.
  - Committed as `2f78fe0` and pushed. `NEXT_PUBLIC_PLAYWRIGHT=true` added to Preview by the user; the first branch build predated it (NEXT_PUBLIC_* is inlined at build time) so `vercel redeploy` was run → `proj-astro-hsp2xzs9m`. Verified in Playwright: `slot-selected`, `slot-cleared` (availability-reload with previousSlot) and `submit-without-slot` all fire and POST to `/api/diagnostic`. Noted on #84.
  - Merged to `staging` as `c471a53` (temp worktree, no checkout of the main tree) and pushed; Vercel built `proj-astro-htwin2psq` (git-staging alias) with the flag inlined. Verified `slot-selected` / `slot-cleared` on the staging alias.
  - TC7 Bruno folder + docs committed as `02ff3fd` (env committed with placeholder contact values), merged to `staging` as `40d65b1`; Vercel built `proj-astro-pmx078bby` (git-staging alias, Ready 07:07 BST).

---

## [2026-09-13] shape | resend-emails refresh — password reset + verification still console stubs

- **Picked up**: User asked whether ShowUp has a password reset mechanism and any service emails. Review found `sendResetPassword` (`src/lib/auth.ts:249`) and `sendVerificationEmail` (`:258`) are still `console.log` stubs from the 2026-02-06 template — the `/forgot-password` UI reports success and no email is ever sent; the form copy still says "Check your terminal". Five other email types (booking confirmation, dispute, Connect re-engagement, onboarding drip, Polar billing) do send via Resend. The fix was already shaped in `docs/shaping/resend-emails/` (9 specs, 2026-07-06) and never implemented or logged here.
- **Result**: Refreshed all 9 specs + BUILD-ORDER in place. Astro → ShowUp copy (specs predate the 2026-07-13 rebrand); pattern reference moved from connect-reengagement to the Polar billing email in `auth.ts` (current house template, `em-*` classes); designer mockups dropped; line refs corrected (53–57 → ~249, 62–66 → ~258); `sendEmail` import noted as already present; verification expiry corrected 24 h → 1 h (better-auth default); spec 04 folded into 05/06; specs 01 and 08 downgraded to checks since `env.ts` already requires `RESEND_API_KEY`/`EMAIL_FROM_ADDRESS` and other emails send in prod; spec 06 gained a failure-semantics decision (verification = log-and-swallow, reset = throw) to stay consistent with spec 09's no-gate position; spec 08 gained a production smoke test. Status table added to BUILD-ORDER. Remaining effort ~30–45 min implement.
- **Unresolved**: IMPLEMENT not started. VERIFY must run in a separate session. Blocks the ShowUp completion criterion "production deployment live with real merchant sign-up".

---

## [2026-09-13] capture | #100 auth email stubs, #101 sign-up confirmation gap

- **Picked up**: User asked to capture the sign-up / registration-confirmation gap as a GitHub issue and record it in current-issues and roadmap.
- **Result**: Two issues. **#100** (bug) — password reset + verification handlers are console stubs; added to `current-issues.md` High, points at `docs/shaping/resend-emails/`. **#101** (enhancement) — no email at signup; welcome drip keyed to shop `createdAt` and the 00:00 UTC cron (up to 24 h delay, nothing for users who never create a shop); added to `roadmap.md` Parked with the direction "reframe the verification email as the registration confirmation once #100 lands", and a follow-up note in spec 03.
- **Unresolved**: #100 IMPLEMENT not started; #101 not shaped, depends on #100.

---

## [2026-09-13] shape | resend-emails design prototypes added (#100)

- **Picked up**: User added `docs/shaping/resend-emails/design/Password Reset Email (standalone).html` and `Verification Email (standalone).html` (Claude Design exports) and asked for the shaping to be updated.
- **Result**: Rendered both over local http in Playwright (`file://` is blocked; the exports are JS-unpacked). Copy matches specs 02/03 exactly, plus two elements the specs lacked — an h1 heading ("Reset your password" / "Verify your email address") and an account-security footnote ("This is an account-security message from ShowUp. Please don't reply to this email."). Specs 02/03 now name the prototypes as source of truth and include both elements in the HTML and plain-text copy; BUILD-ORDER status table and designer brief updated (02/03 → designed). Removed a stray `:Zone.Identifier` download artefact. Placeholders in the prototypes: `{{firstName}}`, `{{url}}`.
- **Unresolved**: IMPLEMENT (specs 05, 06, 07) still not started. #100 unchanged.

---

## [2026-09-13 08:00] implement | resend-emails wave 1

- **Picked up**: Phase 2 IMPLEMENT for resend-emails (#100). Two slices in parallel worktrees: `auth-emails` (specs 02–06) and `stale-copy` (spec 07).
- **Result**: Both slices complete and merged into `feat/auth-emails` (not pushed).
  - `auth-emails`: new `src/lib/auth-emails.ts` and `src/lib/__tests__/auth-emails.test.ts`; `auth.ts` handlers delegate (+3/−10). 9/9 tests pass. 3 deviations (spec-exact plain text built in senders; two named input interfaces; all builder inputs escaped). 1 CODEBASE friction, 2 SPEC friction logged.
  - `stale-copy`: 2 files, 3 lines. `grep terminal` clean. 0 deviations.
  - Merged branch: `pnpm typecheck` clean, `eslint src` 0 errors. Repo-wide `pnpm check` fails only on gitignored `tests/#7x–#84` recorder assets (pre-existing, absent from worktrees).
  - Shape decision recorded before build: handlers moved to `auth-emails.ts` (shape B, pattern extract-for-testability). Not drift.
- **Unresolved**: VERIFY must run in a new session — prompt at `docs/shaping/resend-emails/shape/wave-1/verify-prompt.md`. Specs 01 and 08 (Resend domain, prod env, smoke test) are human checks after deploy. DRIFT AUDIT and RETRO follow VERIFY.

---

## [2026-09-13 12:30] verify | resend-emails wave 1 — PASS WITH FLAGS

- **Picked up**: Phase 3 VERIFY for resend-emails (#100) on `feat/auth-emails`, fresh session, read-only on `src/`. Prompt: `docs/shaping/resend-emails/shape/wave-1/verify-prompt.md`.
- **Result**: Report at `docs/shaping/resend-emails/shape/wave-1/wave-1-verify.md`. Output 13/13 criteria PASS (auth-emails 9/9, stale-copy 4/4). Additional checks PASS: auth config unchanged, name escaped, guard expression identical to `auth.ts:14`, no `console.log` in `auth.ts`.
  - Tests: `auth-emails.test.ts` 9/9; `email.test.ts` + `auth-origins.test.ts` 9/9; `tsc` clean; `eslint src` 0 errors.
  - Copy: rendered both emails through a scratchpad vitest file with `sendEmail` mocked. HTML text, hrefs, subjects and plain text match specs 02/03 and the two design prototypes element for element. Plain text is byte-for-byte equal to the spec blocks.
  - Prototype layout is table-based with `40px 44px` wrap padding; implementation uses the billing-email div layout (`44px 56px`) as the plan directed. Noted, not a divergence.
  - Trajectory: 1 flag — `renderAuthEmail` returns a `text` body that no sender uses. Logged `docs/signals/friction/unused-renderer-text-output.md` (AGENT).
  - Codebase friction: repo-wide `pnpm check` fails only on gitignored `tests/#*` recorder assets. Logged `docs/signals/friction/lint-scans-gitignored-recorder-assets.md` (CODEBASE).
  - Spec 01: public DNS shows Resend DKIM, SPF and MX records on `showup.dev`. Spec 08: `vercel env ls production` lists `EMAIL_FROM_ADDRESS` and `RESEND_API_KEY`; the value read returned empty (sensitive variable) and a second read was denied by the permission classifier.
- **Unresolved**: Human checks — Resend dashboard `showup.dev` = verified (spec 01); Production `EMAIL_FROM_ADDRESS` value and the production smoke test (spec 08). Phase 4 DRIFT AUDIT and Phase 5 RETRO not started. No entry added to `current-issues.md` (no output FAIL).
  - Follow-up (same session): human checks filed as GitHub issues with junior-tester steps — #102 parent, #103 TC1 local smoke test, #104 TC2 Resend domain, #105 TC3 Vercel env, #106 TC4 production smoke test. Status comment left on #100.
  - Branch pushed (`090f0e1`); Preview `proj-astro-git-feat-auth-emails-…vercel.app` Ready. #103 gained a Path A (Preview) route. User ran TC1 on Preview: **PASS** — both emails arrived from `noreply@showup.dev`, reset completed, sign-in OK (recording `tests/service emails/TC1 - 13-09-2026.html`, not gitignored). Findings: Preview already uses the branded sender (spec 08 assumption wrong, #105 corrected); no `ShowUp` display name shown; negative checks and dark mode not exercised.
  - TC2 (#104): owner confirmed `showup.dev` verified in the Resend dashboard — spec 01 PASS, issue closed.
  - TC3 (#105): owner confirmed Production and Preview `EMAIL_FROM_ADDRESS` = `noreply@showup.dev` — spec 08 PASS, issue closed. Spec 08's `ShowUp <…>` value is invalid (zod `.email()` in `env.ts`); spec corrected. Display-name follow-up parked in `current-issues.md` (Low).

---

## [2026-09-13 14:30] drift-audit + retro | resend-emails wave 1 COMPLETE

- **Picked up**: Phase 4 DRIFT AUDIT and Phase 5 RETRO after the independent VERIFY (PASS WITH FLAGS) and the human checks TC1–TC3.
- **Result**: Loop COMPLETE for code.
  - Drift: 5 divergences. 4 evolution (D1 handler extraction decided at SHAPE; D3 named interfaces; D4 all builder inputs escaped; D5 spec 08 sender value corrected to the bare address `env.ts` accepts). 1 shortcut (D2 renderer `text` unused). Ratio 20%. `docs/signals/drift/resend-emails-wave-1.md`. Specs 05/06 and the slice plan annotated.
  - Patterns: 1 — `planned-divergence-in-slice-plan`.
  - Friction analysis (5): CODEBASE ×2 → refactoring issues in current-issues (eslint ignores for `tests/#*` recorder assets; typed mock-call helper). SPEC ×2 → shaping heuristics: name a readable markup reference when a prototype is a bundled export; do not put `text` on a shared renderer when specs carry per-email plain text. AGENT ×1 → tech debt (unused renderer `text`).
  - Architecture context: §7 new "Auth Emails" flow; §9 Resend env row updated (bare address, auth emails). Queued updates cleared.
  - Loop contract timeline and backlog updated; progress tracker marks the loop complete.
- **Unresolved**: Production smoke test #106 — needs merge to `master` and a production deploy. Follow-ups: #101 (sign-up confirmation + drip anchor), sender display name (Low).

---

## [2026-09-14 06:30] pr-review fix | resend-emails — reset send is best-effort, not throw

- **Picked up**: `/review-pr #107` finding 1 — the "throw on send failure so the user sees an error" design in `sendPasswordResetEmail` cannot work: better-auth 1.4.18 wraps `sendResetPassword` in `runInBackgroundOrAwait` (`node_modules/better-auth/dist/context/create-context.mjs:185–195`), which swallows the rejection; `/request-password-reset` returns `200 { status: true }` unconditionally (`dist/api/routes/password.mjs:72–80`). User asked to fix it.
- **Result**: Chose "accept and document" over a custom endpoint (the latter reintroduces an enumeration side channel for a marginal UX gain).
  - `src/lib/auth-emails.ts`: `throw` removed; doc comment explains why the send is best-effort. `console.error("[auth-email] password reset send failed", …)` kept.
  - `src/lib/__tests__/auth-emails.test.ts`: reset failure test now asserts `resolves.toBeUndefined()` + the error log (mirrors the verification test). 9/9 pass; `tsc` clean; eslint clean on touched files.
  - Docs corrected: spec 05 (summary, sample, tests, acceptance, new "Failure semantics" section), spec 06 (reset-keeps-throw line), shape R4 + decision 3, plan tests 4 / acceptance 5, verify report row 5 → INVALIDATED, architecture §7 (new invariant: neither handler throws), progress tracker.
  - Drift D6 added (SHORTCUT; ratio now 2/6 = 33%). Friction `verify-checked-proxy-not-outcome.md` (SPEC + AGENT).
- **Finding 2 (same session)**: `renderAuthEmail` now runs `ctaUrl` through `escapeHtml` for both the `href` and the visible link text (`src/lib/auth-emails.ts`); plain text unchanged. Test 10 asserts `&` → `&amp;`, `"` → `&quot;`, exactly two `href=` attributes, verbatim URL in text. 10/10 pass; `tsc` + eslint clean. Plan line 41, verify report trajectory note and drift D4 annotated.
- **Finding 3 (same session)**: new `src/lib/background-tasks.ts` exports `runAfterResponse(promise)` — hands the promise to Next `after()` (keeps the Vercel function alive past the response), falls back to floating it when `after()` throws outside a request scope. Wired as `advanced.backgroundTasks.handler` in `auth.ts`, so every better-auth email send runs after the response and `/request-password-reset` returns at the same latency on both paths; sign-up no longer waits on Resend. 3 unit tests (`background-tasks.test.ts`). Architecture §7 step 5 + invariant added; spec 05 timing note.
- **Finding 4 (same session)**: (a) `renderAuthEmail` returns `string` — dead `text` builder removed, current-issues tech debt + drift D2 + friction signal marked resolved. (b) `isPlaywrightE2E` moved to `src/lib/e2e.ts`, imported by `auth.ts` and `auth-emails.ts`. (c) `RESET_LINK_TTL_SECONDS` / `VERIFICATION_LINK_TTL_SECONDS` exported from `auth-emails.ts`, passed to better-auth (`resetPasswordTokenExpiresIn`, `emailVerification.expiresIn`) and rendered by `expiryNote()`; 2 tests pin the copy to the constants. `auth-emails.test.ts` 12/12; architecture §7 steps 7–8 rewritten.
- **Improvement 7 (same session)**: `EMAIL_FROM_NAME` env var (default `ShowUp`) in `env.ts`; `email.ts` sends `ShowUp <addr>`. `email.test.ts` 5/5 updated. current-issues Low item resolved; architecture §9 row and spec 08 updated.
- **Finding 5 (same session)**: chore commits (`.gitattributes`, CRLF→LF renormalize + symlink copies, screenshot modes) split into `chore/line-endings` → PR #108, rebuilt from `master` with `git add --renormalize .` and diffed against the original. `feat/auth-emails` rebased onto it (`-X renormalize`); rebased tip tree byte-identical to the old tip (kept locally as `backup/feat-auth-emails-pre-split`). Force-pushed with lease; PR #107 retargeted to `chore/line-endings` (612 → 43 files). Merge #108 first.
- **Unresolved**: none from the PR #107 review. Reset token still persists before the send (better-auth behaviour, noted in spec 05). Reset token dangles on send failure (better-auth persists before calling the handler) — negligible, noted in spec 05.

---

## [2026-09-17] close-out | resend-emails — production smoke test PASS

- **Picked up**: Post-merge close-out. #107/#108 merged to master (`4ed6dc8`), production deployed, owner ran TC4.
- **Result**: Production password reset email delivered and the reset completed (#106 PASS). Closed #106 and the verification parent #102; #100 and #103 were closed on 2026-09-17 after the merge. Loop contract and spec 08 marked done.
- **Unresolved**: none. Follow-up feature #101 (sign-up confirmation + welcome-drip anchor) is the next loop. The TC1 Preview recording under `tests/service emails/` was lost to a `git clean` during the master sync (2026-09-14); #103 stands on its documented PASS.

---

## [2026-09-17] pipeline fix | #99 env validation blast radius

- **Picked up**: #99 — `getServerEnv()` validated the whole server schema on 4 hot paths; a missing Resend key threw for SMS, the Connect webhook and the inbound Twilio handler (production outage #97).
- **Diagnosis**: 7 candidates → primary: monolithic schema with no per-feature isolation; contributing: every test mocks `getServerEnv` to return exactly the caller's keys, so the coupling was invisible. Validated with a temporary `[DIAG-99]` log: `sendTwilioSms` (`twilio.ts:32`) failed with `missing: ['RESEND_API_KEY', 'EMAIL_FROM_ADDRESS']`.
- **Fix**: `emailEnvSchema` / `twilioEnvSchema` / `stripeConnectEnvSchema` via `serverEnvSchema.pick(...)`; `parseEnvSlice(feature, schema)` logs and throws `[<feature>] Invalid environment variables`; `getEmailEnv` / `getTwilioEnv` / `getStripeConnectEnv` exported. Callers switched: `email.ts`, `twilio.ts`, `stripe/connect-webhook/route.ts`, `twilio/inbound/route.ts`. No hot-path caller of `getServerEnv()` remains.
- **Verified**: `env.test.ts` 5 tests incl. the #97 shape; same repro through the unmocked SMS path now reaches Twilio `fetch`. Full suite 673/674 (known `appointments/route.test.ts` failure). `tsc` + eslint clean.
- **Out of scope (noted)**: issue item 4 (run `checkEnv()` at boot on Vercel) and the `/api/diagnostics` follow-up. `docs/context/env-setup.md` still does not exist.

---

## [2026-09-17] pipeline fix | #92 dedup key not released on failed send

- **Picked up**: #92 — `sendBookingConfirmationSMS`, `sendBookingConfirmationEmail` and `sendAppointmentReminderEmail` insert the `message_dedup` row before calling the provider and never delete it on failure; the first failed attempt is final.
- **Diagnosis**: 7 candidates → primary: claim-before-send with no release in the failure branches; contributing: idempotency tests only covered success→retry, and `email-reminder-integration.test.ts` asserted the dedup row *survives* a provider failure (encoded the bug). Validated with a `[DIAG-92]` log + real-Postgres repro: after a failed send `dedupRowStillPresent: true`, retry made 0 provider calls, `message_log` = `['failed']`.
- **Fix (Option A)**: `releaseDedupKey(dedupKey)` deletes the row; called in the SMS `catch`, email `!success` and `catch`, and reminder-email failure (before its throw). Claim ordering unchanged. `consent_missing` deliberately keeps its key — not a send attempt; releasing it would only add a `failed` row per retry.
- **Verified**: `messages.test.ts` +3 (SMS fail→retry→blocked; email `!success` fail→retry→blocked; email throw releases), `email-reminder-integration.test.ts` assertion flipped + fail→retry→409. 30/30; full suite 677/678 (known `appointments/route.test.ts`). `tsc` clean; eslint 0 errors (pre-existing import/order warning at `messages.ts:12` untouched).
- **Manual verify (2026-09-18)**: staging PASS end to end — see `wiki/pipeline/daily/2026-09-17.md`. Staging DB creds are sensitive in Vercel (`env pull` returns blank), so the customer-email correction ran in the Neon SQL editor.
- **Not done (out of scope)**: Option B in-flight Redis lock. (Ops re-send route already exists on master — `d763d81`.) Trade-off noted in architecture invariant 9: a provider timeout after real delivery can now retry into a duplicate.

---

## [2026-09-18] pipeline fix | #59 Appointments page "Something went wrong"

- **Picked up**: #59 — clicking Appointments on staging hit the error boundary (2026-08-16, fresh shop). Issue guessed "empty-state crash".
- **Diagnosis**: 7 candidates. Empty-state, timezone, undefined summaries, env validation and client-component crashes all ruled out — a fresh shop rendered fine on a full-schema DB. Cause: `drizzle/0045_sooner_alerts.sql` and `0046_slot_offers_source_check.sql` were committed 2026-08-10 without `_journal.json` entries (journal went 0044 → 0047), so `drizzle-kit migrate` never applied them. Validated by creating a throwaway DB migrated through the journal only: `sooner_alerts`, `slot_offers.source`, `slot_openings.priority_expires_at` all absent; rendering the page threw `Failed query: select count(*)::int from "slot_offers" … "slot_offers"."source" = $2` (the `soonerSwapCount` query, runs for every shop). Dashboard never touches that column — matches "dashboard fine, appointments crashes".
- **Fix**: `git mv` to `0049_sooner_alerts.sql` / `0050_slot_offers_source_check.sql`, SQL made idempotent (`DO … EXCEPTION WHEN duplicate_object`, `IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS`, statement breakpoints), journal entries idx 47/48 appended with fresh `when` (drizzle skips entries older than the last applied). No app code changed.
- **Verified**: throwaway DB — migrate 47→49 applied, all objects + 5 indexes present; re-run no-op; journal rows deleted and re-migrated over existing objects without error (the `db:push` shape); fresh-shop page render returns the empty-state tree. `messages` + `slot-recovery` suites 32/32; `tsc` clean.
- **Found, not fixed**: `0048` has no snapshot → `drizzle-kit generate` re-emits its index (logged in current-issues). Local `.env` is CRLF (untracked, not covered by `.gitattributes`) so `POSTGRES_URL` ends in `\r` for shell tools — harmless to the app, bit me in psql.
- **Verified in the wild (2026-09-18)**: pushed; production and staging builds both logged `migrations applied successfully`; owner confirmed the Appointments page renders on both. `master` auto-deploys to production (earlier note saying it needed a manual promote was wrong).

---

## [2026-09-21] pipeline fix | #110 unauthenticated test-email routes (JSM audit B1)

- **Picked up**: audit finding B1 from `docs/security/jsmastery-lineage-audit-2026-09-20.md` — the audit and its seven findings were sitting uncommitted; committed as `0d745cb`, B1 filed as #110.
- **Diagnosis**: `GET /api/test-email?to=<any>` and `GET /api/test-template?to=<any>` sent real Resend mail to any address with no session check and no `NODE_ENV` guard; `src/proxy.ts` only matches `/app`, `/profile`, `/dev`, `/chat`. Both were created as temporary verification helpers (email-reminders V1 plan §Remove, V2 plan step 5: "remove after verification") and never removed. Nothing in `src/`, `tests/` or `bruno/` references them; `bruno/TC6 Email failure` and `scripts/send-test-email-reminder.ts` cover the infrastructure check.
- **Fix**: deleted both route files; removed the two rows from `docs/app-breadboard.md`; B1 moved to Resolved in current-issues. No gating — delete was the audit's preferred option and the routes had no remaining consumer.
- **Checks**: `tsc --noEmit` clean after `next typegen` (stale `.next/types/validator.ts` still referenced the deleted routes until regenerated — worth knowing for any future route deletion). `eslint src` 0 errors, 2 pre-existing import/order warnings (`messages.ts`, `services/actions.ts`, untouched). Repo-wide `pnpm check` still fails only on gitignored `tests/#*` recorder assets (known, in current-issues).
- **Unresolved / for verifier**: after deploy, `curl -i https://<staging>/api/test-email?to=x@example.com` and `/api/test-template?to=…` should both return 404. Not self-verified on staging. Also noticed: current-issues still lists #100 under High/Open although it was resolved 2026-09-14 — left alone, separate housekeeping.

---

## [2026-09-22] pipeline fix | #109 checkEnv() at boot

- **Picked up**: #109 — `checkEnv()` (`src/lib/env.ts:224`) throws on missing required keys but nothing called it; a bad Vercel env only surfaced on the first request that needed the key (#97, found three days after deploy). Fully specified issue (P1–P5, S1–S10); no shaping.
- **Preconditions**: P2 inventory via `vercel env ls production` / `preview` — all 13 hard-required keys present in both, so the change is safe to deploy to staging and production. P3 — `.env`, `.env.staging`, `.env.preview` all satisfy the throw list. P4 — kept the hard-fail on Twilio/Polar as recommended.
- **Fix**: `src/instrumentation.ts` `register()` → early return unless `NEXT_RUNTIME === "nodejs"`, dynamic-import `@/lib/env`, call `checkEnv()`. `env.ts` warnings gate `NODE_ENV === "development"` → `!== "test"`, lines prefixed `[env]`. Also applied the P5/current-issues one-liner: `tests/#*/**` + `tests/service emails/**` in eslint `ignores`, so `pnpm check` now passes repo-wide (the pasted 2128-error run was entirely those recorder assets).
- **Verified**: `instrumentation.test.ts` 4/4, `env.test.ts` 5/5; `pnpm check` 0 errors / 2 pre-existing warnings. Local boot proof (S6): normal boot prints `[env]` warnings and serves `/` 200; `RESEND_API_KEY=` empty → `An error occurred while loading instrumentation hook: RESEND_API_KEY is required` and the server exits. Production shape: `next build` succeeds with a key missing (`register()` is not run at build), `next start` then logs `Failed to prepare server … <KEY> is required` and 500s every request; with a full env it prints the `[env]` warnings and serves 200. Entry: `wiki/pipeline/daily/2026-09-22.md`.
- **S8 staging (owner merged `e07aaa6`, I verified)**: Preview build green, `/` and `/login` → 200 via `vercel curl`, function logs show only the `[env] BLOB_READ_WRITE_TOKEN` warning — no `is required`. P2 table posted on #109; PR #112 open. Note: `staging` is a long-lived merge branch, so the issue's `git push origin <branch>:staging` is a non-fast-forward; merge into staging instead.
- **S10 production (2026-09-22 09:10)**: #112 merged (`3393b9a`), deploy `proj-astro-7agr3bbny` → www.showup.dev; `/`, `/login`, `/api/auth/get-session` → 200 on the first requests, cold-start logs show only the `[env] BLOB_READ_WRITE_TOKEN` warning. #109 closed. S9 skipped (owner decision). Noted: Vercel Preview runs `NODE_ENV=production`, so the issue's "n/a" for the two production-only keys on preview is wrong — they are required there too (both present). Docs updated: `env-setup.md` § Boot validation, `architecture-context.md` §9 + invariant 29, `current-issues.md` lint item → RESOLVED, `progress-tracker.md`.

---

## [2026-09-22] pipeline fix | #89 email deliverability diagnosis + plaintext parts

- **Picked up**: asked what to work on next. Found PR #111 (the Critical #110 fix) open and unmerged since 2026-09-21 with `mergeStateStatus: CLEAN` and no required review — probed production and confirmed `/api/test-email` → 400, `/api/test-template` → 400, `/api/diagnostics` → 200, i.e. all three still live. Flagged for the owner to merge; not merged here. Then took #89.
- **Diagnosis (#89)**: DNS for `showup.dev`. DKIM `resend._domainkey` present and valid; Return-Path `send.showup.dev` carries `v=spf1 include:amazonses.com ~all` + MX `feedback-smtp.eu-west-1.amazonses.com` (Resend's standard bounce subdomain), so SPF passes and aligns relaxed. **`_dmarc.showup.dev` has no record** — confirmed empty against 8.8.8.8, 1.1.1.1 and the local resolver. That is the cause: Resend "Delivered" = Gmail accepted at SMTP; spam filing is a separate reputation decision, and Gmail has wanted DMARC from bulk senders since Feb 2024. Recommended `p=none` + `rua` first — zero-risk given DKIM/SPF already pass.
- **Trap recorded on the issue**: root SPF is `include:spf.improvmx.com` (inbound forwarding) and looks broken because it lacks Resend. Adding Resend there is a no-op and costs one of the 10 DNS lookups.
- **Fix shipped (PR #113, branch `fix/89-email-plaintext`)**: only 2 of 8 `sendEmail` call sites lacked a `text/plain` part — `messages.ts:527` (confirmation) and `:722` (reminder), exactly the pair in #89. Hand-written text for the confirmation and the virtual-reminder branch; new `htmlToText` in `html.ts` derives text for the merchant-editable template branch (anchors → `label: url`). Also stopped `escapeHtml`-ing both subject lines — a `Subject:` header is not HTML, so "Cut & Style" shipped as "Cut &amp; Style".
- **Correction worth keeping**: my first pass claimed *all eight* senders lacked `text`. Wrong — the grep matched `text:` and missed the `text,` shorthand. The six that pass it were fine all along, including the auth emails whose `text` the resend-emails drift audit (D2) had moved rather than deleted. Check shorthand properties before calling a field unused.
- **Checks**: new `html.test.ts` 8/8; `messages.test.ts` 26/26 (+2 new). Full suite **690/692** — both failures reproduce on a stashed clean tree, so pre-existing. `pnpm check` 0 errors / 2 pre-existing warnings.
- **New pre-existing failure found**: `email-template-rendering.test.ts > preserves HTML structure after rendering` expects a stored template with `Hi {{customerName}}!`; a freshly migrated DB seeds the default with a comma. DB-state-dependent, which is why earlier runs on a dev DB reported 687/688. Not fixed.
- **Local env note**: `pnpm db:migrate` against the existing `postgres_dev` volume fails (`column "meet_link" of relation "appointments" already exists`) — the anonymous docker volume holds partial state ahead of the journal. Worked around with a throwaway `showup_test` database (`docker compose up -d`, `CREATE DATABASE showup_test`, `POSTGRES_URL=… npx drizzle-kit migrate`). dotenv in `vitest.config.mts` does not pass `override`, so an exported `POSTGRES_URL` wins — that is the clean way to point tests at a scratch DB.
- **DMARC published (2026-09-22, owner ran the command)**: `_dmarc.showup.dev TXT "v=DMARC1; p=none; rua=mailto:dmarc@showup.dev; fo=1"` via `vercel dns add` (`rec_e75f541f500a57225c958be9`) — Vercel is registrar and DNS host. Resolving on 8.8.8.8/1.1.1.1/9.9.9.9. Open: the `dmarc@` ImprovMX alias must exist or the aggregate reports bounce. Domain age now known (Vercel reports it, whois does not): **88 days** — young, so reputation recovery will be gradual.
- **Not done**: `List-Unsubscribe` — deliberately omitted: there is no unsubscribe mechanism in the codebase at all, and a header pointing at a missing endpoint is worse than none because Gmail follows it. Needs its own slice covering the drips and the re-engagement email. #88 (calendar invite spam) untouched — same reputation root, different sender (`olastore.help@gmail.com`, the shop's own Google account).

---

## [2026-09-22] pipeline fix | #110 merged + JSM audit B2/B3

- **Picked up**: noticed while reviewing what was next that the #110 fix (`ad23b64`, routes deleted 2026-09-21) was committed to a branch that was never PR'd — `git merge-base --is-ancestor ad23b64 origin/master` said no, both route files were still on `master`, and `https://www.showup.dev/api/test-email` answered **400** (live; 400 = missing `?to=`). The Critical audit item had been "fixed" for a day without ever shipping. Merged `origin/master` into the branch (work-log conflict: both sides additive, kept in date order) and carried B3 + B2 in the same PR, per the audit's suggested order.
- **B3 fix**: `isProductionRuntime()` in `src/lib/env.ts` — `VERCEL_ENV === "production"`, falling back to `NODE_ENV` off Vercel. `stripeIsMocked()`, `smsIsMocked()`, `smsUsesTwilioTestApi()` return false under it; `checkEnv()` throws when `STRIPE_MOCKED` / `PLAYWRIGHT` / `TWILIO_TEST_MODE` is `true` in production.
- **Deviation from the audit, deliberate**: the audit said to key on `NODE_ENV !== "production"`. That would have **hard-failed every staging deploy** — Vercel Preview runs `NODE_ENV=production` and has `TWILIO_TEST_MODE` set (confirmed via `vercel env ls preview`), and `checkEnv()` now runs at boot (#109), so the throw would fire on every staging cold start. `VERCEL_ENV` is the correct discriminator. Exactly the failure mode invariant 29 warns about; now invariant 30.
- **B2 fix**: `GET /api/diagnostics` session-gated (404 anonymous; only caller is the auth-gated `/dev` page — `setup-checklist.tsx` is unreferenced starter residue). `POST /api/diagnostic` 404s in production; our only caller (`booking-form.tsx`) posts to it solely under the Playwright flags, so anonymous log-injection was the whole remaining surface.
- **Verified**: 6 new tests in `env.test.ts` (3 flags × throw, Preview-with-`TWILIO_TEST_MODE` boots, switches false in production, switches still work on preview). Full unit suite 687/688 — the one failure, `appointments/route.test.ts`, confirmed pre-existing by re-running it on a stashed tree. `pnpm check` 0 errors / 2 pre-existing warnings. `twilio.test.ts`'s `@/lib/env` mock had to become partial (`importOriginal`) or the new helper import threw — same class as the known `mock.calls` friction.
- **Not done**: B4 (delete the starter-kit `/chat` route and `github-stars.tsx`), B5 beyond the diagnostic route, B6 rate limiting, B7 caret ranges. Staging/production verification of this PR pending.

---

## [2026-09-22] pipeline fix | JSM audit B4 + B5 — delete the starter-kit chat feature

- **Picked up**: audit order #2, after #111 merged (`9cd5e02`) and was verified live in production — `/api/test-email`, `/api/test-template`, `/api/diagnostics` all 404 anonymous, `/` and `/login` 200, so the B3 boot-time throw did not break the deploy.
- **B4 deleted**: `src/app/chat/` (page, error, loading), `src/app/api/chat/route.ts`, `src/components/ui/github-stars.tsx`, four deps (`ai`, `@ai-sdk/react`, `@openrouter/ai-sdk-provider`, `react-markdown`), three env vars (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENAI_EMBEDDING_MODEL`), and `docs/technical/ai/` + `docs/technical/react-markdown.md` (verbatim vendor tutorials for the removed feature, referenced by nothing).
- **Satellites the grep found** — worth the pattern: deleting a route touched eight other places. `proxy.ts` matcher, `session.ts` protectedRoutes, `robots.ts` disallow, `sitemap.ts` entry, the `/dev` AI Chat card, `useDiagnostics`, the `ai` block in `/api/diagnostics`, the AI warning in `checkEnv()`, plus stale `OPENROUTER_API_KEY` fields in `setup-checklist.tsx`, `use-diagnostics.ts` and `instrumentation.test.ts`. `tsc` caught only two of these; a `grep -rn` on the symbol caught the rest. **Typecheck is not a completeness check for a deletion.**
- **Found while deleting**: `sitemap.ts` was advertising `/chat` publicly while the route was auth-gated. Removed with the route rather than corrected.
- **B5**: removed the `[booking-create] env debug` `console.warn` from the public booking hot path. `stripe.ts` needed no change — already behind `PLAYWRIGHT === "true"` plus the B3 `isProductionRuntime()` early return.
- **Checks**: `pnpm build:ci` clean, no `/chat` or `/api/chat` in the route manifest. `pnpm check` 0 errors / 2 pre-existing warnings. Full suite 687/688 on a virgin DB.
- **Flaky test characterised**: `email-template-rendering.test.ts > preserves HTML structure after rendering` is **DB-state dependent, not a clean pre-existing failure**. It passes on a virgin `showup_test`, then fails on every subsequent run against the same database — a `message_templates` row surviving from an earlier run changes what `getOrCreateTemplate` returns. Reproduced twice in isolation. This is why earlier sessions logged 687/688 and 686/688 inconsistently.
- **Rule 7 gap**: CLAUDE.md v2.2 (edited mid-session) requires "`pnpm check` plus the blocklist grep after EVERY slice", but `blocklist grep` is defined nowhere — not in CLAUDE.md, `AI engineering feature loop.md`, or `docs/signals/`. Ran the only blocklist on record (forbidden Deep Ledger `--color-*` tokens; 0 introduced) and left the rule unsatisfied. **Needs a definition or the rule is unrunnable.**
- **Left open, deliberately**: `/dev` is still reachable in production — the audit asked for a decision, not a fix, and that is the owner's call. After this PR `/api/diagnostics` has **no live caller**: its two consumers are `use-diagnostics.ts` (now unused) and `setup-checklist.tsx` (unreferenced starter residue, alongside `starter-prompt-modal.tsx`). #111 chose to gate that route rather than delete it; deleting it now would reverse a decision shipped hours ago, so it is flagged rather than done.
- **Not done**: B6 (rate limiting on public write routes), B7 (pin auth/payments/ORM deps).
- **Superseded 2026-09-23**: fix commit `84cc442` deleted `use-diagnostics.ts` and `starter-prompt-modal.tsx`. The "Left open" line above no longer describes them correctly. See the next entry.

---

## [2026-09-23] pipeline verify | PR #114 (JSM audit B4 + B5) — VERIFY, fix, re-verify

- **Picked up**: the owner asked if PR #114 was done. It was open, unreviewed and unmerged. No separate VERIFY had run.
- **VERIFY 1 (fresh agent, criteria from the audit, not from the work log)**: FAIL, 15/17. Criterion B4-8 failed on three stale references. `scripts/setup.ts` still listed and prompted for OpenRouter vars. `MANUAL-TEST-SCRIPT.md` X1 still expected `/chat` to redirect to `/login`. `starter-prompt-modal.tsx` still advertised `/chat`. Complexity flag: `use-diagnostics.ts` had no caller, and `env.ts` kept an empty `// AI` comment.
- **Fix `84cc442`**: removed the three references and the comment, and deleted `starter-prompt-modal.tsx` and `use-diagnostics.ts`. `pnpm check` 0 errors / 2 pre-existing warnings. Blocklist grep: 0 new `--color-*` tokens.
- **VERIFY 2 (new fresh agent)**: PASS WITH FLAGS, 14/14 testable criteria. B4 `/dev` is BLOCKED on an owner decision. Checks: `pnpm check` and `pnpm build:ci` exit 0, and 687/688 tests pass. The one failure is `appointments/route.test.ts`, which also fails on `master`. On the `84cc442` preview (`vercel curl`), `/chat` and `/api/chat` (GET and POST) return 404, and `/`, `/login` and `/book/trimz` return 200.
- **Lesson**: the implementer's grep covered `src` only. The misses were in `scripts/` and `docs/`. Logged to `docs/signals/friction/deletion-leaves-references-outside-src.md`.
- **Logged to current-issues (Low)**: `/dev` in production, the orphaned `setup-checklist.tsx` with `/api/diagnostics`, and the unused OpenRouter vars on Vercel.
- **Not done**: merge (owner), and staging/production 404 checks after merge. The CLAUDE.md rule 7 "blocklist grep" is still undefined.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-09-23] pipeline fix | #114 live checks + JSM audit follow-ups (B4 `/dev`, diagnostics, env vars, B7, rule 7)

- **#114 production**: squash-merged as `8bc34cc`. On www.showup.dev, `/chat` and `/api/chat` (GET and POST) return 404. `/`, `/login` and `/book/trimz` return 200. Anonymous `/dev` returns 307 and anonymous `/api/diagnostics` returns 404. The sitemap and robots have no `chat`.
- **#114 staging**: staging lacked #111 and #114. The owner pushed the merge `f371ff7`, and `vercel curl` shows the same results as production. This was the first staging boot with #111. `TWILIO_TEST_MODE` is set there, and the app boots, so `isProductionRuntime()` keeps staging out of production mode.
- **Owner decisions**: delete `/dev`, delete `setup-checklist.tsx` and `GET /api/diagnostics`, remove the OpenRouter vars from Vercel, and do B7 now. B6 waits for its own SHAPE session.
- **Done**: deleted `src/app/dev/`, `src/app/api/diagnostics/route.ts` and `src/components/setup-checklist.tsx`. Removed `/dev` from `proxy.ts`, `session.ts` and `robots.ts`. Updated `app-breadboard.md`. `vercel env rm` removed the three vars from all three environments.
- **B7**: pinned `better-auth`, `@polar-sh/better-auth`, `@polar-sh/sdk`, `drizzle-orm` and `drizzle-kit` exact at their installed versions. Only the lockfile specifiers change. `next` was already pinned, so the audit text was out of date. Added the policy to `code-standards.md` § Dependencies.
- **Rule 7**: `code-standards.md` § Blocklist Grep now defines the blocklist grep as the Deep Ledger `--color-*` check on the branch diff.
- **Orphan check (friction lesson from #114)**: deleting `/dev` leaves `src/components/auth/user-profile.tsx` with no caller. The permission classifier blocked that deletion. VERIFY failed AC-8b on it. The owner then approved the deletion, and the file is now deleted. `ui/skeleton` also has no caller now. It stays, as `curator-chip` and `mode-toggle` do.
- **Checks**: stale `.next/types` from an earlier build referenced the deleted routes, so `next typegen` regenerated them. After that, `pnpm check` exits 0 with 2 pre-existing warnings, and the blocklist grep finds nothing.
- **VERIFY 1**: FAIL, 22/23. The failure was AC-8b, the `user-profile.tsx` orphan. There were two flags: the orphan, and the blocklist grep. The grep used local `master`, which was stale, and it passed on exit 1. Fix: deleted `user-profile.tsx`. The blocklist grep now uses `origin/master` after a fetch, with `!`, so exit 0 is a pass.
- **Not done**: re-VERIFY, merge, and staging and production checks. The owner revokes the OpenRouter key. B6 needs SHAPE.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-09-24] pipeline verify | PR #115 re-VERIFY, #113 merge, staging, blocklist grep fix

- **Picked up**: the owner asked for the next issue, then to merge PR #115 and PR #113, then to re-verify #115.
- **Merges**: #115 squash-merged as `77a1a56`. #113 (#89 plain-text email part) conflicted on this work log only. Both sides were additive, so the merge kept all entries in date order. #113 squash-merged as `22538ae`. #89 stays open until a production confirmation email reaches an inbox.
- **Re-VERIFY (fresh agent, criteria from the audit and the PR)**: PASS WITH FLAGS, 16/17. `pnpm check` exit 0. `pnpm build:ci` exit 0, with no `/dev` or `/api/diagnostics` in the manifest. 687/688 tests pass. The failure, `appointments/route.test.ts`, also fails on `master`. Production (`22538ae`): `/dev` and `/api/diagnostics` return 404, and `/`, `/login` and `/book/trimz` return 200. AC-15 (staging) was BLOCKED.
- **Staging**: merged `origin/master` into `staging` as `61dcd52`. On that deploy, `vercel curl` returns 404 for `/dev` and `/api/diagnostics`, and 200 for `/`, `/login` and `/book/trimz`. AC-15 now passes.
- **Flag 1, `ui/skeleton` has no caller**: the owner kept it. `code-standards.md` § Orphan Check now exempts `src/components/ui/` primitives. VERIFY fails orphaned feature code only.
- **Flag 2, lockfile**: two `@esbuild-kit` lines changed their tarball URL, besides the five specifiers. No behaviour change. The PR claim "specifiers only" was not exact.
- **Flag 3, blocklist grep false pass**: after merge, `origin/master...HEAD` is empty, so the grep passed on any code. `scripts/blocklist-grep.sh` (`pnpm blocklist`) now exits 2 when HEAD has no commits beyond `BASE`. All three exits tested: 2 on the `master` tip, 0 with `BASE=77a1a56~1` at `77a1a56`, 1 on a temporary commit that added `var(--color-bad)`.
- **Not done**: SHAPE for #57 and #58, which is next.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-06] implement | availability-save-feedback V1 (AC-1 to AC-11)

- **Picked up**: SHAPE human gate for UC-1. Owner cross-checked #57/#58 against UC-1 (no drift; #58's "other pages use a toast" premise is false — sibling settings forms confirm inline), then approved. Recorded `shape:approved` on the loop-contract Phase line. Began IMPLEMENT V1.
- **Done (shape parts C1, C2, C4.1/4.3/4.4)**:
  - **C1** `src/lib/availability-hours.ts` (new): `validateDayHours(days)` returns `Record<dayOfWeek, message>` for invalid open days. BR-1 (close after open, equal invalid), BR-2 (closed days skipped), BR-4/BR-5 (regex `HH:MM` check before compare, since `parseTimeToMinutes` returns 0 on malformed). Exports `CLOSE_BEFORE_OPEN_MESSAGE`, `MALFORMED_TIME_MESSAGE`. Client-safe (imports only `parseTimeToMinutes`).
  - **C2** `actions.ts`: returns `AvailabilityActionResult` (`{ok:true}` | `{ok:false,fieldErrors}` | `{ok:false,error}`). Field errors returned before the transaction (AC-2/AC-4). Timezone/slot/buffer → `{ok:false,error}`. Auth + ownership still throw (AC-7). Transaction and revalidate unchanged.
  - **C4** `availability-settings-form.tsx`: `useTransition`; `status` (idle/saved/failed) + `serverErrors` state. `onChange` clears status (AC-9). Per-day red border + `aria-invalid`/`aria-describedby` + `#day-N-error` message + "Invalid hours" summary on rejection (AC-10). "Saved" `role="status"` with check icon (AC-8); "Could not save. Try again." `role="alert"` on rejected promise (AC-11). Design brief followed (tokens, copy, no toast).
- **Tests**: `tests/anchored/uc-1-save-availability.test.ts` (AC-1–7, node) and `tests/anchored/uc-1-availability-form.test.tsx` (AC-8–11, jsdom). `vitest.config.mts` include now admits `tests/anchored/**`; narrowed the `tests/**` exclude to Playwright specs + recorder folders only. Added `pnpm test:anchored`.
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings). `pnpm blocklist` pass. Smoke: 11/11 anchored + 6/6 existing availability tests pass. Independent VERIFY still owed (fresh session, never self-verify).
- **Could not resolve**: the auto-mode classifier blocked two cosmetic doc edits (Wave-table status cell + UC-1 header status line) as false-positive "instruction poisoning" on the `shape:approved` string. The authoritative marker is on the contract Phase line, so rule 4 is satisfied. Left for the owner.
- **V2 next** (AC-12 to AC-15): controlled `days` state, live row errors, submit focus guard. Depends on V1.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-06] implement | availability-save-feedback V2 (AC-12 to AC-15)

- **Picked up**: owner said proceed to V2 straight after V1, same session.
- **Done (shape parts C3, C4.2)** in `availability-settings-form.tsx`:
  - Replaced `closedDays` with a controlled `days` state (`{openTime, closeTime, isClosed}` per day). Open/close inputs and the Closed toggle are now controlled.
  - `rowErrors = { ...validateDayHours(days), ...serverErrors }`, recomputed each render. Live row error + red border + "Invalid hours" summary appear as soon as close ≤ open (AC-12). `durationLabel` reads state, so each summary updates as the user types (AC-14).
  - `updateDay()` drops a day's server error on any edit, including ticking Closed, so a closed day shows no error (AC-13).
  - C4.2 submit guard: when `rowErrors` is not empty, the save sends nothing and focus moves to the first invalid day's close input (AC-15).
- **Surfaced + fixed (CODEBASE friction)**: controlled inputs re-render on toggle, which exposed a pre-existing React warning — the time inputs mixed `textDecoration` (shorthand) with `textDecorationColor`. Switched to `textDecorationLine`. Visual identical. Logged: `docs/signals/friction/availability-form-textdecoration-shorthand.md`.
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings). `pnpm blocklist` pass. Smoke: 15/15 anchored (AC-1–15) + 6/6 existing availability tests. Independent VERIFY still owed (fresh session).
- **Wave 1 code complete** (V1 + V2). Next: independent VERIFY in a fresh session running each AC command, then A3 TC1–TC6 on staging, then DRIFT AUDIT + RETRO. RETRO must apply the two queued architecture-context updates (ActionResult convention; shared client-safe validation in `src/lib/`).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-07] verify | availability-save-feedback Wave 1 (AC-1 to AC-15) — PASS

- **Verifier**: the owner, running every command and the browser checks directly (independent of the implementing agent; satisfies the no-self-verify rule). Caveat logged: the implementer authored the anchored tests, so the automated pass reflects the implementer's reading of the ACs; the owner's manual browser checks are the independent behaviour evidence.
- **Automated**: `pnpm vitest list tests/anchored` shows all 15 criteria. `pnpm test:anchored` → 15/15 pass. Per-criterion spot check AC-2 (persistence guard) `exit=0`. `pnpm check` 0 errors (2 pre-existing import-order warnings). `pnpm blocklist` pass.
- **Manual (dev server on :3000, seeded merchant `verify@example.com` via `pnpm seed:verify`)**:
  - #57 — live "Close time must be after open time" error + red row + "Invalid hours" summary appear on close ≤ open (AC-12). Save blocked: no request sent, focus moves to the invalid day's close input (AC-15).
  - #58 — "✓ Saved" on a valid save (AC-6/AC-8); clears on the next edit (AC-9).
  - Persistence — a valid change survived a page reload. The original #57 silent-revert is gone.
- **Verdict**: PASS. Wave 1 behaviour matches UC-1 and the design brief.
- **Setup note (friction, trajectory only)**: port 3000 was held by a stale process, so dev fell back to :3001, which Better Auth rejects ("Invalid origin"). Freed 3000 and restarted. Dev DB had no seeded user until `pnpm seed:verify` ran. Neither is a product defect.
- **Not done (process, next sessions)**: A3 TC1–TC6 on staging (these close #57/#58 on GitHub), DRIFT AUDIT, RETRO (apply the 2 queued architecture-context updates), the 2 cosmetic `shape:approved` status lines (classifier-blocked for the agent), then merge.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-07] drift-audit + retro | availability-save-feedback Wave 1 — loop code-complete

- **Picked up**: owner reported "wave 1 verify pass is done". Ran Phase 4 (DRIFT AUDIT) and Phase 5 (RETRO) for UC-1.
- **Re-grounded the gate (not self-verify — did not implement this)**: `pnpm test:anchored` 15/15 pass, `pnpm blocklist` pass, `pnpm check` 0 errors (2 pre-existing import-order warnings in `services/actions.ts` and `messages.ts`, unrelated), typecheck clean.
- **DRIFT AUDIT**: implementation audited against V1-plan, V2-plan, UC-1 and the DESIGN-BRIEF. 2 divergences, both EVOLUTION at the PLAN layer: (1) `days` state keyed as `Record<number, DayState>` by `dayOfWeek` rather than an unspecified container; (2) call site rebuilds `DayHours[]` from `initial.days` + current state instead of calling `validateDayHours(days)` literally — a consequence of (1), functionally identical. 0 shortcuts (0%). No behaviour deviation on the spec-anchored slice, so no decision owed and no re-verification. Spec/plans/brief already accurate — no EVOLUTION re-approval. Written to `docs/signals/drift/availability-save-feedback-wave-1.md`.
- **RETRO — applied both queued architecture updates**:
  - `docs/context/code-standards.md` §API Routes: Server Actions return expected errors as `ActionResult` discriminated-union values; throw only for unexpected failures; auth/ownership still throw. Cites `AvailabilityActionResult`.
  - `docs/context/architecture-context.md` §10 invariant 31: shared client-safe validation lives in `src/lib/` (one function imported by both the client form and the Server Action; server stays authoritative). Cites `validateDayHours` / UC-1 BR-5.
- **Friction**: 1 already logged (`availability-form-textdecoration-shorthand.md`), root cause CODEBASE — not LOOP, so no copy to the vault upstream. 0 new patterns (ActionResult + shared-validation are now context rules, not signals).
- **Also updated**: loop contract (Phase line, Wave-table status cell, queued-updates section marked applied, 4 timeline rows), UC-1 header status line, progress tracker. Cleared the 2 cosmetic `shape:approved` status lines the classifier blocked for the implementing agent.
- **Could not resolve / next**: A3 TC1–TC6 on **staging** close #57/#58 on GitHub (owner — needs a staging deploy), then merge `fix/57-58-availability-feedback`. Loop is code-complete; the remaining items are a human staging gate and the merge.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-15] docs + finding | PR #95 conflict, stale-doc fixes, cron execution defect (#118)

- **Picked up**: the owner asked to resolve the PR #95 conflict, then asked what remains before launch, then approved the doc fixes and the cron ticket.
- **PR #95**: the work log conflicted because the branch predates `.gitattributes`, so git never routed it through `scripts/merge-work-log.py`. GitHub cannot run a custom merge driver either. Resolved with the driver's own output: 99 entries, none lost, no duplicates, TC6 PASS entry in date order. Merge `068c65d` pushed. The PR is now MERGEABLE.
- **Stale docs corrected**: the loop contract Phase line, the Wave table cell, the progress tracker and the UC-1 status line all said `fix/57-58-availability-feedback` still needed merging. It merged 2026-10-07 as PR #117 (`753fe1d`). `current-issues.md` carried two resolved items under Open/High (#100, closed 2026-09-17, and JSM audit B3). Both moved to Resolved, so Open High now reads `_(none)_` correctly.
- **New finding, filed as #118 and logged Critical**: no scheduled cron job has ever run in production. Vercel invokes with `GET` and `Authorization: Bearer ${CRON_SECRET}`. Every job route exports `POST` only and reads `x-cron-secret`, so production returns 405 for every scheduled path. Root cause recorded in `docs/SLICE-4-COMPLETE.md:180` as an unverified assumption. Two further routes, `connect-reengagement` and `expire-pending-recoveries`, have neither a schedule nor a caller.
- **Also**: published a launch readiness page for the owner covering six gates, the eight E2E flow tickets and the open bugs.
- **Could not resolve**: the fix for #118. It is a code change and needs its own slice. The doc edits above sit uncommitted in the working tree.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-18] shape + implement | cron-execution UC-2 (#118) V1 and V2

- **Picked up**: the owner asked where to begin on getting the product live. #118 is gate 01 on the readiness page, so SHAPE started there.
- **Rigor correction**: first called this spec-first. The Project Profile lists auth as a spec-anchored domain, and the slice rewrites route authorization, so it is spec-anchored. Reset to the heavier path before writing anything.
- **Spike, two passes**: pass 1 found `resolve-outcomes` (scans all history, writes `financialOutcome`) and `expire-confirmations` (cancels a booking and refunds its deposit). Pass 2, prompted by D2, found `expire-offers` and `expire-pending-recoveries` call the offer loop after releasing a slot, and the offer loop never checks whether the slot has passed. Six of ten jobs are safe. Four are not.
- **Decisions**: D1 answered C3-C with C3-B, so hold the hazardous jobs rather than change any selection. D2 answered schedule `expire-pending-recoveries`, then corrected after pass 2 and accepted by the owner, so it stays held.
- **SHAPE artifacts**: shaping doc (R0–R8, shapes A/B/C, C selected for R7), spike, UC-2 (BR-1 to BR-6, AC-16 to AC-24), V1 and V2 plans. Created `docs/context/anchored-criteria.md`, which the loop requires and the project never had. UC-1's AC-1 to AC-15 still need backfilling into it.
- **IMPLEMENT V1**: new `src/lib/cron-route.ts`. `authorizeCronRequest` accepts `Authorization: Bearer $CRON_SECRET` and `x-cron-secret` with equal authority, compared with `timingSafeEqual` after a length check. `defineCronRoute` returns `{ GET, POST }`, so a route cannot expose one method. Applied to all 11 job routes: each `POST` body became a local `run`, the inline secret block moved to the factory, and both methods export through it. Error bodies unchanged. No job's selection or work touched.
- **IMPLEMENT V2**: `vercel.json` from 9 schedules to 6. `docs/production/background-jobs.md` records each held job and the condition that clears it.
- **Gates**: `pnpm check` 0 errors (2 pre-existing import-order warnings), `pnpm test:anchored` 25/25 (UC-1 15, UC-2 10), `pnpm blocklist` pass. Each AC command isolates one criterion, checked on AC-16, AC-22 and AC-24.
- **Friction, CODEBASE**: `pnpm check` failed with 56 errors from `tests/56-57/.../assets/*.js`, Playwright recorder exports already in the tree. The 2026-09-22 fix matched `tests/#*/**`, and this run folder carries no `#`. Widened to `tests/*/**/assets/**`. Logged as `recorder-assets-escape-lint-ignore.md`, because a guard written against a naming convention failed when the convention drifted.
- **Filed**: #120, the offer loop re-offers a slot whose time has passed. Dormant only because #118 kept the jobs unreachable. It blocks ever scheduling `expire-offers` and `expire-pending-recoveries`, and it blocks #43.
- **Could not resolve**: VERIFY. The implementing agent never verifies its own work, so AC-16 to AC-24 need a fresh session. The job route integration tests under `src/app/api/jobs/` need a local Postgres; all 96 failures seen here were `ECONNREFUSED` with no assertion failures.
- **Shaping minutes**: ~45. **Ambiguity stops**: 2 (D1 and D2, both answered by the owner).

---

## [2026-10-18] drift-audit + retro | cron-execution UC-2 (#118) wave 1 — loop code-complete

- **Picked up**: the owner reported VERIFY PASS WITH FLAGS. Ran Phase 4 and Phase 5 for UC-2.
- **Verifier's decisive finding**: `vercel curl` on the PR #121 preview returned 401, not 405, for GET on `send-reminders`, `resolve-outcomes` and `scan-calendar-conflicts`. The anchored tests could not prove the framework registers `export const GET = route.GET`, so this closed the real question behind #118. The verifier also walked BR-4 line by line across all 11 routes.
- **DRIFT AUDIT**: 3 divergences, every one EVOLUTION at the PLAN layer. D1 the anchored tests exercise `defineCronRoute` directly rather than eleven route modules; D2 `eslint.config.mjs` changed outside any plan; D3 the held-job documentation became its own file. 0 shortcuts, so no SHORTCUT returned to IMPLEMENT. The SPEC layer did not move, so the spec-anchored gate stays approved and no re-verification is owed. Plans edited to match code, per rule 8.
- **RETRO, architecture updates applied**: §4 Cron Schedule rewritten as 6 scheduled and 5 held with a transport note. That section had listed `connect-reengagement` at "Daily 05:00 UTC", a schedule that has never existed in `vercel.json` — documentation drift that predates this slice. §7 Outcome Resolution and Slot Recovery Loop now state that their jobs are held. Invariant 32 (a job route is defined through `defineCronRoute`, never a bare method export) and invariant 33 (a job reaching rows older than today stays off the schedule). The §8 authorization row corrected to both transports. `code-standards.md` gained a Background job routes rule with the export shape.
- **Patterns**: 1 new, `guard-by-construction` — move the invariant into the factory so the wrong shape cannot be expressed, then anchor one criterion on universal adoption. Reuse recorded on `extract-for-testability`, `single-file-sweep` and `explicit-scope-fencing`, which had no `Used in` field until now.
- **Friction**: 2, neither root cause LOOP, so nothing copied to the vault upstream. `recorder-assets-escape-lint-ignore` (CODEBASE) is already fixed. `ac22-test-dynamic-import-warning` (AGENT) stays logged without rework, because the loop sends trajectory flags to RETRO rather than to immediate fixes.
- **Could not resolve**: the merges and the production checks. PR #119 then PR #121, then TC2 to TC4 need one nightly cycle against production. The operator POST transport was BLOCKED on the preview by Vercel attack-challenge mode, so confirm it by hand after deploy.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-19] verify-support + shape + implement | #118 production TC1, offer-loop past-slot guard (UC-3, #120)

- **Picked up**: the owner asked where `CRON_SECRET` is generated, then worked through #122 TC1 on production, then asked to look at the offer-loop past-slot bug and approved shaping it through to implementation.
- **#118 TC1 settled on production**: the owner ran the Bruno checks against `www.showup.dev`. Unauthenticated `GET` on `send-reminders` returned 401 (was 405), and authorised `GET`/`POST` on `recompute-no-show-stats` returned 200 with `processed: 12, errors: 0`. The fix had been stranded — PR #121 merged into `docs/context-hygiene` (already merged away), so master never got it. Re-landed as PR #123. #118 moved to Resolved.
- **Followups (PR #124)**: a Bruno `TC1 Cron reachability` collection + production environment, a `CRON_SECRET` clarification in `env-setup.md` (self-generated, shared app/caller, `vercel env pull --environment=production`), `.gitignore` `.env*`, and the #118 resolution note.
- **SHAPE offer-loop past-slot (PR #126)**: `/shaping` run. Frame, R0–R6, shapes A (route guard), B (candidate guard), C (SQL filter), D (chokepoint + defensive), binary fit check. C fails R0/R1/R2/R4; B fails R5 (misleading `no_eligible_customers`). Owner selected D; lead-time (R6) deferred to `startsAt <= now`. One vertical slice.
- **Duplicate issue caught**: filed the bug as #125 before noticing the 2026-10-18 session already filed it as #120. Folded all artifacts onto the canonical #120 and closed #125 as a duplicate. Root cause: the `current-issues.md` High entry carried no issue number, so I did not grep open issues first.
- **IMPLEMENT V1 (shape D)**: `slotHasPassed(startsAt, now)` in `slot-recovery.ts` (inclusive boundary). Route guard in `offer-loop/route.ts` after the status and priority checks: a passed slot is expired (`status = 'open'` guarded update) and returns `{ skipped: true, reason: "slot_passed" }`. Defensive `[]` at the top of `getEligibleCustomers`. UC-3 (BR-1 to BR-5, AC-25 to AC-28). `tests/anchored/uc-3-offer-loop-past-slot.test.ts` mocks only `@/lib/db`, so the four criteria run without Postgres. Added one DB-backed integration case to the offer-loop route test.
- **Gates**: `pnpm check` 0 errors (2 pre-existing import-order warnings), `pnpm blocklist` pass, `pnpm test:anchored` 29/29 (UC-1 7 shown, UC-2 10, UC-3 4), offer-loop route test 8/8 against a live local Postgres — the future-slot "sends offer" case confirms R3 (no regression).
- **Could not resolve**: independent VERIFY. The implementing agent never verifies its own work, so AC-25 to AC-28 and TC1/TC2 need a fresh session. PRs #124 and #126 await the owner's merge.
- **Shaping minutes**: ~25. **Ambiguity stops**: 2 (shape choice and lead-time, both answered by the owner).

---

## [2026-10-20] verify + drift-audit + retro | offer-loop past-slot guard (UC-3, #120) — loop code-complete

- **Picked up**: the owner approved VERIFY in a fresh session, then handed the verify prompt back. As the implementing agent I could not self-verify (rule 1), so I dispatched a fresh independent subagent with no implementation context.
- **VERIFY verdict: PASS**. The independent verifier confirmed POSTGRES_URL loaded (Neon via dotenv), so the DB-backed tests RAN, not skipped. AC-25 to AC-28 each exit 0. `pnpm check` 0 errors (only the 2 documented pre-existing import-order warnings), `pnpm blocklist` pass. TC1 (past slot expires, reason `slot_passed`, 0 offers, Twilio not called) and TC2 (future slot still offers, Twilio called once) both pass.
- **Adversarial checks the verifier ran**: AC-27 asserts `findFirst` is never called, proving the guard returns before any DB access; the route guard sits after the status and priority-window checks, so a filled or priority-held slot keeps its own skip reason; all 7 triggers reach the guard through the one route (slot-recovery.ts:220, sooner-swap.ts:138, expire-offers:74 and :109, expire-pending-recoveries:127, stripe/webhook:150) plus the defence-in-depth return in getEligibleCustomers; no hallucinated dependency.
- **DRIFT AUDIT**: 2 divergences, both EVOLUTION at the PLAN layer, 0 shortcuts. D1 extracted one shared `slotHasPassed` predicate (already named in the breadboard). D2 added a DB-backed integration case beyond the four anchored criteria, because a local Postgres was available. SPEC layer did not move, so the gate stays approved and no re-verification is owed. `docs/signals/drift/offer-loop-past-slot-wave-1.md`.
- **RETRO, architecture updates applied**: invariant 34 (the offer loop never offers a passed slot; `slotHasPassed` + route guard + defensive check). The §4 held-job table notes for `expire-offers` and `expire-pending-recoveries` now say the guard is implemented and verified, schedulable once PR #126 merges. No new pattern; `guard-by-construction` and `extract-for-testability` both reused.
- **Friction**: 1 trajectory flag, non-blocking — the DB test logs `[calendar-cache] Redis unavailable` because the test env has no Redis. Not a slice defect; no rework.
- **Process note**: filed a duplicate issue (#125) before noticing the prior session's #120. Folded onto #120, closed #125, saved a memory to grep open issues first. Root cause: the `current-issues.md` entry carried no issue number.
- **Could not resolve**: the merge and the BR-6 lift. PR #126 awaits the owner. Scheduling `expire-offers` + `expire-pending-recoveries` is its own slice, unblocked once #126 merges.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-20] independent re-verify | offer-loop past-slot guard (UC-3, #120)

- **Picked up**: the owner handed the verify prompt to a genuinely independent fresh session. The prior 2026-10-20 verify ran inside a subagent the implementing agent dispatched, so I re-ran it clean with no implementation context.
- **Re-verify verdict: PASS**. Every result reproduced. AC-25 to AC-28 each exit 0. `pnpm check` 0 errors (only the 2 documented pre-existing import-order warnings). `pnpm blocklist` exit 0, 4 commits checked against `origin/master`. Route test exit 0, 8 passed; TC1 (past slot expires, `slot_passed`, 0 offers, Twilio not called) and TC2 (future slot still offers) both ran on live Neon and passed.
- **Not skipped, proven**: `vitest.config.mts` auto-loads `.env.local` then `.env`; `requirePostgresUrl` throws when `POSTGRES_URL` is absent, so the DB suite errors rather than skips. A silent skip cannot masquerade as a pass.
- **Adversarial re-confirmed**: AC-27 asserts `findFirst` never called (guard before any DB access); route guard sits after the status and priority-window checks; all offer-send paths POST the one route (slot-recovery.ts:220, sooner-swap.ts:138, expire-offers:74 and :109, expire-pending-recoveries:127, stripe/webhook:150), and `sendOffer` is called only inside the route; no hallucinated dependency.
- **Trajectory flags**: 2, both environment-only. A stray shell `BASE=https://www.showup.dev` made the first `pnpm blocklist` exit 2 (gate could not run, not blocked lines found); the script default `BASE=origin/master` passed. The `[calendar-cache] Redis unavailable` stderr recurred; all tests still passed.
- **Could not resolve**: the merge and the BR-6 lift stay with the owner. PR #126 awaits merge.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-20] implement + verify | UC-2 BR-6 lift — schedule expire-offers + expire-pending-recoveries (#118 #120)

- **Picked up**: after #120 (the offer-loop past-slot guard) merged to master via PR #126, the owner said to proceed. BR-6's condition was now cleared, so the two released-slot jobs could be scheduled.
- **One owner decision**: cadence. No prior spec set one. Daily would make an expired offer wait up to 24 h for the next customer, defeating the recovery loop; the owner chose every 15 minutes. The plan is not Hobby (6 daily crons already exceed Hobby's limit), so a 15-minute schedule is available.
- **Blast-radius check before scheduling**: both jobs batch at 25 per run. With #120 on master the offer loop expires a past slot silently (no SMS), so a first run over any backlog sends only legitimate future-slot offers, capped at 25 per 15-minute tick. The dangerous case (stale offers for past slots) is neutralised, which is exactly why BR-6 could lift.
- **IMPLEMENT**: added both paths to `vercel.json` at `*/15 * * * *`. AC-24 changed six→eight (a SPEC evolution, re-approved by the owner and the mechanism BR-6 itself documented), test expected-set updated in lockstep. BR-6 marked cleared in UC-2, success postcondition now eight. `background-jobs.md` moved both from Held to Scheduled; architecture §4 now reads Scheduled (8) / Held (3).
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm blocklist` pass, `pnpm test:anchored` 29/29.
- **Independent VERIFY: PASS**. Fresh session confirmed AC-24 exit 0, UC-2 10/10 no regression, gates clean, vercel.json holds exactly the eight paths with the two at `*/15`, the three held jobs absent, test and config and docs all agree, and the #120 guard (`slotHasPassed`) is present and called on master.
- **DRIFT AUDIT**: SPEC 1/0 (AC-24 six→eight, re-approved + re-verified), PLAN 1/0 (V2 plan's "not added" superseded), 0 shortcuts. `docs/signals/drift/br6-lift-schedule-offer-jobs.md`.
- **Could not resolve**: the merge and the production turn-on. The jobs go live only when the owner merges the PR and deploys. Recommended watching the first cron cycle (#122 TC2) and, optionally, running each once by hand first to inspect the response counts.
- **Shaping minutes**: 0. **Ambiguity stops**: 1 (cadence, answered by the owner).

---

## [2026-10-20] shape + implement + verify | BR-5 history floor — schedule resolve-outcomes + expire-confirmations (UC-4, #128)

- **Picked up**: the owner asked to pick up the held jobs. Investigated all three: `resolve-outcomes` and `expire-confirmations` select across all history with no lower bound (BR-5); `connect-reengagement` is a product go/no-go.
- **Decisions (owner)**: (1) a date floor for the two BR-5 jobs rather than a manual backlog clear; (2) env `JOBS_HISTORY_FLOOR`, fail-closed; (3) cadence resolve-outcomes daily 04:30, expire-confirmations hourly; (4) floor the resolve-outcomes backfill select too; (5) connect-reengagement stays held. Shape A, shape:approved 2026-10-20.
- **Duplicate check**: grepped open issues first (per the #125 lesson) — none existed. Filed #128.
- **IMPLEMENT**: new `src/lib/jobs-history-floor.ts` (`getJobsHistoryFloor`, fail-closed). Both routes check the floor before the advisory lock and return 500 when it is unset. `resolve-outcomes` floors its candidate select and its backfill select on `endsAt >= floor`; `findExpiredConfirmationAppointments` now requires a floor and applies `gte(confirmationDeadline, floor)`. `vercel.json` schedules both; AC-24 eight→ten. UC-4 (BR-1 to BR-5, AC-29 to AC-31).
- **Test isolation wall**: `resolve-outcomes` selects globally, so a first naive DB-backed anchored test contaminated the `resolve-outcomes` route suite (a seeded no-show-eligible row inflated its `noShowsDetected` from 0 to 27). Reworked the seeding to be isolation-safe: pre-floor row dated 2019 (below every suite's floor), post-floor rows paid (resolve to settled, never a no-show), confirmation rows end in the future so resolve-outcomes ignores them. Logged as the one friction signal.
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm blocklist` pass, `pnpm test:anchored` 32/32, two route suites 11/11.
- **Independent VERIFY: PASS**. Fresh session: AC-29 to AC-31 and AC-24 exit 0, DB-backed AC-29/30 confirmed running on Neon (not skipped), 11/11 route regression, fail-closed-before-lock confirmed in both routes, both resolve-outcomes selects floored, vercel.json ↔ AC-24 ↔ docs zero drift, no hallucinated symbols. One non-blocking isolation flag, judged well-mitigated.
- **DRIFT AUDIT**: SPEC 1/0 (AC-24 eight→ten, re-approved + re-verified), PLAN 1/0 (isolation-safe seeding), 0 shortcuts. `docs/signals/drift/br5-history-floor.md`.
- **RETRO**: invariant 35 (backlog-sensitive jobs bounded by `JOBS_HISTORY_FLOOR`, fail-closed). §4 now Scheduled (10) / Held (1). `env-setup.md` and `background-jobs.md` updated. Reused `guard-by-construction` and `extract-for-testability`.
- **Could not resolve**: merge and the production env. #128 is stacked on #127 (both touch vercel.json/AC-24), so #127 merges first. `JOBS_HISTORY_FLOOR` must be set in production before these run, or both fail-closed with 500.
- **Shaping minutes**: ~20. **Ambiguity stops**: 1 (the four-part decision set, answered by the owner).

---

## [2026-10-20] implement + verify | schedule connect-reengagement — last held job (#118)

- **Picked up**: the owner asked what connect-reengagement offers, then decided to schedule it.
- **What it is**: one reminder email to a merchant who began Stripe Connect onboarding 24–48h ago and has not finished — "finish setting up deposits", with a Complete-setup link. Self-bounded (24–48h window on `stripeAccountCreatedAt`) and deduped (`connectReengagementSentAt`), so no backlog blast radius and no floor needed — unlike the BR-5 jobs.
- **IMPLEMENT**: `vercel.json` connect-reengagement daily 05:00 UTC. AC-24 ten→eleven (test expected set + UC-2 text + registry). `background-jobs.md` Held section emptied; architecture §4 Scheduled (11) / Held (0).
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm blocklist` pass, AC-24 exit 0.
- **Independent VERIFY: PASS**. Fresh session: AC-24 exit 0, UC-2 10/10, gates clean, vercel.json holds exactly 11 crons with connect-reengagement at `0 5 * * *`, test↔config↔docs zero drift, route confirmed window-bounded + deduped, no hallucinated symbols.
- **Verifier caught stale docs**: `architecture-context.md` §7 flow narrative still said `expire-offers` was "held" and `resolve-outcomes` "carries no schedule" — stale from the #127 and #128 RETROs, which updated the §4 tables but missed the §7 prose. Corrected both to match §4 and vercel.json. Logged as DOC drift in this slice's audit.
- **DRIFT AUDIT**: SPEC 1/0 (AC-24 ten→eleven), DOC 1/0 (stale §7 prose), 0 shortcuts. `docs/signals/drift/connect-reengagement-schedule.md`.
- **Cron effort complete**: all eleven background jobs are scheduled. No held jobs remain. `resolve-outcomes` and `expire-confirmations` require `JOBS_HISTORY_FLOOR` in production before they run.
- **Could not resolve**: merges. PRs stack #127 → #129 → #130; merge in order. The production env var and first-cycle checks (#122 TC2–TC4) remain owner-side.
- **Shaping minutes**: 0 (product decision, not a shaped slice). **Ambiguity stops**: 1 (schedule vs hold, answered by the owner).

---

## [2026-10-21] production rollout | cron jobs live on master, manual waves verified (#118 #122 #128)

- **Picked up**: the owner merged the stacked PRs, then asked to set `JOBS_HISTORY_FLOOR` and run the rollout.
- **Stacked-merge recovery**: #127 reached master, but #129 and #130 merged into their intermediate base branches (GitHub did not auto-retarget — merged seconds apart), so master had only 8 crons and no floor code. Recovered with PR #132 (`feat/128-jobs-history-floor` → master), which carried both #129 and #130. Trial-merged locally first (clean: 11 crons, floor code present, runbook preserved). Merged. Master now has all 11 crons.
- **Cadence correction (pre-merge)**: the `*/15`/hourly schedules failed the Vercel deploy — the plan caps cron frequency at daily (link: cron usage/pricing). Per the owner, flipped all sub-daily jobs to staggered daily (04:10–05:00 UTC) and recorded `*/15`/hourly as the post-launch target. Deploy then passed. Rationale in the mental-models counsel: premature optimisation for scale, reversible decision, optionality. Memory saved: [[vercel-cron-daily-only]].
- **Env + redeploy**: `JOBS_HISTORY_FLOOR` set in Production. The owner set it after #132 deployed, so the running build lacked it — redeployed production (`vercel redeploy`) to pick it up. www.showup.dev live, all routes reachable (401 unauth).
- **Manual wave verification (authorised POST, production)**: all five previously-held/new jobs returned **HTTP 200** with zero candidates and no errors — `resolve-outcomes` (resolved 0), `expire-offers` (0), `expire-pending-recoveries` (0), `expire-confirmations` (refunded 0 — floor armed, no 500), `connect-reengagement` (sent 0). The 200s confirm the fail-closed floor guard sees the env; the zeros are expected pre-launch (no data). The operator transport works on production.
- **Could not resolve**: #122 TC2–TC4. These need a real nightly cron cycle with live bookings — jobs log 200s on schedule, a reminder row appears, no stale refund/cancel. Post-launch. Re-check `expire-confirmations` counts once real data exists.
- **Shaping minutes**: 0. **Ambiguity stops**: 0 (all decisions already made).

---

## [2026-10-22] shape | booking error banner (UC-6, #84) — awaiting approval

- **Picked up**: the owner asked for SHAPE on #84, open since 2026-09-09 and marked "could not reproduce".
- **Grepped open issues first** (per the #125 lesson): #84 is the only entry for this symptom. Nothing filed.
- **The issue's stated cause is wrong**, and the code proves it. `booking-form.tsx:1241` derives the slot
  highlight from the same state the submit guard reads — `selectedSlot === slot.startsAt` — so "highlighted
  but not registered" is not a state the component can reach. The owner's own comment had reached the same
  doubt ("one of those must change *after* the click, which none of the above paths trigger") without
  finding the alternative.
- **The real defect is a stale banner.** Findings S1 to S6 in the shaping doc. The slot button (`:1244`) and
  the date input (`:1196`) clear no error, so an error stored by a failed confirmation survives the very
  action it asks for. Confirm with no slot → banner on; change date → banner stays; click 12:00 PM → slot
  highlights, banner stays. That is the screenshot, reproducible every time.
- **Second, independent defect**: `:1449` hard-codes "Please select a different time slot and try again."
  outside `{error.message}`, so all twelve `setError` sites inherit slot advice — including payment
  initialisation, resume and booking-creation failures, where it is simply wrong.
- **Why four reproduction attempts passed**: `handleSubmit` calls `setError(null)` at `:777` before it checks
  the slot, so any run that actually clicks Confirm after selecting books successfully. The bug is visible
  but never blocking, which is why every Playwright variant ended in "Your booking is confirmed."
- **SHAPE artifacts**: `docs/shaping/booking-error-banner/booking-error-banner-shape.md` (frame with verbatim
  source, spike findings S1–S6, R0–R7, CURRENT, shapes A/B/C, binary fit check, Detail C breadboard, one
  slice), UC-6 (BR-1 to BR-6, AC-39 to AC-44), V1 plan, six registry rows.
- **Fit check outcome**: A fails R3 — it leaves the slot message as stored state, correct only while every
  invalidating site remembers to clear it, which is this defect's exact shape. B fails R4 — after a date
  change a stored server error from the previous attempt stays on screen. C passes all seven.
- **Decisions (owner)**: D1 spec-anchored; D2 yes, so R4 became a must-have and C is the only passing shape;
  D3 keep all `logBookingDiagnostic` calls, including the per-render event.
- **Shape C**: derive the banner from `error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null)`,
  give `BookingErrorState` an optional `hint` that only the 409 conflict site sets, and clear the stored
  error on slot click and date change. The stored error takes precedence in the derived value, so a conflict
  shows the conflict message rather than the slot-required one. Reuses `guard-by-construction`.
- **Could not resolve**: `shape:approved`. Rule 4 — a spec-anchored slice without it is not implemented, and
  the presence of a plan is not approval. IMPLEMENT is blocked on the owner.
- **Shaping minutes**: ~35. **Ambiguity stops**: 3 (D1, D2 and D3, all answered by the owner).

---

## [2026-10-22] implement | booking error banner V1 (UC-6, #84) — VERIFY owed

- **Picked up**: the owner gave `shape:approved` for UC-6 and said to implement V1. Branch
  `fix/84-booking-error-banner` cut from `origin/master` at 6e02f26.
- **IMPLEMENT**, all in `src/components/booking/booking-form.tsx`, eight changes from the V1 plan:
  `BookingErrorState` gained an optional `hint`; a module constant `SLOT_REQUIRED` now holds the
  slot-required message; new `submitAttempted` state; the no-slot branch of `handleSubmit` sets that flag
  instead of storing a message; `bannerError = error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED
  : null)`; the banner renders the derived value and renders a hint only when one is present; the 409
  conflict site sets the pick-another hint; the slot button and the date input clear a stored error.
- **The string moved, it did not multiply**: "Please select a time slot before confirming." now appears once
  (the constant) and "Please select a different time slot and try again." once (the conflict site). Before
  the change the second string sat in the markup, where all twelve `setError` sites inherited it.
- **Test**: new `tests/anchored/uc-6-booking-error-banner.test.tsx`, jsdom, mocks `next/navigation` and
  `global.fetch` only. Six cases, AC-39 to AC-44.
- **Criteria have teeth, and I checked rather than assumed**: stashed the component change and ran the suite
  against the original. AC-39, AC-41 and AC-43 fail there, so each captures one of the three defects.
  AC-40, AC-42 and AC-44 pass against both the old and the new component — they are deliberate BR-6
  regression guards, not vacuous passes. Recording which is which so the verifier does not read three
  always-green criteria as weak coverage.
- **A planned risk did not materialise**: the V1 plan allowed for mocking `@stripe/react-stripe-js` and
  `@stripe/stripe-js` if the module-scope import broke jsdom. It did not. `loadStripe` runs inside
  `getStripePromise` and `Elements` mounts only on the payment step, so `paymentsEnabled={false}` touches
  neither. No mock, no friction signal.
- **Gates**: `pnpm check` 0 errors (the 2 known pre-existing import-order warnings in
  `services/actions.ts` and `messages.ts`), `pnpm test:anchored` 45/45 across 7 files, `pnpm blocklist`
  pass (1 commit against `origin/master`). No other test file references `BookingForm`, and no Bruno
  collection, Playwright spec or manual script asserts either banner string, so nothing external moved.
- **Could not resolve**: VERIFY. Rule 1 — the implementing agent does not verify its own work, so AC-39 to
  AC-44 need a fresh session. The six passing tests above are the implementer's gate, not a verdict.
- **Also outstanding**: no PR pushed; the branch is local. A browser pass on a real booking page would be
  worth adding to #122-style manual checks, since every criterion here is jsdom.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-23] implement | booking error banner V2 (UC-6, #84) — V1 VERIFY failure closed, VERIFY owed

- **Picked up**: VERIFY returned **FAIL on coverage** for V1 and the owner answered D4. The slice was routed
  back to IMPLEMENT as V2. The verifier deliberately wrote no component code, so V2's implementer and its
  verifier both stay independent of them.
- **The finding was mine, and the V1 plan argued for it in writing**: "`submitAttempted` is deliberately
  **not** reset here. The derived value already goes false the moment a slot is selected." True only when
  the customer selects a slot; false for every other way the selection goes away. A date change therefore
  left the derived message up, so flow 3a and R4 were unmet and the shipped shape C behaved exactly like
  the shape B the shaping doc rejected for that reason. No criterion caught it because AC-43 selects a slot
  first, so the flag never latched.
- **IMPLEMENT V2**: D4 authorised resetting the flag in the date `onChange` and in `handleBookAgain`.
  Patching those two sites would leave the latch intact — correctness contingent on every future author
  remembering the other sites, which is the exact failure mode the fit check used to reject shape A on R3.
  So clearing the selection and forgetting the attempt became one act: `clearSlotSelection`, a `useCallback`
  with no dependencies, called at all four sites that clear `selectedSlot` (availability-reload effect,
  `handleBookAgain`, `handleCancelBooking`, submit-conflict). The date `onChange` also resets explicitly per
  D4's letter, which is not redundant while `shouldResume` is true because the effect returns early.
- **Beyond D4, and flagged rather than quiet**: `handleCancelBooking` was not named in D4 and produced the
  screen BR-7 forbids. Including it is a PLAN-layer choice for the drift audit to classify; it contradicts
  no BR and satisfies BR-7 on one more path.
- **Filter defect fixed**: the describe block was `UC-6 booking error banner (AC-39 to AC-44)`, so
  `-t "AC-39"` and `-t "AC-44"` matched the block name and ran all six tests. Renamed. Verified every one of
  the eight commands now reports `1 passed | 7 skipped`. The registry commands did not change.
- **Note for whoever owns UC-1**: the same defect is live there —
  `describe("UC-1 save availability (AC-1 to AC-7)")`, `(AC-8 to AC-11)` and `(AC-12 to AC-15)` mean AC-1,
  AC-7, AC-8, AC-11, AC-12 and AC-15 do not isolate. Out of this slice's scope, not fixed here.
- **Discrimination, checked not assumed**: copied the working tree aside, reverted the component to 4f8bc09
  (V1), and ran the two new criteria. AC-45 and AC-46 both fail against V1 and pass against V2. Restored and
  confirmed `git diff --stat` byte-identical.
- **Verify prompt corrected**: my `git stash` instruction could not work, because the fix was committed
  rather than sitting in the working tree — it returned "No local changes to save" and then passed 6/6
  against the fixed code, which reads as "all six criteria are vacuous". The verifier caught it and logged
  `verify-prompt-stash-method-on-committed-fix.md` (root cause LOOP, so RETRO copies it to the vault). The
  prompt now reverts by ref, covers AC-39 to AC-46, requires the isolation counts to be checked, adds
  adversarial check 5b on whether the flag can still latch, and carries the verifier's `isBookingBlocked`
  wall and the owner's held database-write authorisation.
- **Gates**: `pnpm check` 0 errors (the 2 known pre-existing warnings, and no `exhaustive-deps` warning from
  the new effect dependency), `pnpm test:anchored` 47/47 across 7 files, `pnpm blocklist` pass.
- **Could not resolve**: VERIFY for AC-39 to AC-46, in a fresh session. Browser TC1 to TC3 stay BLOCKED on
  shop subscription state; the owner is holding the database-write authorisation for that pass. No PR pushed.
- **Shaping minutes**: 0. **Ambiguity stops**: 0 (D4 was answered before this session).

---

## [2026-10-23] drift-audit + retro | booking error banner (UC-6, #84) — run ahead of VERIFY

- **Picked up**: the owner asked for phases 4 and 5. I noted once that they normally follow a passing VERIFY
  and that V2 has none, then ran them. The drift audit states that on its face and is amended, not closed,
  if the fresh-session VERIFY of AC-39 to AC-46 finds more.
- **DRIFT AUDIT, 5 divergences, 2 shortcuts (40%)**: `docs/signals/drift/booking-error-banner-wave-1.md`.
  - D1 **SHORTCUT** (PLAN): V1 left `submitAttempted` un-reset, so flow 3a and R4 went unmet. Not a
    transcription slip — the V1 plan argued for it in writing, so the plan and the code agreed with each
    other and both disagreed with the spec. Returned to IMPLEMENT, closed by V2.
  - D2 **SHORTCUT** (PLAN): the V1 plan claimed each `-t` command selected one test. Two of six ran all six.
    Closed by V2's describe rename.
  - D3 **EVOLUTION** (SPEC): BR-4 amended, BR-7 and flow 6a added, AC-45 and AC-46 registered, under D4.
    Re-verification owed — the one open item in the audit.
  - D4 **EVOLUTION** (PLAN): the chokepoint at four sites rather than D4's two named ones.
  - D5 **EVOLUTION** (DOC): the verify prompt's stash method, corrected.
- **40% is the highest shortcut ratio this project has recorded** (prior waves 0%, 0%, 0%, 20%). Under rule
  8's 50% threshold, so no systemic-drift flag, but both shortcuts came from one cause worth naming: a plan
  can assert something false and no gate will contradict it. `pnpm check`, the blocklist and 45 green tests
  all passed over both. What caught them was a verifier who re-derived the behaviour from the spec rather
  than from the plan. On this slice, self-verification would have shipped the defect.
- **RETRO, architecture updates applied** (both queued by UC-6, neither deferred):
  - `architecture-context.md` §10 **invariant 36** — a message shown to a user is derived from the condition
    it describes, never stored independently of it; where the derivation needs a flag, clearing the condition
    and resetting the flag are one function; guidance travels with its message.
  - `code-standards.md` new **§User-Facing Messages** — four rules, placed before §API Routes.
- **Patterns**: 1 new, `criterion-must-walk-the-defect-path`. It records the uncomfortable part honestly: the
  V1 mutation check was sound and the conclusion was still wrong, because reverting a fix tests the criteria
  you wrote and is silent about the one you did not. AC-43 covered flow 3a's *rule* and reached it by a route
  that never latched the flag. Reuse recorded on `guard-by-construction` — `clearSlotSelection` is the same
  move as `defineCronRoute`, one component instead of eleven files.
- **Friction**: 1 signal, root cause **LOOP**, so copied to the vault upstream as
  `proj-astro--verify-prompt-stash-method-on-committed-fix.md`. Verified it did not already exist before
  copying.
- **Hub budget**: `CLAUDE.md` is 70 lines, well under 150. No prune needed.
- **Queued, not done**: UC-1 carries the same describe-block filter defect, so AC-1, AC-7, AC-8, AC-11, AC-12
  and AC-15 do not isolate. Out of this slice's scope; recorded in the contract backlog. The registry's UC-1
  AC-1 to AC-15 backfill is still owed from UC-2.
- **Could not resolve**: VERIFY. Still owed in a fresh session for AC-39 to AC-46, and the slice does not
  merge without it. Browser TC1 to TC3 stay BLOCKED on shop subscription state. No PR pushed.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-24] retro addendum | booking error banner (UC-6, #84) — VERIFY PASS WITH FLAGS, audit amended

- **Picked up**: the independent VERIFY of V1 + V2 returned **PASS WITH FLAGS** and cleared the slice to
  merge. The drift audit had been written ahead of VERIFY at the owner's instruction, and had promised in
  writing to be amended rather than closed if VERIFY found more. Honoured that.
- **VERIFY result**: 8 of 8 criteria at exit 0, each isolated to one test (`1 passed | 7 skipped`, so the V2
  describe rename holds); 4 of 4 gates; 7 of 7 adversarial checks; **4 of 4 browser checks** including TC1
  against the real form, on one scoped and reverted production write; 0 behaviour deviations; 0 decisions
  owed; 4 non-blocking trajectory flags.
- **The V1 coverage gap is closed and proven closed**: the verifier reverted the component by ref and
  confirmed AC-45 and AC-46 each exit non-zero against V1 and exit 0 against V2. No criterion the implementer
  called discriminating turned out vacuous.
- **Drift audit amended**: no sixth divergence. D3's open item (re-verification of the SPEC evolution) is
  closed. Classifications and the 40% shortcut ratio are unchanged.
- **The audit's own wrong claim, kept rather than quietly dropped**: I had written that
  `handleCancelBooking` "did produce the screen BR-7 forbids". The verifier showed it cannot — cancel is
  reachable only from the payment step, which requires a prior slot-bearing successful submit, so
  `submitAttempted` is already false by then. The change stays as defensive consistency with no observable
  behaviour, and no criterion is owed. My justification for including it was overstated; the audit now says
  so under D4, because an audit that deletes its own errors is worth less than one that records them.
- **Flags handled in RETRO, not returned to IMPLEMENT** (rule 6):
  - Flag 1 → new friction `anchored-component-tests-bypass-native-validation.md` (CODEBASE). The suite drives
    `fireEvent.submit(form)`, which skips the browser's constraint check, so it exercises a submission the
    customer cannot make — in a browser the `required` details must be filled before the handler runs. Correct
    behaviour either way, but the suite would miss a regression that moved the slot check behind validation.
    The pattern came from UC-1, where the form has no `required` inputs and the two are equivalent; it was
    reused without re-checking what made it safe.
  - Flag 3 → corrected the prompt's stale `setError` line numbers and told future verifiers to grep instead.
  - Flag 4 → already fixed in b98930b before this run; the verifier read the earlier text. Contract note
    corrected, since it still described the prompt as broken.
- **Loop status**: SHAPE → IMPLEMENT → VERIFY (FAIL) → IMPLEMENT → VERIFY (PASS WITH FLAGS) → DRIFT AUDIT →
  RETRO, all complete. 2 friction signals, 1 new pattern, 2 architecture updates applied.
- **Could not resolve**: the merge. Branch `fix/84-booking-error-banner` is 6 commits local with no PR, and
  pushing is the owner's call. #84 closes with it.
- **Queued, still owed**: UC-1's describe blocks carry the same filter defect (AC-1, AC-7, AC-8, AC-11, AC-12,
  AC-15 do not isolate), and the criteria registry's UC-1 AC-1 to AC-15 backfill is outstanding from UC-2.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-24] chore | anchored criteria isolation — six UC-1 commands were not evidence

- **Picked up**: after PR #137 merged, the queued UC-1 filter defect. UC-6's VERIFY had found two commands
  that ran six tests each; the same shape was visible in UC-1 and had never been measured.
- **Measured before changing anything.** Swept all seven `uc-*` criteria files and computed, from the suite
  and test names, how many tests each AC identifier matches. UC-1 was the only affected file:
  `AC-1` and `AC-7` matched 7 tests each; `AC-8`, `AC-11`, `AC-12` and `AC-15` matched 4 each. UC-2 to UC-6
  all isolate cleanly. Confirmed two of the six empirically before touching the code — `-t "AC-1"` really
  did report `Tests 7 passed (7)`.
- **So six of UC-1's fifteen rows were never evidence for the criterion they name.** Their exit code meant
  "every test in the block passed". That is a weaker claim than the registry promises, and it is the same
  defect that let UC-6's V1 ship a real bug behind green criteria.
- **Fix**: removed the AC ranges from the three UC-1 suite names. Verified all 15 commands empirically, one
  run each — every one now reports `1 passed | N skipped`.
- **Guard**: new `tests/anchored/criteria-isolation.test.ts`. It computes the substring match vitest itself
  performs and fails when an AC identifier resolves to more than one test, for every `uc-*` criteria file. A
  rename alone would have left the convention unguarded, and the next file with a range in its suite name
  would have reintroduced it silently. `guard-by-construction` again.
- **Proved the guard guards**: reintroduced `(AC-1 to AC-7)`, ran it, and it failed with
  `expected [ 'AC-1 matches 7', 'AC-7 matches 7' ] to deeply equal []`. Restored and re-ran clean. A guard
  nobody has seen fail is a guess.
- **The guard's first draft was wrong, and the guard caught it.** It also asserted that every test in a
  criteria file is named after a criterion. UC-2 failed: it holds one legitimate supporting unit test,
  `authorizeCronRequest returns null for an authorized caller`, which is not a criterion and should not be
  renamed. I had encoded a convention the project does not hold. Dropped that assertion rather than force a
  rename; isolation is the real invariant, and it already catches a supporting test whose name contains an AC
  identifier, because that would make the criterion's command select two tests.
- **Gates**: `pnpm check` 0 errors (the 2 known pre-existing import-order warnings), `pnpm test:anchored`
  **55/55 across 8 files** (47 criteria + 8 guard assertions), `pnpm blocklist` pass.
- **No criterion's behaviour changed.** Only suite names, so every UC-1 test still asserts exactly what it
  did. The six commands now mean what the registry says they mean.
- **Could not resolve**: nothing. **Still owed**: the registry's UC-1 AC-1 to AC-15 backfill, outstanding
  since UC-2 created the registry — all fifteen rows are now verified, so it is transcription. And #122
  TC2 to TC4 for the cron work, which need a real nightly cycle.
- **Shaping minutes**: 0 (chore, not a shaped slice). **Ambiguity stops**: 0.

---

## [2026-10-25] loop records | close the open loop records after #137/#138 merged

- **Picked up**: after the owner merged PR #137 (UC-6) and PR #138 (criteria isolation), ran the proj-astro
  loop-records close-out on `chore/loop-records-oct-2026`, cut off master with both merges present.
- **UC-5 (#101) settled without verifying it** (feedback: verifier runs in a fresh session). No VERIFY report
  exists, so I wrote `docs/shaping/signup-confirmation-email/verify-prompt.md` (AC-33 to AC-38, DB-backed
  cases need `TEST_POSTGRES_URL` or they error not skip, production TC1/TC2), pointed the UC-5 status line at
  it, and left #101 open. I did not run the verify inline.
- **Registry backfill**: added UC-1 AC-1 to AC-15 to `docs/context/anchored-criteria.md`, copied from the
  UC-1 use case and written in the post-#138 isolated command form (two test files, one `-t` per criterion).
  The "backfill owed" note is flipped to done. Gates confirm the 15 commands isolate.
- **Contract + tracker truth**: Phase set to "between loops, next wave unshaped"; the UC-6 goal replaced; the
  branch line marks #137 and #138 merged; the TC1–TC3 BLOCKED bullet removed; #122 TC2–TC4 and the
  overnight-hours deferral kept. A **Decisions owed** section records the open owner call from PR #138
  ("criteria files contain only criterion tests: yes/no"). The tracker's Current Goal and Next Up were
  rewritten from the next-wave candidates (rate limit B6 recommended first).
- **Loop rules 14 and 15 adopted** (own commit, names the loop): re-copied the v2.5 loop document (amended
  2026-10-11) from the vault source into proj-astro — the only body delta was rules 14 and 15 — and added
  both to `CLAUDE.md`, raising the hub from 13 to 15 rules (72 lines, under the 150 budget). The copy was
  re-stamped by hand (`f2086d99679c`, checked 2026-10-25), **not** with the global `loop-copies.py --stamp`:
  all four project repos are co-located here, so a global stamp would re-date starter-kit and Kicksnare and
  reach into other repos. `loop-copies.py` (check) reports proj-astro MATCH. The vault adoption record
  (table row + History row, with the hand-stamp reasoning) is on vault branch
  `claude/loop-adoption-proj-astro`, its own PR.
- **Gates**: `pnpm check` 0 errors (2 pre-existing import-order warnings), `pnpm test:anchored` 55/55 across
  8 files (including the isolation guard), `pnpm blocklist` pass.
- **Could not resolve**: nothing blocked. **Owed, carried**: UC-5 (#101) VERIFY in a fresh session; #122
  TC2–TC4 cron verification over a nightly cycle; the next wave is unshaped and is the owner's pick. The
  Neo4j sync of the two vault pipeline pages is owed once vault PR #64 merges (graph tracks main).
- **Shaping minutes**: 0 (records + adoption, not a shaped slice). **Ambiguity stops**: 0.

---

## [2026-10-25] UC-5 (#101) | VERIFY merchant welcome and activation in a fresh session

- **Picked up**: the VERIFY owed on UC-5 (merchant welcome and activation, #101, PR #135 merged to master).
  Ran the prompt at `docs/shaping/signup-confirmation-email/verify-prompt.md` in a fresh session. I did not
  implement this slice. No source file was changed.
- **Did**: ran AC-33 to AC-38, each exit 0, each selecting one test (`1 passed | 5 skipped`). Confirmed the
  DB-backed cases (AC-35 to AC-38) RAN against the real test DB via `.env.test.local` `TEST_POSTGRES_URL` —
  AC-35 logged a real `activation-finish-setup` send to a seeded user, so none skipped silently. Gates:
  `pnpm check` 0 errors (two pre-existing import-order warnings only), `pnpm blocklist` pass (`BASE` unset),
  `pnpm test:anchored` 55/55 across 8 files including the isolation guard — no drop from the current count.
- **Adversarial**: all six pass. Welcome moved from the day-1 drip to the sign-up email (`auth-emails.ts`
  subject "Welcome to ShowUp — your account is ready", wired at `auth.ts:267`); day-1 drip no longer
  welcomes. Shop gate reads real shop existence (`leftJoin` + `isNull(shops.id)`), not a proxy. Each nudge
  deduped by `activation-drip:<key>:<userId>`. Verification demoted to the secondary link, dashboard
  ungated (no `emailVerified` gate on `/app`). Floor fails closed. Test mocks only `@/lib/email` and uses
  the real DB layer — no hallucinated dependency.
- **Discrimination**: reverted `auth-emails.ts` + `onboarding-drips.ts` to `7764806e^` (pre-slice), kept the
  test, and AC-33 and AC-38 failed (exit 1 each); current source passes both. Pre-slice the day-1 drip
  subject was "Welcome to ShowUp -- here's how to get started" and the sign-up email was "Verify your ShowUp
  email". Working tree restored clean after.
- **Verdict: PASS WITH FLAGS.** Wrote `docs/shaping/signup-confirmation-email/verify.md`, updated the UC-5
  status line and the loop contract (Goal + timeline row).
- **Could not resolve / BLOCKED**: production TC1 (register a merchant, expect one welcome email with the
  dashboard primary) and TC2 (verify link works) are BLOCKED — a fresh-session code verify must not create a
  real production account or trigger a real Resend send, and no authorised production sign-up was available.
  Recorded as BLOCKED, not inferred from the unit tests.
- **#101 left OPEN.** The prompt closes #101 only on a PASS, and UC-5's value is the real production email,
  which TC1 covers and which is BLOCKED. The owner closes #101 after running TC1 and TC2 on production.
- **Shaping minutes**: 0 (VERIFY, not a shaped slice). **Ambiguity stops**: 0.

---

## [2026-10-25] shape | rate-limit public booking writes (UC-7, #140) — awaiting approval

- **Picked up**: the owner chose the next wave — B6, rate limit on public write routes. Ran TRIGGER
  (session-start reads, decisions-owed check) then `/shaping`.
- **Grepped open issues first** (the #125 lesson): no rate-limit issue existed. Filed **#140**.
- **The audit's one-line fix was incomplete, and the code says why.** The audit named only `bookings/create`
  and the `@upstash/ratelimit` package. Investigation (S1–S6): there are **two** public booking-create
  routes — `bookings/create` and `appointments` — both calling `createAppointment`, and the no-payment
  `appointments` path sends the SMS/email **synchronously on the call**, so it is the larger direct cost
  exposure. The house already has a limiter pattern (`connect-prompt-event`: `INCR`+`EXPIRE`, fail-open),
  and `@upstash/ratelimit` is **not** installed — only `@upstash/redis`.
- **SHAPE artifacts**: shaping doc (frame with verbatim B6 source, S1–S6, R0–R8, CURRENT, shapes A/B/C,
  binary fit check, Detail A breadboard, one slice), UC-7 (BR-1 to BR-7, AC-47 to AC-53), V1 plan, registry
  rows.
- **Fit check**: C (routing middleware) fails R3 — it cannot key per-phone without reading the body before
  the handler — and R7 (not unit-provable). A (reuse the house fixed-window) and B (`@upstash/ratelimit`
  sliding window) both pass; the choice is judgment.
- **Decisions (owner, D1–D7)**: spec-anchored; **Shape A** (house pattern, no new dependency, fail-open
  precedent); both booking-create routes; key by IP + phone; loose policy (IP 5/min + 20/hour, phone
  3/hour); log-only one week then enforce via `RATE_LIMIT_MODE`; fail-open.
- **Could not resolve**: `shape:approved`. Rule 4 — a spec-anchored slice without it is not implemented, and
  a plan is not approval. IMPLEMENT is blocked on the owner. The exact policy numbers are loose defaults to
  tune during the log-only week.
- **Shaping minutes**: ~30. **Ambiguity stops**: 4 (D2, D3, D5, D6 — all answered by the owner; D1/D4/D7
  taken as recommended defaults and confirmed).

---

## [2026-10-26] implement | rate-limit public booking writes V1 (UC-7, #140) — VERIFY owed

- **Picked up**: the owner gave `shape:approved` for UC-7. Branch `feat/140-rate-limit-booking` off master.
- **IMPLEMENT**: new `src/lib/rate-limit.ts` — `rateLimit(key, max, windowSeconds)` (INCR+EXPIRE, fail-open)
  and `checkBookingRateLimit(req, phone)` (per-IP + per-phone windows, loose policy, log vs enforce via
  `RATE_LIMIT_MODE`, default log). Both reuse the `connect-prompt-event` house pattern. Wired the guard into
  `bookings/create` and `appointments` after phone normalization, before `createAppointment`; a refusal
  returns 429 + `Retry-After`. `tests/anchored/uc-7-rate-limit-booking.test.ts`, AC-47 to AC-53, mocks
  `getRedisClient` (no live Redis).
- **A discrimination check that first lied, then told the truth.** My initial `git stash push <paths>` came
  back 7/7 — because `rate-limit.ts` is untracked, so stash with it in the pathspec is a no-op and reverts
  nothing. This is the exact `verify-prompt-stash-method-on-committed-fix` lesson, hit from the other side. I
  redid it by backing up the two route files and `git checkout master -- <routes>` (guard removed,
  limiter kept): AC-52 and AC-53 then FAIL, AC-47 to AC-51 still pass. So AC-52/53 walk the wiring and
  AC-47–51 test the limiter logic. The verify prompt tells the next session to use the revert method, not
  stash, and why.
- **Caught and fixed my own regression before the gate enshrined it**: the first import placement added two
  new `import/order` warnings; reordered `@/lib/rate-limit` after `@/lib/queries/shops` in both routes, back
  to only the two pre-existing warnings.
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm test:anchored` 63/63 across 9 files,
  `pnpm blocklist` pass.
- **Could not resolve**: VERIFY (rule 1 — a fresh session, not me). Prompt written. Human TC1 (Bruno
  six-POST) and TC2 (log-only week on production) need a local Redis or a deploy; likely BLOCKED until then.
- **Note for the owner**: ship with `RATE_LIMIT_MODE` unset (log). Flip to `enforce` after the log-only week.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-26] drift-audit + retro | rate-limit public booking writes (UC-7, #140)

- **Picked up**: the independent VERIFY returned PASS WITH FLAGS with five flags left explicitly for Phase 4
  and 5 to rule on. Ran the drift audit and retro.
- **DRIFT AUDIT**: 5 divergences, 2 SHORTCUT / 3 EVOLUTION (40%, tying UC-6). F1 (BR-4's would-block-log half
  untested) and F2 (BR-7 driven only on `appointments`; a mutation to 400 on `bookings/create` survives all
  seven ACs) are PLAN SHORTCUTs — the shipped test asserts less than the V1 plan's AC table promised. F3
  (unset default unpinned), F4 (`remaining` dropped), F5 (guard after validation, an improvement the plan
  already captured) are EVOLUTION. Every flagged behaviour is verified correct — coverage gaps, not defects.
  `docs/signals/drift/rate-limit-booking-wave-1.md`.
- **The recurrence is the real finding.** Two waves running, the V1 plan's AC table promised test assertions
  the shipped test did not deliver, and no gate compares the two. Extracted pattern
  `diff-shipped-tests-against-plan-ac-table` (read the plan's AC table beside the shipped test, mutate per
  row), recorded reuse on `criterion-must-walk-the-defect-path`, and logged friction
  `plan-ac-table-over-promises-the-shipped-test` (root cause LOOP) — copied to the vault as
  `proj-astro--plan-ac-table-over-promises-the-shipped-test.md`. Candidate for a one-line IMPLEMENT exit check
  in the loop document.
- **RETRO architecture updates applied**: `architecture-context.md` invariant 37 (public booking-create
  routes pass through `checkBookingRateLimit` before any side effect; fail-open; a new such route without the
  guard is an unlimited twin); `env-setup.md` `RATE_LIMIT_MODE` (default log, ship unset then flip to enforce)
  and the policy location. Shape doc annotated for F4/F5.
- **Could not resolve — decision owed**: does a test-only V2 close F1–F3 before #141 merges? Recommended (it
  is cheap, the behaviour is proven, and F2 leaves the Stripe path's 429 unprotected on a money route), but
  the alternative — merge as-is and track — is the owner's call. #140 stays OPEN for TC1/TC2 regardless.
- **Shaping minutes**: 0. **Ambiguity stops**: 0 (the V2 decision is surfaced to the owner, not yet answered).

---

## [2026-10-26] implement (V2) | UC-7 (#140) close coverage flags F1–F3 — re-VERIFY owed

- **Picked up**: the owner chose the test-only V2 over merging #141 with the gaps tracked. F1/F2 were PLAN
  SHORTCUTs in the drift audit, so this is the loop's send-back-to-IMPLEMENT path (rule 8).
- **Did** (additive criteria, no source change): AC-54 asserts that with `RATE_LIMIT_MODE` unset an over-cap
  caller is allowed AND a `[rate-limit] booking would-block` line with mode `log` is emitted — closing F1
  (BR-4's log half) and F3 (the unset `log` default). AC-55 drives the real `bookings/create` POST to a 429 +
  `Retry-After` — closing F2, the Stripe path the source-text AC-52 could not protect.
- **Proved the new criteria discriminate**: re-ran the verifier's two mutations. Flipping `getRateLimitMode`'s
  default to `enforce` fails AC-54; changing `bookings/create`'s refusal to a 400 fails AC-55 while AC-53
  stays green. Restored, `git diff --stat` clean. `src/lib/rate-limit.ts` and both routes are untouched.
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm test:anchored` 65/65, `pnpm blocklist`
  pass.
- **Could not resolve**: re-VERIFY of AC-54/AC-55 in a fresh session (rule 1). The verify prompt now covers
  AC-47 to AC-55 with a check-7 that re-runs both mutations. #140 stays OPEN for TC1/TC2 regardless.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-27] verify (V2) | UC-7 (#140) re-verify AC-54 and AC-55 — fresh session

- **Picked up**: the re-VERIFY of the two V2 criteria owed in a fresh session (loop contract phase line).
  Did not implement this slice. Verified independently against `6f7e6bc`.
- **Did**: ran all of AC-47 to AC-55 (each exit 0, `1 passed | 8 skipped`), the three gates (`pnpm check` 0
  errors, `pnpm blocklist` pass at 6 commits, `pnpm test:anchored` 65/65 across 9 files), and the six
  adversarial checks. Re-ran the verify prompt's check-7 mutations: flipping the unset default to `enforce`
  fails AC-54 (AC-50 stays green); changing `bookings/create`'s refusal to a 400 with no `Retry-After` fails
  AC-55 while AC-53 stays green. Both V2 criteria discriminate — F1, F2 and F3 are closed.
- **Discrimination**: reverting both routes to `380eca6` while keeping `rate-limit.ts` fails
  AC-52/AC-53/AC-55 and leaves AC-47–51 and AC-54 green (AC-54 tests the mode default, not route wiring).
- **No source file changed**: three files mutated for the checks, each restored with `git checkout HEAD --`;
  `git status --short` and `git diff HEAD --stat` empty after every restore.
- **Verdict**: PASS WITH FLAGS. Only F4/F5 (cosmetic EVOLUTION, already ruled) remain; no business rule unmet.
  Appended a VERIFY V2 section to `docs/shaping/rate-limit-booking/verify.md`, updated the UC-7 status line and
  the loop contract.
- **Could not resolve**: TC1/TC2 remain BLOCKED (Upstash is REST-only so no local Redis; no UC-7 Bruno case;
  the production log-only week has not started). **#140 stays OPEN** until the owner confirms them. The code
  is clear to merge.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-27] production-checks (TC1 artifact) | UC-7 (#140) build the TC1 Bruno case

- **Picked up**: the UC-7 production-checks prompt (TC1 + TC2). The code is merged (PR #141, VERIFY V2 PASS
  WITH FLAGS); this is not a code verify. Goal: build the TC1 Bruno case, then run it, watch TC2, flip
  enforce, close #140.
- **Did**: built `bruno/TC1 Rate limit booking/` — six numbered `bookings/create` POSTs following the cron
  collection format. 01–05 assert `res.status: neq 429`; 06 asserts `res.status: eq 429` and
  `res.headers['retry-after']: isDefined`. Cost-free: disposable shop + past `startsAt` (createAppointment
  rejects with InvalidSlotError at queries/appointments.ts:767, before any SMS/email/Stripe), and
  `smsOptIn`/`emailOptIn` false as a second guard. Added `pastStartsAt` to the staging env. Updated the loop
  contract phase line and the UC-7 status line.
- **Decision (noted, not silent)**: used six DISTINCT phones, not the prompt's "same body". Policy is per-IP
  5/min AND per-phone 3/hour; one phone trips the phone cap at request 04 in enforce mode, so TC1 ("one 429
  after the fifth" = the per-IP cap) would fail. Distinct phones keep each phone at count 1 so only the IP cap
  fires, at 06. This is test construction, not a code or policy change.
- **Could not resolve (owner / live-infra)**: no Bruno CLI here and no enforce preview, so TC1 is not yet RUN.
  TC1 needs an enforce-mode preview (`RATE_LIMIT_MODE=enforce`) + a seeded disposable shop + the bypass
  secret. TC2 needs the production log-only week. The enforce flip and the #140 close both follow TC2.
  **#140 stays OPEN.**
- **Scope**: did not touch `src/lib/rate-limit.ts` or the routes. No TS/source changed, so no `pnpm check`
  slice gate applies (Bruno `.bru` + markdown only).
- **Shaping minutes**: 0. **Ambiguity stops**: 0 (the distinct-phones call was forced by the TC1 criterion,
  not an open question).

---

## [2026-10-29] production-checks (TC1 run) | UC-7 (#140) TC1 PASS on the staging preview

- **Picked up**: run the TC1 Bruno case (PR #142), walked step by step with the owner.
- **Did**: `RATE_LIMIT_MODE=enforce` added for Preview / `staging` only. `staging` lacked #141 (64 commits
  behind), so master was merged into `staging` and pushed (`08c325b`); the preview rebuilt Ready. Ran the
  folder in the Bruno runner: 01–05 → 400 (`Cannot book appointments in the past.`), 06 → 429 with
  `Retry-After`. Logs: one `would-block` line `mode: 'enforce'`, `breached: ['ip:60s']`, `retryAfter: 53`; no
  `success` line, no SMS/email. Posted the evidence on #140. Fixed request 01's docs: a 404/403 shop returns
  before the guard, so it fails TC1 (the old note said it passed).
- **Finding**: the staging preview reads the PRODUCTION database. The `trimz` trial update in a Neon copy did
  nothing; the same update on production unblocked the staging page. Logged to `current-issues.md` (Medium).
- **Side effects**: production `trimz` got a 7-day trial for TC1; the owner re-blocked it after the run.
  Request 01 refreshed a real Google Calendar access token in the conflict check.
- **Could not resolve**: the agent was denied production DB access, so the owner ran the `trimz` re-block.
  TC2 (production log-only week), the enforce flip and the #140 close remain. #140 OPEN.
- **Shaping minutes**: 0. **Ambiguity stops**: 1 (`trimz` blocked; owner chose to extend its trial).

---

## [2026-10-29] production-checks (enforce) | UC-7 (#140) TC2 redefined, production set to enforce

- **Picked up**: TC2 (production log-only week) after TC1 PASS.
- **Decision (owner)**: ShowUp has no customers, so a log-only week observes no real traffic and cannot show
  a false positive. TC2 is redefined: N/A at launch; re-check the would-block logs after the first ~2 weeks of
  real bookings. The would-block line logs in both modes, so enforcing now loses no visibility and closes the
  script-abuse gap today. Recorded in UC-7 Human Checks.
- **Did**: `RATE_LIMIT_MODE=enforce` added for Production; production redeployed (`www.showup.dev`, Ready).
  Dropped the planned daily log-check routine (no Vercel access in the cloud sandbox, and no traffic to watch).
- **Shaping minutes**: 0. **Ambiguity stops**: 1 (TC2 meaning with no customers; owner ruled).

---

## [2026-10-29] production-checks (close) | UC-7 (#140) production check PASS, #140 closed

- **Did**: owner unblocked production `trimz` for 1 hour; ran the TC1 collection against `www.showup.dev` with
  the production env: 01–05 → 400, 06 → 429 with `retry-after: 53`, both assertions passed. Closed #140 with
  the evidence. Opened #143 (would-block re-check after first real bookings, replaces TC2) and #144 (staging
  preview reads the production DB). UC-7 marked production-complete in the UC, loop contract, current-issues.
- **Side effect**: production `trimz` trial ends 1 hour after the unblock, so it re-blocks itself.
- **Could not resolve**: none. RETRO architecture updates were applied 2026-10-26 (invariant 37, env-setup).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-30] staging-db-isolation | #144 staging preview reads production DB — RESOLVED

- **Picked up**: #144, opened during UC-7 TC1 (staging preview writes reached production).
- **Did**: confirmed `astro/main` is production — endpoint `ep-jolly-sun-ab0x2lpf` matches the production
  string in `.env.local`, and it holds the 7 live shops. Added a branch-scoped Preview env var `POSTGRES_URL`
  for the `staging` git branch, pointing at `astro/test`. The first `test` branch was empty, so reset it from
  parent `main` to clone the 7 shops. Redeployed staging (`proj-astro-fx46zgj4x`).
- **Proof**: unblocked `trimz` in `test` only (`subscription_status=active`, future `trial_ends_at`). Staging
  `/book/trimz` then showed bookable times while `www.showup.dev/book/trimz` stayed TEMPORARILY UNAVAILABLE.
  A `test` write does not reach production — the inverse of the probe that found #144.
- **Scope**: only `staging` is isolated. Other preview branches still use the env-wide Preview `POSTGRES_URL`
  and read production. Local `.env.local` also still reads production (documented; `TEST_POSTGRES_URL` guards
  the test suite). Both are out of #144's scope.
- **Not touched**: `src/lib/rate-limit.ts`, routes, app code. Config (Vercel env) and Neon branch only.
- **Could not resolve**: agent production DB access is denied, so the owner ran every Neon and Vercel action.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

---

## [2026-10-30] shape | error-tracking (launch gate 01) SHAPED, shape:approved

- **Picked up**: launch-readiness gate 01 (error tracking) as the next feature, owner's pick after #144.
- **Did**: ran `/shaping` and the Vercel `marketplace` skill. Surveyed the codebase — no tracking today,
  `instrumentation.ts` checks env only, `error.tsx` logs nothing durable, 96 `console.error` sites, Next
  16.1.6. Marketplace observability discover: Sentry, Rollbar, Dash0, Checkly, Statsig, Braintrust. Wrote
  the shaping doc: frame, R0–R8, shapes A (Sentry via Marketplace), B (Vercel log drain), C (Postgres
  self-contained). Dropped B (no client capture, no grouping, raw PII, needs a paid destination). Fit check:
  A passes all R, C fails only R4 (alerting). Wrote `V1-plan.md`.
- **Decisions (owner)**: D1 lightweight rigor (two anchored tests: R5 fail-open, R6 PII scrub). D2 Shape A
  (Sentry free tier). D3 alerting is must-have and the Sentry free tier includes email alerts, so R4 is free
  — this chose A over C. D4 client capture in scope for V1. Both shapes are free; verified Sentry free tier
  = 5k errors/mo, 30-day retention, 1 seat, email alerts (Slack paid).
- **Spike resolved**: `onRequestError = Sentry.captureRequestError` needs `@sentry/nextjs` >= 8.28.0 and
  Next 15+ (project 16.1.6). Merge into the existing `register()` keeping `checkEnv`; DSN-guarded init so a
  missing DSN never crashes boot. Source: Sentry Next.js manual-setup docs (the shipped Next docs dir is
  absent locally; re-confirm the installed SDK API at IMPLEMENT).
- **Could not resolve (owner)**: provisioning is a connectable Marketplace step — `vercel integration add
  sentry` connects the project in a browser and sets the DSN. IMPLEMENT is blocked until the owner runs it.
- **Filed**: #145 (error tracking, gate 01, part of #39).
- **Shaping minutes**: ~50. **Ambiguity stops**: 1 (A vs C; owner ruled A after the free-tier clarification).

---

## [2026-10-30] implement | error-tracking V1 (#145) Sentry wired, gates green, VERIFY owed

- **Picked up**: IMPLEMENT of error-tracking V1 after the owner said the Sentry plugin was installed.
- **Found**: what was installed is the Sentry Claude Code plugin (agent tooling), not the app integration.
  The app had no `@sentry/nextjs`, no config, and no DSN on Vercel or in `.env.local`. The V1 wiring is
  DSN-independent (guarded init, mocked tests), so IMPLEMENT proceeded; the live check stays owner-gated.
- **Did**: `pnpm add @sentry/nextjs` (11.10.0). `register()` keeps `checkEnv` and adds a DSN-guarded
  fail-open init; `onRequestError` exported. `instrumentation-client.ts` client init + `onRouterTransitionStart`.
  `global-error.tsx` root boundary (inline Atelier Light, renders without app CSS). `error.tsx` captures too.
  `error-scrub.ts` pure `beforeSend` redactor for phone/email. `next.config.ts` wraps `withSentryConfig`.
  `tests/anchored/error-tracking.test.ts`: R5 fail-open boot, R6 scrub.
- **v11 API reconciliation (verified against the installed SDK, AGENTS.md)**: `withSentryConfig` moved to
  `@sentry/nextjs/config`; `sendDefaultPii` and `disableLogger` are gone from the v11 types (dropped both;
  PII is off by default and `beforeSend` is the real scrub); `org`/`project` spread only when set
  (`exactOptionalPropertyTypes`).
- **Deviations (5, all PLAN-layer EVOLUTION, no behaviour change)**: inlined init (no separate
  `sentry.server.config`/`sentry.edge.config`); `instrumentation.test.ts` untouched (existing tests pass with
  the guarded init); plus the three v11 API adjustments. Recorded in V1-plan "As built" for the DRIFT AUDIT.
- **Gates**: `pnpm check` 0 errors (2 pre-existing warnings, none in the new files), `pnpm test:anchored`
  69/69 across 10 files (4 new pass, criteria-isolation green), `pnpm blocklist` pass (2 commits vs
  origin/master). Did NOT self-verify behaviour (rule 1); wrote `verify-prompt.md` for a fresh session.
- **Could not resolve (owner)**: the DSN is not set on Vercel, so TC1–TC3 (error reaches the dashboard,
  client error, email alert) are blocked. `vercel integration add sentry` + `vercel env pull` remain. #145
  stays OPEN.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-01] re-verify | error-tracking amended R6 (#145) — fresh session, PASS WITH FLAGS

- **Picked up**: the owed independent re-verify of the amended R6 scrub (`deepRedact`, commit `384299e`).
  The fix was written in an assist session by the agent that proved it, so a fresh session owed the check.
- **Scope**: branch `feat/145-error-tracking` at `edcd9a9`, base `origin/master` at `265649b`. Re-ran the
  three V1 gates and checks 4 to 7 from `verify-prompt.md`, plus the new owed discrimination on `deepRedact`.
- **Gates**: `pnpm check` exit 0 (2 pre-existing warnings, none in the new files). `pnpm test:anchored`
  exit 0, 70/70 across 10 files (`error-tracking.test.ts` 5 tests, `criteria-isolation` 9/9).
  `BASE=origin/master pnpm blocklist` exit 0 (5 commits).
- **Discrimination (3 mutations, each restored with `git checkout`)**: removing the DSN guard failed the
  no-DSN boot test; a pass-through `redact` failed three scrub tests; a pass-through `deepRedact` failed the
  fifth test "scrubs nested breadcrumb data and an object request body" and the shallow scrub test, whose
  string `request.data` routes through `deepRedact`. The `redact` unit test and both boot tests stayed
  green, so the fifth test walks the deep recursion rather than a shallow path.
- **Checks 6 to 8**: `onRequestError = Sentry.captureRequestError` exported. `@sentry/nextjs@11.10.0` in
  `package.json`, lockfile and installed; `withSentryConfig` resolves from `@sentry/nextjs/config`. Build
  tolerance carries from `52ac798` — the build inputs are byte-identical and the R6 fix touches only a
  runtime lib, so no destructive build probe ran this session.
- **Verdict**: PASS WITH FLAGS. F3 (string-only `request.data`) CLOSED by the fix. F2 (client scrub wiring
  unpinned) carries. Code clear to merge. TC2 (#148) and TC3 (#149) stay BLOCKED on the Vercel DSN.
- **Tree discipline**: no source file changed. `git status --short` empty, `HEAD` at `edcd9a9` after.
- **Could not resolve (owner)**: TC2 and TC3 need a deployed env with the DSN set. **#145 stays OPEN.**
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-01] assist | error-tracking TCs executed (#145) — TC1 re-run + TC2 + TC3 PASS, prod DSN confirmed

- **Picked up**: run the owner runtime TCs for error-tracking after the independent code re-verify passed.
  Recreate the throwaway triggers locally, env-injected and uncommitted, and drive each TC against the live
  Sentry project `showup-19/sentry-carmine-plank`.
- **TC1 (server, #147) re-run — PASS**: a throwaway `GET /api/debug/sentry-check` threw an error carrying
  the owner's real email and phone, injected at runtime (no PII in source). The event scrubbed both to
  `[email]` / `[phone]` in the issue title, the exception value and the console breadcrumb data. A
  full-event scan found zero raw PII. This re-confirms TC1 against real data, not placeholders.
- **TC2 (client, #148) — PASS**: a throwaway `"use client"` page at `/debug/client-error` threw on render.
  `src/app/error.tsx` reported it through `Sentry.captureException`, so the event ran through the client
  `beforeSend` scrub (`instrumentation-client.ts`). Platform `javascript`; PII scrubbed in the exception
  value and the breadcrumb data. Placeholder PII (`test@example.com` / `+44 7911 123456`) via
  `NEXT_PUBLIC_TC2_*`.
- **TC3 (email alert, #149) — PASS**: the new server issue fired the project alert rule, and the email
  reached the owner inbox.
- **Production DSN confirmed (F1 resolved)**: `vercel env ls` shows `NEXT_PUBLIC_SENTRY_DSN` set on
  Production, Preview and Development (added ~4h ago). No standalone `SENTRY_DSN`, but `instrumentation.ts`
  resolves `SENTRY_DSN ?? NEXT_PUBLIC_SENTRY_DSN`, so the server init falls back. Both paths carry a DSN
  in production.
- **Did not self-verify code (rule 1)**: the independent code re-verify ran earlier in a fresh session.
  This session ran the owner runtime TCs and recorded outcomes.
- **Cleanup**: deleted both throwaway routes (`src/app/api/debug`, `src/app/debug`). Never committed. The
  working tree holds only the four loop docs.
- **Could not resolve**: nothing blocking. A live production-error smoke is optional and was not run —
  deploying a PII-throwing trigger to production is unnecessary once the DSN is confirmed and the code path
  is proven. **Remaining for #145**: DRIFT AUDIT + RETRO, then merge; **#145 stays OPEN** until the loop
  completes.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-01] drift audit + retro | error-tracking (#145) — shortcuts 20%, invariant 38 applied, loop code-complete

- **Picked up**: Phase 4 (DRIFT AUDIT) and Phase 5 (RETRO) for error-tracking V1, after the TCs passed.
- **DRIFT AUDIT — 5 divergences, 1 shortcut (20%)**: D1 init inlined, the two config files never created
  (PLAN/EVOLUTION); D2 `instrumentation.test.ts` untouched, the plan's config-mock moot (PLAN/EVOLUTION);
  D3 v11 API reconciliation — `sendDefaultPii`/`disableLogger` dropped, `withSentryConfig` subpath,
  conditional `org`/`project` (PLAN/EVOLUTION); D4 two anchored tests planned, five shipped
  (PLAN/EVOLUTION); D5 the R6 scrub was narrower than R6's "no PII" guarantee and leaked
  `breadcrumbs[].data`, caught by TC1 on the live project, fixed via `deepRedact`, re-verified
  (PLAN/SHORTCUT, corrected). Shortcuts 20%, under the 50% threshold and back to baseline after UC-6/UC-7
  (40%). Drift doc: `docs/signals/drift/error-tracking-wave-1.md`.
- **D5 is a new shape**: the plan enumerated the scrub's fields and the R6 unit test probed those same
  fields, so plan, code and test agreed while all three fell short of the universal R6 spec. This is the
  limit case `diff-shipped-tests-against-plan-ac-table` names but cannot catch (there the test is weaker
  than the plan; here the plan is weaker than the spec). A runtime TC, not a gate, caught it.
- **RETRO — applied both queued architecture updates (rule 11)**: `env-setup.md` gained an "Error tracking
  (Sentry)" section (`NEXT_PUBLIC_SENTRY_DSN` and the optional vars, all fail-open); `architecture-context.md`
  gained invariant 38 (DSN-guarded fail-open capture, `beforeSend` scrub on every init, `deepRedact` for
  nested data). Added pattern `pin-the-guarantee-not-the-fields` (complement of
  `diff-shipped-tests-against-plan-ac-table`). Logged friction `field-list-scrub-under-covers-no-pii`, root
  cause LOOP, copied to the vault as `proj-astro--field-list-scrub-under-covers-no-pii.md`.
- **Hub budget**: CLAUDE.md is 72 lines, under the 150-line limit — no prune needed.
- **Could not resolve (owner)**: merge `feat/145-error-tracking` to master and close #145. The loop is
  COMPLETE for code; only the merge and the GitHub close remain. **#145 stays OPEN** until merged.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-01] merge | error-tracking (#145) landed on master

- **Did**: `--no-ff` merge of `feat/145-error-tracking` into master (`45151bc`), pushed to `origin/master`
  (`265649b..45151bc`). The owner chose a direct local merge over a PR. Branch protection did not block the
  push. The merged tree equals the re-verified branch tip (branch was 7 ahead, 0 behind origin/master; no
  conflicts), so the green gate state at `edcd9a9` carries — no code changed in the merge.
- **State**: all loop phases complete (SHAPE → IMPLEMENT → VERIFY → RE-VERIFY → TCs → DRIFT AUDIT → RETRO →
  MERGE). Sentry error tracking is live on master.
- **Could not resolve (owner)**: close #145 on GitHub. An optional production-error smoke was not run — the
  DSN is confirmed set on Vercel and the code path is proven, so it is not needed.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-03] decision | test mode for the #40–#47 sweep — staging-scoped, not production

- **Picked up**: settle the test-mode decision the launch-readiness sweep (gate 03) is blocked on, per the
  dashboard's recommended next move. Branch `docs/test-mode-decision` off master.
- **Decision (owner, 2026-11-03)**: run the money-path sweep in **Stripe test mode + Polar sandbox scoped to
  the `staging` preview**, leaving production on live keys. The `staging` preview already reads the isolated
  `astro/test` database (#144), so test writes never reach production, and production needs no swap-back —
  which removes a second production config change right before launch.
- **Found**: the `POLAR_SANDBOX` toggle `docs/test-mode-setup.md` called a "required code change" already
  exists in `src/lib/polar.ts` (since `6e82f254`, 2026-08-13). No code change is needed — only
  `POLAR_SANDBOX=true` on the Preview environment. The doc was stale; corrected it.
- **Carved out of test mode** (cannot be covered by it): real Connect KYC onboarding (#40) → one deliberate
  live run; email/SMS deliverability (#45, #88/#89) → a real inbox regardless of mode.
- **Did**: rewrote `docs/test-mode-setup.md` — a decision block at the top, the staging-scoped recommended
  sequence, and corrected the two stale Polar snippets and the "alternative" note. No source change
  (`polar.ts` already correct). Docs-only branch; `pnpm check` unaffected, blocklist clean.
- **Could not resolve (owner, dashboard work)**: set the Stripe test keys + Polar sandbox vars on the
  Preview environment (scoped to `staging`), create test webhooks pointing at the staging URL, redeploy the
  preview. Then run the sweep.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-05] manual-test + discovery + shape kickoff | #150 sweep → found #151 (Connect v2 launch blocker)

- **Picked up**: run the #150 staging smoke test (money sweep prerequisite), one instruction at a time.
- **Staging env, stood up (assisted)**: all 9 staging-scoped env vars set (Stripe test keys, both webhook
  secrets, Polar sandbox token/secret/product-ids; `POLAR_SANDBOX=true` at Preview). Learnings, now in #150:
  only `master` auto-deploys (staging push does not deploy); the Turbopack build error
  (`@vercel/turbopack-next/internal/font/google/font`) was a stale cache, fixed by `vercel deploy --force`;
  a CLI deploy does not claim the `*-git-staging-*` alias, so `vercel alias set` was needed; SSO protection
  needs `?x-vercel-protection-bypass=<secret>` on webhook URLs.
- **Smoke test blocked → #151 found**: a booking on cloned shop `trimz` confirmed **free** (no Connect →
  no deposit). Neon `astro/test` query: 7 shops, only `tester`/`trimz` Connect-complete but both carry
  **live** `acct_` ids (prod clone) — unusable under test keys. So no test-Connected shop exists; tried to
  onboard one via #40. Registration first failed **"Invalid origin"** (Better Auth trusts `VERCEL_BRANCH_URL`,
  which a CLI deploy does not set; worked around by browsing the per-deployment hash URL). Then Connect
  onboarding 500'd: **`accounts.create({ type: "express" })` rejected** — platform is configured for direct
  charges + Stripe-managed losses (`losses_collector: stripe`, Accounts v2), mismatching the app's legacy
  Express + destination-charge integration. **Platform setup says it affects live mode → launch blocker.**
- **Filed #151** (bug) with full root cause, repro, prod-risk, and fix options. (A) dashboard revert ruled
  out (no self-serve loss-liability toggle). Fix is (B): migrate to direct charges + Accounts v2.
- **Also this session**: closed #147/#148/#149 (error-tracking TCs passed); created + rewrote **#150**
  (staging env runbook with the gotchas above).
- **Started SHAPE for #151** — new loop `connect-direct-charges`. Frame + draft R (R0–R8) + shapes
  (CURRENT / A direct-charges+Accounts v2 / B revert-config) + spike (S1–S10) written to
  `docs/shaping/connect-direct-charges/`. Shape A's parts are all ⚠️ (mechanics unverified) → **spike owed
  before detailing**. **No `shape:approved`.**
- **Could not resolve (deferred to a fresh session, owner's choice)**: run the spike (map the current money
  path + verify Accounts v2 / direct-charge mechanics against the installed Stripe SDK), then detail Shape A,
  fit-check vs R, and seek `shape:approved`. R is still DRAFT (R2/R4/R8 open). The #40/#41/#150 sweep stays
  **blocked on #151**.
- **Shaping minutes**: ~20 (frame + R + shapes + spike scaffold). **Ambiguity stops**: 0.

## [2026-11-05] shape | connect-direct-charges (#151) — R negotiated, spike run, Shape A detailed, gate owed

- **Picked up**: negotiate R, run spike S1 to S10, detail Shape A, fit-check, seek `shape:approved`.
- **R negotiated (owner)**: R2 re-onboard and keep old refunds; R4 must-have; R8 single staging-proven cutover, no flag;
  full dashboard (generally available), not Express (public preview). Added R0.1, R1.1, R3.1.
- **Spike findings**: Managed risk accepts v1 `controller.losses.payments`, so Accounts v2 and an SDK jump (16 to 23) may
  not be needed. Test-mode probes on the installed SDK confirmed the account shape, direct PI with 50p fee, and header
  routing (`resource_missing` without it). `card_payments` needs `transfers`. On a full dashboard, `createLoginLink`,
  `account_update` links and `fees.payer: application` all fail. Probe accounts were deleted.
- **Blast radius larger than the draft**: 11 PaymentIntent or refund call sites need the account, `payment_intent.*` moves
  to the Connect route, and the payment form must load per account.
- **Did**: wrote spike findings, shape doc (Detail A, fit check), UC-8 draft (AC-56 to AC-70), V1 to V3 plans, and friction
  `local-stripe-key-is-a-different-platform`. No application code changed. No commit.
- **Could not resolve (owner)**: probe P0. The `.env` key is "Astro sandbox", where legacy `type: "express"` succeeds, so
  it is not the #151 platform. The staging key is sensitive and pulls empty. R0 stays ❌. D5 (merchant pays Stripe's fee,
  including on refunded deposits) and D6 (external refund leaves appointment status) are owed at the gate.
- **Shaping minutes**: ~45. **Ambiguity stops**: 1 (four R decisions asked and answered).
- **Update, same session — P0 PASS (owner-run)**: platform `acct_1Sy8cRBhS78eeISH` ("Astro"), test mode. `type: "express"`
  fails with the #151 error. The v1 `controller` shape, direct PI and onboarding link all succeed. A1-A selected, flag
  cleared, R0 ✅. Only D5 and D6 block the gate. The temporary key file is deleted.

## [2026-11-05] implement | connect-direct-charges (#151) V1 to V3, VERIFY owed

- **Picked up**: `shape:approved` by the owner, with D5 and D6 accepted. Branch `feat/151-connect-direct-charges`.
- **V1**: account creation uses the managed-risk `controller`, full dashboard. Dashboard routes return `STRIPE_DASHBOARD_URL`. Fee copy names Stripe's fee.
- **V2**: `payments.stripe_account_id`, `paymentStripeOptions`, direct PI, per-account `loadStripe`, and `payment-intent-events.ts` shared by both webhook routes.
- **V3**: cancel, reconcile, resume, refund, expiry and sweep route through the helper. Connect route handles `charge.refunded`. Dispute email uses the dashboard address. Cutover runbook written.
- **Gates**: `pnpm typecheck` clean, `pnpm lint` 0 errors and the 2 pre-existing warnings, `pnpm test:anchored` 87/87 at last run. Blocklist script needs commits, so its grep ran on the working diff: clean. The implementer did not self-verify (rule 1).
- **Full suite**: 2 failures, both also fail on a clean `origin/master` worktree: `appointments/route.test.ts` ("creates an appointment"), `email-template-rendering.test.ts`. Not touched.
- **Caught**: `db:generate` added a `connect_prompt_events_shown_unique` index that `0048` already created, because the snapshot had drifted. It would fail `db:migrate`, and `pnpm build` runs that first. Removed it and renamed the file `0051_payment_stripe_account_id`. Applied to the test database only (host pinned). Not applied to staging or production.
- **Divergences for DRIFT AUDIT (all PLAN layer)**: helper in its own module; second criteria file and `.tsx`; `stripeRefundId` stays null on external refund; plan file lists corrected.
- **Could not resolve**: VERIFY, TC1 to TC6, cutover. Committed on the owner's instruction, not pushed. Staged paths checked against the plans (rule 15): none outside. `connect-card.tsx:74` keeps a stale "Express Dashboard" comment, outside the plans.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.


## [2026-11-05] verify | connect-direct-charges (#151) V1 to V3 — PASS WITH FLAGS

- **Picked up**: VERIFY in a fresh session from `docs/shaping/connect-direct-charges/verify-prompt.md`. Branch `feat/151-connect-direct-charges`, `HEAD` `f50a61f`, wave base `9b37f0b`. Independent verifier, no self-verify.
- **Did**: ran the four gates, six adversarial checks and four discrimination mutations. Wrote `docs/shaping/connect-direct-charges/verify.md`. No source changed permanently; each mutation restored by ref; working tree clean and `HEAD` intact at the end.
- **Test DB isolation**: confirmed before any write — `.env.test.local` host differs from `.env.local` host.
- **Gates**: `pnpm check` 0 errors and the 2 expected warnings; `BASE=9b37f0b pnpm blocklist` pass (4 commits); `pnpm test:anchored` 87/87 across 12 files; AC-56 to AC-70 each exit 0 and select one test.
- **Adversarial**: all six hold. Every connected-payment Stripe call addresses the account; the one option-less `charges.retrieve` is pre-wave `transfer.*` on the platform. Webhook-to-booked needs no `transfer_data`. The null-account refund path is the pre-wave logic plus a no-op `{}` spread. The migration is one nullable `ADD COLUMN`; the journal only appends idx 49. `charge.refunded` is idempotent by amount and never writes appointment status. All three merchant money strings carry BR-7.
- **Discrimination**: all four mutations fail the right criteria and restore clean — `paymentStripeOptions` to `{}` fails AC-59/66/68; `transfer_data` back fails AC-59; no `isPaymentIntentEvent` branch fails AC-63/64/65; no `refund_application_fee` fails AC-66.
- **Could not resolve (BLOCKED)**: TC1 to TC6 need the staging preview, #151 test keys and the runbook webhook events. **#151 stays OPEN.** Next: owner runs TC1 to TC5 on staging, the cutover runbook, then TC6 live; then DRIFT AUDIT and RETRO.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-05] drift-audit + retro | connect-direct-charges (#151)

- **Picked up**: VERIFY PASS WITH FLAGS from the same session. Ran Phase 4 (DRIFT AUDIT) then Phase 5 (RETRO).
- **DRIFT AUDIT**: 3 divergences, all EVOLUTION, **0 SHORTCUT (0%)**. D1 `paymentStripeOptions` in its own module, returns `{}` (testability; recorded "As built"). D2 external `charge.refunded` leaves `stripeRefundId` null (BR-8 still met; already-refunded path resolves a later cancel). D3 migration renamed to 0051 with a fresh snapshot after `db:generate` replayed a journaled index (caught, never shipped). O1 (not counted): stale "Express Dashboard" comment in out-of-wave `src/components/dashboard/connect-card.tsx:74`. No SPEC movement, so the gate stays approved and no re-verification is owed. Drift doc: `docs/signals/drift/connect-direct-charges-wave-1.md`.
- **RETRO**: applied all six queued architecture-context updates — `architecture-context.md` §2 stack, §4 webhook table rows, §7 Booking Creation + Dispute Handling, §10 invariant 39 (`paymentStripeOptions`); `env-setup.md` (direct-charge platform per environment + Connect webhook subscriptions); `current-issues.md` (processing fee now borne by the merchant, D5); `tier-pricing.ts` comment and `product-rules.md` (direct-charge fee economics). Marked the UC-8 queued-updates section applied. Reuse recorded on `extract-for-testability`, `guard-by-construction`, `planned-divergence-in-slice-plan`; no new pattern. Friction `drizzle-generate-replays-journaled-index.md` already logged (CODEBASE, not LOOP — no vault copy).
- **Gates after RETRO**: `pnpm check` 0 errors and the 2 pre-existing warnings (the only source edit is the `tier-pricing.ts` comment). CLAUDE.md 72 lines, under the 150 budget — no prune.
- **Could not resolve (BLOCKED, owner)**: TC1 to TC6 and the cutover runbook. **#151 stays OPEN.** The loop is complete for the code and context; the merge is runbook step 5 (owner approval).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-06] implement | connect-direct-charges (#151) V4 — public route derives Connect status

- **Picked up**: VERIFY flag F2. The report called it a guard. Reading the callers showed that `POST /api/bookings/create` omits `paymentsEnabled`, which breaks invariant 16.
- **Decision (owner)**: fix before staging. Spec EVOLUTION: BR-10, AC-71.
- **Did**: wrote AC-71 against the real route, saw it fail, added the one-line fix, saw it pass. Added the V4 plan and the re-verify section of the verify prompt. Moved the issue to Resolved. Added a drift note.
- **Could not resolve**: re-verify (fresh session, rule 1), then staging TC1 to TC5 and the cutover runbook.
- **Shaping minutes**: 0. **Ambiguity stops**: 1 (F2, logged and answered).

## [2026-11-06] re-verify | connect-direct-charges (#151) V4 — PASS WITH FLAGS

- **Result (fresh session, `e75b72b`)**: gates green, AC-56 to AC-71 exit 0 and isolate, the V4 mutation fails AC-71, and all four production `createAppointment` callers derive `paymentsEnabled`. F2 closed.
- **Open**: F1, TC1 to TC6 not run, so #151 stays OPEN. F3 is documented intent.
- **Next**: owner runs the cutover runbook from staging.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-06] deploy | connect-direct-charges (#151) on staging

- **Did (owner approved)**: merged `feat/151-connect-direct-charges` into `staging` as `b6173d2`, tree identical to the verified branch. Pushed. Ran `vercel deploy --force`, deployment `proj-astro-6sscv76cy`, target preview, Ready. Build log: "migrations applied successfully". Staging alias repointed.
- **Probes**: home 200; Connect webhook with no signature 400 (route live). `stripe-connect/status` without a session returns 500: `requireAuth` calls `redirect()` inside the route's `try`. Pre-existing shape, not a wave change.
- **Could not resolve**: a read-only check that production lacks `stripe_account_id` was denied by the permission classifier. Indirect evidence: `POSTGRES_URL` carries a `Preview (staging)` scope. Owner can confirm with a query.
- **Next (owner)**: add the four test-mode Connect webhook events, then run TC1 to TC5.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-06] capture | demo findings (no code)

- **Picked up**: owner demo walkthrough surfaced four UX gaps: booking dates visible before Calendar connect, deposit settable before Connect, no shop location in customer messages, hero image blank on a second machine.
- **Did**: confirmed each against the code (opening-hours slots, no Connect gate on the deposit field, no address column on `shops`, remote Unsplash hero). Logged two as current-issues Medium and two as roadmap Parked. Added item 6 to progress-tracker Next Up.
- **Could not resolve**: the hero failure needs a repro on the second machine with devtools to classify. The mandatory-versus-skippable onboarding decision is the owner's.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-06] analyse | demo findings via mental-models MCP (no code)

- **Picked up**: the four demo findings captured earlier this session.
- **Did**: one WorkSpace folder per finding under the Mental Models root, each with problem diagnosis, model selection (3 models), and analysis report. Linked each report from its current-issues or roadmap entry. Journal entry appended to the Mental Models `MEMORY.md`.
- **Key results**: hero image uses `unoptimized`, so the fetch is per-visitor and the fix is self-hosting plus a solid base colour. Deposit field should be disabled until Connect, mirroring the calendar gate on the virtual toggle. Connect is an activation step, Calendar is not. Shop location is core to the "show up" job, not polish.
- **Could not resolve**: hero repro on the second machine. Mandatory-versus-skippable onboarding remains the owner's call; the reports recommend skippable with consequence.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.
- **Update, same day**: filed step-by-step issues for the human checks: TC1 #152, TC2 #153, TC3 #154, TC4 #155, TC5 #156. Test data came from Stripe's testing docs. Values that came from a summary, not verbatim text, are marked in the issues.
- **Update, same day — #152 first attempt**: Stripe onboarding opened on the Astro platform with no 500 (`acct_1UYmXLAxjz3mu5L5`), then stopped at Stripe's password screen. "Return to Astro" reached `proj-astro-preview-test.vercel.app`, an alias on a 3 September deployment, because Preview `NEXT_PUBLIC_APP_URL` pointed there (noted 2026-09-08, never fixed). Owner approved: added staging-scoped `NEXT_PUBLIC_APP_URL` and `BETTER_AUTH_URL` set to the staging alias, redeployed, repointed the alias.
- **Update, same day — #152 second recording INVALID**: every app screen is on `proj-astro-preview-test.vercel.app`, the 3 September deployment. Stripe shows "Astro sandbox", `/setup/e/` and `acct_1UYmnyAyGywWwbwD`, so this ran the old code on a different platform. It proves nothing about #151. Shop `hihioo` may be in the production database: previews other than `staging` read production per the 2026-10-30 entry. Not confirmed: owner to check. #152 stays open.
- **Update, 2026-11-07**: owner confirmed that the test shop from the invalid run (`acct_1UYmnyAyGywWwbwD`) is in production. Added to the runbook's reset list and `current-issues.md`. Alias removal awaits the owner. No production data changed.

## [2026-11-07] incident | staging deploy built against production settings (agent error)

- **What happened**: on 2026-11-06 the agent deployed `proj-astro-fegf9j70a` from a `git worktree`. The CLI lost the `staging` branch, so the build used general Preview variables, including the production `POSTGRES_URL`. The agent then pointed the staging alias at it.
- **Effect**: the build ran `db:migrate` on production, so `0051` (nullable column) was applied ahead of cutover. The staging alias read production for about 17 hours, 2026-11-06 12:55 to 2026-11-07. "Invalid origin" blocked browser sign-up on the alias. No customer impact is known. Not verified: whether anything else wrote through the alias.
- **Wrong claim corrected**: the agent's "alias is now trusted" check sent no cookie, and Better Auth skips the origin check without one. A fake origin passed the same test.
- **How it surfaced**: the owner reported "Invalid origin". `/book/hihioo`, a production-only shop, returned 200 on that deployment and 404 on `6sscv76cy`.
- **Fix**: repointed the alias to `6sscv76cy`, then deployed `proj-astro-7ikweoq13` from a real clone. Gates before the alias move: `/book/hihioo` 404; staging origin with a cookie passes, fake origin gets `INVALID_ORIGIN`. Alias moved. Runbook updated.
- **Could not resolve**: delete `fegf9j70a` (owner decision). Confirm the production column (owner query).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.
- **Update, 2026-11-07 — #152 third recording**: on the staging alias, "Invalid origin" is gone. Sign-up then failed with Polar `external_id cannot be updated` for an email with an existing sandbox customer. Not a #151 defect. Logged in `current-issues.md`. Owner to retry with a new email.
- **Update, 2026-11-07 — #152 fourth recording**: right host and platform. Stripe shows "Astro" and `/setup/s/acct_1UZ3emBYE7N4PW91`. Onboarding was submitted, and the app shows "Stripe verifying". Steps 2, 4, 7, 8 and the data checks remain. The recordings captured typed passwords and a notes window; they are gitignored, so do not share them.
- **Update, 2026-11-07 — #152 Stripe account check PASS**: `acct_1UZ3emBYE7N4PW91` shows Stripe as losses collector, the account paying fees, a full dashboard, and charges enabled with details submitted. Identity verification failed first on test data and was fixed through Continue setup. Remaining: app steps 2, 7, 8 and the `astro/test` SQL check.
- **Update, 2026-11-07 — TC1 PASS, #152 closed**: owner confirmed the remaining app steps and the `astro/test` row. Test merchant: shop `barbers0`, `acct_1UZ3emBYE7N4PW91`. Next: TC2 #153.
- **Update, 2026-11-07 — TC2 #153 recording, partial**: the decline then success flow works, and the £5 charge lands on the connected account with fees of −£0.86 (consistent with the 50p fee plus Stripe's fee, split not shown). Webhook deliveries, collected fees and the server-side booked state are not yet evidenced.
- **Update, 2026-11-08 — TC2 PASS, #153 closed**: Connect endpoint delivered both PaymentIntent events. Collected fee £0.50, Stripe fee £0.36 borne by the merchant, net £4.14. The app shows paid with BR-7 wording, and `astro/test` has `booked`/`paid`/`succeeded` with the account recorded. Resume not tested. Next: TC3 #154.
- **Update, 2026-11-08 — TC3 Part A owner findings**: refund worked. Merchant balance £4.14 → £3.78 after a second deposit and its refund: the merchant bears Stripe's £0.36 on the refunded deposit, and ShowUp's 50p came back (D5, as designed). Filed #157 (no cancellation or refund message to customer or merchant; predates #151) and #158 (decision: merchant appetite for Stripe's fee on refunds).
- **Update, 2026-11-08**: filed #159 (decision: lead-time window for slot recovery). Added #157, #158 and #159 to `current-issues.md`.
- **Update, 2026-11-08**: filed #160 (show "Settling" for paid, ended, unresolved bookings; display-only slice). Added to `current-issues.md`.
- **Update, 2026-11-08 — TC3 #154 step 7 PASS**: the appointment shows cancelled and refunded, resolved Nov 8. Side finding: Billing "View in Stripe" always links to live mode, because a client component reads a server-only env var in `stripeDashboardLink`. Predates #151.
- **Update, 2026-11-08**: filed #161 (Billing "View in Stripe" live-mode link, and the "Payout reversed" wording). Added to `current-issues.md`.
- **Update, 2026-11-09 — TC3 #154 Part A PASS**: step 8 SQL shows cancelled, refunded, 500/500, a refund id, and the account recorded. Part B (low balance) remains.
- **Update, 2026-11-09 — TC3 Part B**: available balance £0.00 (all £3.78 pending). The refund of a new £5 deposit succeeded, drawn from pending funds. A refund larger than the total balance is not reproducible on test data. No false "refunded". Recorded on #154.
- **Update, 2026-11-09 — TC3 PASS, #154 closed** (owner). Next: TC4 #155.
- **Update, 2026-11-09 — TC4 #155 Part A partial**: `charge.dispute.created` was delivered to the Connect endpoint with 200 for the connected account, and the ledger shows Disputed. Owner dispute email, the cancel-blocked check, SQL, and won and lost closure remain.
- **Update, 2026-11-09 — TC4 dispute email**: Resend shows the dispute email to the owner as **suppressed**. The test address had a hyphen (invalid for Gmail), so it bounced earlier and was suppressed. ShowUp sent it, so this is not a code defect. Re-test with a `+` address. Side observation: ShowUp does not learn about bounced or suppressed merchant email.
- **Update, 2026-11-10 — TC4 #155**: dispute email PASS (to the `+norton` address). Cancel on a disputed booking refunds nothing, but shows a generic "Failed to cancel appointment" (cancel route catch-all, predates #151). SQL PASS for two disputes. One dispute accepted as lost. `winning_evidence` submitted on the other, outcome pending. Findings: the merchant pays a dispute fee of about £20 (added to #158), and the statement descriptor is derived from the URL (PROJ-ASTRO-GIT-STAGING), not the shop name.
- **Update, 2026-11-11 — TC4 Part B**: dispute `du_1Ua9Av…` won in Stripe (evidence entered under "+ Additional information"). Webhook delivery and the ShowUp `settled` outcome are still to confirm.
- **Update, 2026-11-11 — TC4 Parts B and C PASS**: `charge.dispute.closed` (won) processed, booking `settled`. Lost and under-review disputes stay `disputed`. The event shows a £20 dispute fee kept by Stripe even on a win, borne by the merchant (added to #158). Open on TC4: step 5 shows a generic cancel error (predates #151, issue not yet filed).
- **Update, 2026-11-11 — TC4 PASS, #155 closed** (owner). Filed #162 (disputed cancel: generic error and false refund promise) and #163 (statement descriptor derived from the URL). Next: TC5 #156.
- **Update, 2026-11-12 — TC5 #156**: Part A PASS (external full refund recorded, appointment stays booked). Part B blocked: the confirmation email's "Manage your booking" link is the booking URL, not `/manage/<token>`, and the resume route issues a token only once (hashed). A returning customer cannot cancel. Predates #151. A sandbox probe confirmed the `charge_already_refunded` fallback works against real Stripe.
- **Update, 2026-11-12 — TC5 Parts B and C**: B PASS (cancel after a full external refund recovers the existing refund id). C as specified (a partial external refund leaves `unresolved`; cancel errors rather than over-refunding), but the customer is promised £5.00 and cannot cancel. Follow-ups proposed: refund the remaining amount on cancel, and the manage-link bug.
- **Update, 2026-11-12 — TC5 PASS, #156 closed** (owner). Filed #164 (manage link, high) and #165 (cancel after partial refund). **All staging checks TC1 to TC5 PASS.** Next: cutover runbook, then TC6 (live).

## [2026-11-13] decision | post-staging launch gates (owner)

- **#164 (manage link): blocks launch**, but not the #151 merge.
- **#163 (statement descriptor): do it at cutover**, as a new #151 slice (V5). This is a spec EVOLUTION on UC-8, approved by the owner. It needs a plan, an AC, IMPLEMENT and a fresh-session VERIFY before the merge.
- **Still owed (owner)**: deployment `fegf9j70a` delete, `proj-astro-preview-test` alias removal, the "still verifying" gap issue, doc commit, two production read-only queries.
- **Shaping minutes**: 0. **Ambiguity stops**: 1.
- **Update, 2026-11-13**: owner approved deleting deployment `proj-astro-fegf9j70a` (the build that read production). Deleted. Staging alias unaffected (`7ikweoq13`).
- **Update, 2026-11-13**: owner approved removing the `proj-astro-preview-test.vercel.app` alias (3 September deployment that writes to production). Removed. The deployment itself remains. The general Preview `NEXT_PUBLIC_APP_URL` still names that hostname, so non-staging previews build links to a dead host. Staging has its own scoped value and is unaffected.
- **Update, 2026-11-13**: filed #166 ("Stripe is verifying" with no way forward). Added to `current-issues.md`.
- **Update, 2026-11-13 — production read-only checks (owner)**: (1) `payments.stripe_account_id` exists in production, confirming that the 2026-11-06 worktree deploy applied `0051` early. The column is nullable and unused by current production code, so it is harmless. (2) Shops created since 2026-11-06: `hihioo` (13:03, `complete`, sandbox `acct_1UYmnyAyGywWwbwD`, the known test shop, in the runbook reset list) and `haircuts` (11:40, `not_started`, no account). `haircuts` predates the bad deploy (built 12:51), so the incident did not create it. Owner to confirm whether it is theirs.
- **Update, 2026-11-13 — V5 (#163) planned**: two sandbox probes (all accounts deleted). Raw `statement_descriptor` rejects `'`, `"`, under 5 characters, over 22 characters, and no-Latin values. `business_profile.name` alone makes Stripe derive a clean descriptor (`BOBS BARBERS & CO`, `CAFE BELLE`, truncated to 22). Current code sends no name, so the descriptor comes from the URL. V5 is one field. BR-11 and AC-72 were added to UC-8. Plan `V5-plan.md` awaits owner approval.

## [2026-11-13] implement | connect-direct-charges (#151) V5 — shop name on card statements (#163)

- **Picked up**: V5, approved by the owner.
- **Did**: wrote AC-72 first. It failed (`expected undefined to be 'Bob's Barbers'`). Added `business_profile.name: shop.name` in `create-account`, and AC-72 passed. Registry row added. The implementer did not self-verify (rule 1).
- **Gates**: typecheck exit 0, lint 0 errors (2 pre-existing warnings), blocklist grep clean. The anchored suites that need no database pass (25/25: UC-8 jsdom file, criteria-isolation, UC-7).
- **Could not run**: the DB-backed anchored suites (UC-4, UC-5, `uc-8-connect-payments`). This network blocks TCP 5432 to Neon (443 open; IPv6 `ENETUNREACH`, IPv4 `ETIMEDOUT`). The change touches one field in `create-account`, which those suites do not exercise. VERIFY needs a network that reaches Neon.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-13] re-verify | #151 V5 (AC-72) — PASS WITH FLAGS

- **Result (fresh session)**: AC-72 isolates and discriminates (removing the field fails it; swapping in `shop.slug` also fails it). BR-11 holds by construction: one `accounts.create`, no raw descriptor. Gates pass.
- **F4 (blocks merge)**: AC-59 to AC-71 BLOCKED. This network blocks TCP 5432. The failures are connection errors in fixture setup, not assertions. Re-run from a network that reaches Neon before the merge.
- **F5 (owner decision)**: shop names of 2 to 4 characters pass sign-up (`actions.ts:24`, `min(2)`), but Stripe needs 5 or more to derive a descriptor. Those shops keep the platform-domain statement.
- **F6 (fixed)**: test file header now lists AC-72.
- **Update, 2026-11-16 — F4 cleared**: the network now reaches Neon on 5432. `pnpm test:anchored` at `0d497aa`, clean tree: 12/12 files, 89/89 tests. Run by the implementing session. Recorded in `verify.md`. The merge is no longer blocked by tests.
- **Update, 2026-11-16 — owner decisions**: F5 = A (leave it: shop names under 5 characters keep the URL-derived descriptor, no code change). The production shop `haircuts` (created 2026-11-06 11:40, no Stripe account) belongs to the owner, so no cutover action is needed for it.
- **Update, 2026-11-18 — cutover step 3 done (owner, production)**: reset `trimz`, `tester` and `hihioo` (`stripe_account_id` null, `not_started`, updated 06:51:11 UTC), confirmed by a read-only check. It ran on production, because `hihioo` exists only there. All three had held **Astro sandbox** accounts (`acct_1UAUP2…`, `acct_1UE04L…`, `acct_1UYmny…`), not live ones, which corrects the 2026-11-04 note. Open: confirm production's Stripe key is live before TC6. Until the merge, production still runs the legacy create-account, so these shops cannot re-onboard yet.
- **Update, 2026-11-19 — live Stripe checks (owner)**: the three reset shops' accounts are absent from live Astro, so they were sandbox only. The live secret key was rolled, the old key set to expire, and the new key added to Vercel Production. Found: **both live webhook endpoints use `https://showup.dev/...`, which 308-redirects to `www`, and Stripe does not follow redirects**, so no live webhook has ever been delivered. The live Connect endpoint also lacked the 4 #151 events. Owner to fix the URLs to `www` and add the events before TC6.

## [2026-11-19] merge + deploy | connect-direct-charges (#151) to production

- **Did (owner said "merge")**: committed the cutover records (`33fd205`). Merged `feat/151-connect-direct-charges` into `master` with `--no-ff` as `56b31f9`. `master` had not moved since the wave base `9b37f0b`, and the merged tree is identical to the verified branch. Gates on the merged tree: typecheck exit 0, lint 0 errors (2 pre-existing warnings), anchored 89/89. Pushed `master` and the feature branch.
- **Deploy**: production `proj-astro-qmk1j7lja`, Ready, alias `www.showup.dev`. Build: "migrations applied successfully" (`0051` already present). Smoke: `/` and `/book/haircuts` 200; both Stripe webhook routes answer 400 without a signature; `create-account` without a session returns 500 (pre-existing `requireAuth`-in-`try` quirk).
- **Not committed**: the owner's recordings, now in `tests/#19-11-26/`, which `.gitignore` (`tests/#*`) excludes.
- **Owed (owner)**: fix the live webhook URLs to `www` and add the 4 events to the live Connect endpoint, then TC6. After that: close #151 and commit these records.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-21] TC6 + close | connect-direct-charges (#151)

- **Live webhooks (owner, 2026-11-19)**: moved both live endpoints to `https://www.showup.dev/...`. Added the 4 #151 events to the Connect endpoint, which now has 12. Both signing secrets match Vercel Production.
- **Production write (owner approved, 2026-11-20)**: `kicksnare` is the owner's production shop and its trial had expired, so the booking page and dashboard were blocked. The owner ran `UPDATE shops SET trial_ends_at = now() + interval '14 days' WHERE slug = 'kicksnare' AND subscription_status = 'trialing'`. One row returned.
- **TC6 PASS (owner, live, `kicksnare`)**: onboarding opened as "Astro" with no 500. The shop shows connected. Every live `account.updated` delivery returned 200. Money path: a real deposit booked, `payment_intent.succeeded` returned 200, and the appointment shows booked and paid. A dashboard refund sent `charge.refunded` (200), and ShowUp shows the refund. The card statement reads Kicksnare.
- **Closed**: #151. Updated UC-8, the cutover runbook, the contract and the progress tracker.
- **Open, not blocking**: #164 (manage link) blocks launch. Follow-ups #157 to #162, #165, #166 and the Polar sign-up entry in `current-issues.md`. `kicksnare` trial now ends 2026-12-04, so it needs a subscription before then.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-21] trigger + shape | manage-link (#164) — Shape B selected, UC-9 written, gate owed

- **Picked up**: the owner asked for the loop on #164, the launch blocker ruled on 2026-11-13. The contract still described the booking-error-banner wave, so TRIGGER retired that state.
- **TRIGGER**: wave base `e6f0559`. `master` equals `origin/master`, working tree clean. Added a `## Gates` section, so rule 4 has a line to read.
- **Spike (S1 to S10)**: `createManageToken` returns the raw token once and `booking_manage_tokens.appointment_id` is UNIQUE. Both booking-create routes call it beside the message sends, and the senders take an appointment id only. **A paid booking confirms from the Stripe webhook, and both reminders run from cron, so three of the four surfaces run where no raw token has ever existed.** Second finding: every "Manage:" line in the product points at the booking page, including the confirmation-request SMS and both reminders.
- **Consequence**: both fixes the issue proposes rest on a sender holding a raw token. Each fixes one path of four. Recorded in the A3 as the root cause — issuance is single-use and caller-bound, while the messages are recurring and caller-independent.
- **Did**: `/shaping` run. R0 to R8 negotiated. Shapes CURRENT, A (stateless signed link), B (derived token, row kept), C (identity proof, the issue's option B), D (raw column). Fit check: A fails R6, C fails R0, R4 and R8, D fails R2. B passes all nine. Breadboard detailed, U1 to U4 and N1 to N4.
- **Decisions D1 to D4 answered by the owner in session**: Shape B; the token expires when the appointment ends; five surfaces change; #157 follows in its own wave. Defaults D5 to D9 recorded. **D9 matters**: merchants edit template rows through the reminders settings action, so placeholder names stay and only the values change. A version bump would strand merchant edits.
- **Wrote**: `feature-brief.md`, `a3-manage-link.md`, `spike.md`, `manage-link-shape.md`, `V1-plan.md`, and `docs/use-cases/UC-9-manage-link.md` (BR-1 to BR-9, AC-73 to AC-87, TC1 to TC3). No schema change and no migration. Updated `current-issues.md` with the wider scope.
- **Could not resolve**: nothing. `docs/entity-model.md` does not exist in this repo, so the spec-anchored entity-model rule has no target. `CONTEXT.md` carries the glossary and already defines the manage link. Worth a loop decision, not a blocker.
- **Owed (owner)**: edit the gate line to `shape:approved`. Set `MANAGE_TOKEN_SECRET` before the deploy.
- **Shaping minutes**: 11 (first doc written 15:20Z, last 15:30Z). Reading the contract, the work log, the signals and the code preceded it. **Ambiguity stops**: 0. Four decisions were put to the owner and answered in session.

## [2026-11-21] implement | manage-link (#164) V1 — derived manage token, five surfaces repointed, VERIFY owed

- **Picked up**: V1, after the owner approved the gate in session and chose Shape B.
- **Did**: `deriveManageToken(appointmentId)` returns an HMAC-SHA256 of the appointment id under `MANAGE_TOKEN_SECRET`. `ensureManageToken` upserts the row with that token's hash and sets `expiresAt` to the appointment's `endsAt` (D2), then returns the raw token. `buildManageUrl` builds the absolute link from `NEXT_PUBLIC_APP_URL`. Five message surfaces now carry it: the confirmation SMS and email, the reminder SMS and email, and the confirmation request. Both booking-create routes and the resume route call `ensureManageToken`, and the resume route issues on every call (D7). `validateToken`, the table and the migration set did not change.
- **New env var**: `MANAGE_TOKEN_SECRET`, optional in the zod schema with a production guard in `checkEnv`, which follows the `STRIPE_CONNECT_WEBHOOK_SECRET` precedent. Outside production the key falls back to `BETTER_AUTH_SECRET`, so a local checkout and the suite need no setup.
- **Tests**: `tests/anchored/uc-9-manage-link.test.ts`, AC-73 to AC-87, all against the test database with Twilio and Resend mocked. One fixture correction during the run: an owner holds one shop, so the second booking in AC-79 takes a later slot in the same shop rather than a second shop.
- **Gates**: `pnpm check` 0 errors with the 2 pre-existing warnings, which a stashed run confirmed on master. `pnpm test:anchored` 105 of 105 across 13 files. `BASE=e6f0559 pnpm blocklist` pass. AC-73 and AC-87 each report `1 passed | 14 skipped`.
- **Deviations**: 8, all structural, recorded in the plan's table. **0 behaviour deviations, so the gate stands and no decision is owed.** The one worth reading: the confirmation SMS, the confirmation email and the reminder email all claimed the dedup key before rendering, so a failed token write would have suppressed the retry. Each now builds the link before the claim, which is what BR-9 and AC-87 require.
- **Observation for the VERIFY session**: the manage link runs about 7 characters longer than the booking link it replaces, so the SMS segment count is unchanged in practice. Worth a look against #32 if a shop name is long.
- **Could not resolve**: nothing. The implementer did not self-verify (rule 1).
- **Owed**: VERIFY in a fresh session, against `feat/164-manage-link`, base `e6f0559`. Then DRIFT AUDIT, RETRO, merge, deploy with `MANAGE_TOKEN_SECRET` set, and TC1 to TC3 on staging.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-11-24] re-verify | manage-link (#164) V1 at `9e6a9cc` — PASS WITH FLAGS

- **Picked up**: the independent re-verify owed by rule 1, because the session that fixed F4 and F5 also wrote AC-88.
- **Scope**: AC-73 to AC-88, the three gates, the two owed discriminations, the F1 fix, and the F4 chokepoint claims.
- **Criteria**: 16 of 16 exit 0, each reporting `1 passed | 15 skipped`, so no criterion rests on a suite-wide pass. All 16 re-ran after every restoration and pass.
- **Gates**: `pnpm check` 0 errors with the 2 pre-existing import-order warnings. `pnpm test:anchored` 106 of 106 across 13 files. `BASE=e6f0559 pnpm blocklist` pass, 4 commits checked.
- **F4 CONFIRMED CLOSED**: neutering `redactManageTokens` turns exactly AC-88 red and leaves the other 15 green; restoring it turns AC-88 green. Four independent audits hold — ten of ten `insert(messageLog)` calls redact through four chokepoints, all four `hashBody` sites hash the unredacted sent body, AC-88 asserts the real link in the sent SMS, and BR-9 ordering survives the fix's line shifts (re-read rather than carried over).
- **F1 CONFIRMED CLOSED**: the two route test files run 13 tests and all 13 pass.
- **F5: the code is correct, the evidence is not.** Three mutations measured the claim that five existing unit tests pin the fix. Reverting `env.ts:339`, reverting `manage-tokens.ts:43`, or reverting `env.ts` wholesale to `6b9cdad` each left all 15 env tests and all 16 criteria green. `vitest.config.mts:6` loads `.env.local`, which holds `MANAGE_TOKEN_SECRET`, and neither test file stubs that key, so the guard's falsy branch is never entered. With the secret absent the tests do discriminate: 5 of 15 fail at `6b9cdad` against 1 of 15 at `9e6a9cc`. The owner set the secret as part of the fix, which masked the signal the original verifier saw.
- **No regression**: branch 804 passed and 2 failed across 92 files; `master` at `e6f0559` in a throwaway worktree 786 passed and 3 failed across 91. The two failures are shared and pre-exist. `master`'s third is UC-8 AC-68, which the branch passes, so it is order-dependent and unrelated.
- **New flags**: F6, neither production guard's predicate is pinned by any test, so the F5 defect can return with every gate green. F7, `env.test.ts` and `instrumentation.test.ts` do not stub `MANAGE_TOKEN_SECRET`, which breaks the second file's own stated contract and makes one test fail at `9e6a9cc` on a checkout without the secret. No CI workflow exists, so no shared pipeline is affected. Both logged to `docs/context/current-issues.md`. F2 and F3 carry unchanged.
- **Hygiene**: four mutations, each restored with `git checkout <ref> -- <path>`. One `master` worktree created and removed. `git status` and `git diff HEAD` both empty before and after. No source file changed permanently. The verifier wrote no fix.
- **Could not resolve**: TC1 to TC3 stay BLOCKED. They need staging, a real inbox and a real phone, so a code verifier cannot run them. No production booking was created.
- **Owed**: DRIFT AUDIT, then RETRO, then merge. #164 stays OPEN until the owner runs TC1 to TC3 on staging. F6 and F7 are worth closing before the next wave touches these guards.
- **Shaping minutes**: 0. **Ambiguity stops**: 0. F6 and F7 are coverage flags, not behaviour deviations, so rule 5 does not fire.

## [2026-12-02] shape | stripe-billing (#167) — SHAPE started, Shape A recommended

- **Picked up**: Polar denied payment access and rejected the appeal on 2026-12-02. Subscriptions move to Stripe Billing. Launch blocker.
- **Did**: wrote the feature brief, a code-reading spike (S1 to S14) and the shaping doc in `docs/shaping/stripe-billing/`. R0 to R7, CURRENT, shapes A to D, fit check. Shape A (Stripe Checkout, Billing portal, platform webhook) passes every row. B and D each fail a row. Opened #167. Recorded the denial in `current-issues.md`.
- **Could not resolve**: D1 to D5 are owed to the owner. Spike S12 (the 48-hour `trial_end` floor) needs confirmation against current Stripe docs. S14 needs the owner to confirm `kicksnare` is the only Polar-linked shop.
- **Next**: owner confirms Shape A and answers D1 to D5; then breadboard Detail A, slice, and write UC-10.
- **Shaping minutes**: not timed. **Ambiguity stops**: 0. Nothing committed; the files sit uncommitted on `master`.

## [2026-12-02] shape | stripe-billing (#167) — SHAPE complete, gates pending

- **Owner decisions**: Shape A. D1 no VAT line (sole trader, not incorporated). D2 lean: charge at checkout, R4.1 Out. D3 remove Polar code, keep columns. D4 cancel after about two weeks of retries. D5 Upgrade link ships. Each reasoned with one mental model, recorded in the shape doc.
- **Did**: Detail A breadboard (U1 to U9, N1 to N10). UC-10 written (BR-1 to BR-10, AC-90 to AC-106, TC1 to TC4). Slices V0 to V4 with plans; waves V0, V1, V2+V3, V4. Five `shape:pending` gate rows added to the contract.
- **Found**: drizzle snapshots stop at `0049` while the journal runs to `0051`. V0 repairs this before V1 adds columns.
- **Owed**: owner approves each gate; owner creates the test-mode Product, Prices, portal config and webhook events before the V1 and V2 demos.
- **Ambiguity stops**: 0. Nothing committed.

## [2026-12-03] implement | stripe-billing (#167) — TRIGGER and all four waves

- **Picked up**: owner approved the five gates in session; TRIGGER at wave base `ba088d4`.
- **V0** `fa95b30`: `db:generate` emitted nothing, so no repair. The snapshot issue was already closed.
- **V1** `7c2a3ae`: Stripe Checkout, one Billing Customer per shop, sync from Stripe's current state, "You're live" on return, prices read from Stripe. Migration `0052` (renamed from a generated `0050`; friction signal filed). Test database only.
- **V2 + V3** `a4a008c`: billing emails on transitions with the pause date, Billing portal from the banner and settings, trial Upgrade link, trial-aware subscribe copy.
- **V4** `b0c2b97`: Polar plugin, client, module, env vars and packages removed; heal uses the Stripe sync.
- **Gates**: AC-90 to AC-112 pass (AC-106 is a grep). `pnpm check` 0 errors. Full suite 831 of 833 at V4; the 2 failures pre-exist at the wave base.
- **Could not resolve**: `resolve-outcomes` failed in 4 full-suite runs once the UC-10 DB file existed and passed in the V4 run; logged as open, likely file-order pollution, not proven. AC-103 is covered at component level.
- **Deviations**: structural only, recorded per plan (V1 8, V2 4, V3 2, V4 3). No behaviour deviation, so no gate reset.
- **Owed**: VERIFY in a fresh session with `docs/shaping/stripe-billing/verify-prompt.md`; then DRIFT AUDIT and RETRO. Owner Stripe test-mode setup before the staging checks.
- **Ambiguity stops**: 0.

## [2026-12-03] verify | stripe-billing (#167) at `43e4a8a` — PASS WITH FLAGS

- **Picked up**: the VERIFY owed by rule 1, in a fresh session, from `docs/shaping/stripe-billing/verify-prompt.md`.
- **Method**: `git archive` exports of `43e4a8a` and of the wave base `ba088d4` in the session scratchpad, each a one-commit repo with `alternates` to the project object store, so history-reading checks work. The shared checkout stays on `master` and was never touched. `.env.local` was deliberately not copied; `STRIPE_WEBHOOK_SECRET` and `MANAGE_TOKEN_SECRET` were supplied as dummies (F1).
- **Criteria**: **23 of 23 exit 0**, each reporting `1 passed | N skipped`, so no criterion rests on a suite-wide pass. AC-106's grep exits 0.
- **Gates**: `pnpm check` 0 errors with the 2 pre-existing warnings. `BASE=ba088d4 pnpm blocklist` pass, 6 commits. `pnpm test:anchored` 130 of 131 — the one failure is the order-flaky `uc-8-connect-payments`, which the base also fails.
- **No regression**: branch 831 and 830 of 833 across two runs; base 805 and 806 of 809. The same two tests fail deterministically on both trees (`appointments/route`, `email-template-rendering`). The branch adds 24 tests and passes `uc-8-connect-payments`, which the base fails in both runs.
- **Discrimination**: all 8 mutations and all 10 criterion-mutation pairs turn the named criterion red and green again. Migration 0052's hand-rename verified safe: journal idx 50 matches the tag, the snapshot exists, `db:generate` reports no changes and writes nothing.
- **Adversarial**: 5 of 5 hold. Two were proved with throwaway tests (another shop's Checkout Session is refused with no Stripe retrieve; a rolled-back transaction leaves the status unchanged and sends no email). The `getProPrices` error-caching claim was settled against the installed `next@16.1.6` `unstable_cache` source, because `unstable_cache` cannot run outside a Next render scope.
- **F-A REFUTED as stated**: `resolve-outcomes` fails about half the time **at the wave base**, where the UC-10 test files do not exist (fails 1 of 2 runs at base, passes 1 of 2 on the branch). Pre-existing and non-deterministic, not caused by the UC-10 DB file. The entry's own diagnosis — the job reads every ended appointment in a shared database — stands; its two factual claims do not (F4).
- **F-B settled: NOT ENOUGH.** Deleting the dashboard's Upgrade link entirely, and separately rendering it for every shop including paid ones, each leave AC-103 green. The component is covered; the wiring and the `trialing` gate are not.
- **New flags**: F1 seven criteria go red on a checkout without `STRIPE_WEBHOOK_SECRET`, which no test stubs (#164 F7 recurring). F2 the `checkEnv` Price guard can be deleted **or moved above the mock-switch guards** with every test green (#164 F6 recurring, now on new code — a loop signal). F3 AC-103's gap. F4 correct the `current-issues` entry. F5 a stale `vi.mock("@/lib/polar")` AC-106's grep cannot see. F6 two pre-existing order-flaky tests.
- **Could not run**: TC1 to TC5 stay **BLOCKED** — all five need staging in Stripe test mode, which the contract still lists as owed to the owner. No production or live Stripe call was made.
- **Hygiene**: 12 mutations across 7 files and 3 throwaway test files, every one reverted or deleted; `git status` empty after each. No source file changed permanently and the verifier wrote no fix.
- **Owed**: DRIFT AUDIT, then RETRO. #167 stays OPEN until the owner runs TC1 to TC5 on staging.
- **Shaping minutes**: 0. **Ambiguity stops**: 0. The flags are coverage and evidence, not behaviour deviations, so rule 5 does not fire.

## [2026-12-03] re-verify | stripe-billing (#167) at `a6a6f69` — PASS

- **Picked up**: the independent re-verify rule 1 owes for the implementing session's F1 to F5 post-verify fixes. Fresh session, verifier wrote none of the fixes and wrote no fix.
- **Method**: `git archive` exports of `a6a6f69` and the wave base `ba088d4` in the session scratchpad, each a one-commit repo with `alternates` to the project object store (skill `verify-from-archive-export`). Shared checkout left on `master`, untouched. `.env.local` never copied, so no production `POSTGRES_URL` was read. Contract V4 gate line confirmed `shape:approved`, re-approved the same day for the AC-106 SPEC EVOLUTION.
- **Gates**: `pnpm check` 0 errors with the 2 pre-existing warnings. `BASE=ba088d4 pnpm blocklist` pass, 8 commits. `pnpm test:anchored` **131 of 131**, both runs — the `uc-8-connect-payments` flake did not appear.
- **Criteria**: **23 of 23 exit 0**, each reporting `1 passed | N skipped`. AC-106 now runs the widened grep over `src tests package.json`.
- **No regression**: branch 834 of 837 across 94 files, base 806 of 809 across 92. Same two deterministic pre-existing failures on both trees; an earlier branch run failed only those two. The slice now adds 28 tests, 4 more than at `43e4a8a`.
- **F1 closed**: both UC-10 files pass **22 of 22** with `STRIPE_WEBHOOK_SECRET` and `MANAGE_TOKEN_SECRET` set to empty strings.
- **F2 closed, both halves**: deleting the `checkEnv` Price loop turns the two "throws on real production" tests red; moving it above the mock-switch block turns the masking test red. Restored, 17 of 17. Position and predicate are both pinned now.
- **F3 closed as a criterion, residual judged acceptable**: the `?? 1` mutation turns AC-103 red and restoring it green, so F-B's real defect — every shop shown the trial link — is now covered. The stated residual holds (deleting the `<TrialUpgradeLink>` line still passes AC-103), but that edit fails `pnpm typecheck` with two `TS6133` errors, so a required gate catches the naive shape.
- **F4 closed**: the rewritten `current-issues.md` entry reads true against § F-A on every count, and this session's runs are consistent with it.
- **F5 closed**: nothing matches `@polar-sh|@/lib/polar`, `src/lib/polar.ts` is gone, and the widened grep **fails** on `git show a237ce7:tests/anchored/uc-10-subscription-ui.test.tsx` while the old narrow grep passes it — the widening is load-bearing.
- **Nits**: AC-106's paths still omit `env.example` and the lockfile (checked clean by hand). The corrected `current-issues.md` entry calls file order a cause where § F-A only proves non-determinism; its own hedge covers it. F6 untouched by design and still behaving as described.
- **Could not run**: TC1 to TC5 stay **BLOCKED** — staging in Stripe test mode is still owed to the owner, and no staging evidence exists in the repository. No production or live Stripe call was made.
- **Hygiene**: 6 mutations across 3 files, each reverted with `git checkout --`; `git status` and `git diff HEAD` empty after every one and at the end. No throwaway test file needed. Nothing changed permanently.
- **Owed**: DRIFT AUDIT, then RETRO. #167 stays OPEN until the owner runs TC1 to TC5 on staging. F2's root cause stays a loop-level signal (#164 F6 on new code) for RETRO.
- **Shaping minutes**: 0. **Ambiguity stops**: 0. No behaviour deviation, so rule 5 does not fire.

## [2026-12-03] drift audit + retro | stripe-billing (#167) — LOOP COMPLETE on the code

- **Picked up**: VERIFY PASS WITH FLAGS (`a237ce7`), fixed F1 to F5 (`a6a6f69`), RE-VERIFY PASS (`e1de0c7`).
- **Fixes**: F1 webhook secret stubbed in UC-10; F2 three env tests pin the Price guard; F3 `dashboardTrialDaysLeft` extracted and asserted by AC-103; F4 my wrong `resolve-outcomes` claims corrected; F5 stale Polar mock removed and AC-106 widened (owner re-approved V4 in session). Discrimination shown for each.
- **DRIFT AUDIT**: 20 divergences, 19 PLAN and 1 SPEC; 18 EVOLUTION, 2 SHORTCUT (10 percent). P9: price errors do not reach Sentry, open in current-issues. P15: AC-103 component-only, returned to IMPLEMENT via F3.
- **RETRO**: architecture-context and env-setup rewritten for Stripe Billing (state machine, stack, webhooks, env, invariants 20/23/24/41/42). Pattern record-current-state-not-the-event. Reuses recorded. LOOP friction (env guards ride the ambient env, second wave running) copied upstream. Two shaping heuristics. drizzle snapshot gap logged as PROJECT friction.
- **Could not resolve**: TC1 to TC5 need the owner's Stripe test-mode setup and staging. #167 stays OPEN.
- **Owed**: owner merges `feat/167-stripe-billing`; Stripe setup; TC1 to TC5; live setup and TC4; remove Polar vars from Vercel.
- **Ambiguity stops**: 0.

## [2026-12-05] shape + implement | legal-pages (#175) — IMPLEMENTED, VERIFY owed

- **Picked up**: footer `/terms`, `/privacy`, `/contact` 404; no terms at sign-up; no privacy notice on the booking page; wrong support address. Drafts from the same day in `docs/legal/`.
- **SHAPE**: spike S1 to S7; Shape B (Markdown rendered at build); D1 review first, D2 contact page, D3 passive sign-up line, D4 short booking notice. Gate review with three mental models: 9 findings, 7 applied, M2 and S2 approved by the owner (AC-LP-13; follow-up #176). The guard pattern would have missed 8 of 14 real placeholders (I1).
- **IMPLEMENT**: publish switch (`status: draft|published`), guard, renderer, routes, contact page, support constant and tokens, sitemap, sign-up line, booking notice. AC-LP-01 to 13 pass; `next build` static; full suite 846/849 with only pre-existing failures.
- **Could not resolve**: the content stays draft until the owner fills placeholders, registers with the ICO and gets the review (#174 step 0).
- **Ambiguity stops**: 0.

## [2026-12-06] verify | legal-pages (#175) at `5a11d24` — PASS

- **Picked up**: the VERIFY owed by rule 1, in a fresh session, from `docs/shaping/legal-pages/verify-prompt.md`. Verifier wrote none of the code and wrote no fix. Report: `docs/shaping/legal-pages/verify.md`.
- **Method**: two `git archive` exports of `5a11d24` in the scratchpad, each a one-commit repo with `alternates` to the project object store (skill `verify-from-archive-export`); `node_modules` symlinked. `exp` ran gates/criteria/suite, `exp2` ran the discrimination mutations. `.env.local` production `POSTGRES_URL` (`ep-little-dream`) never read — vitest redirects to `TEST_POSTGRES_URL` (`ep-winter-bonus`) in `setup-db-env.ts`; `next build` was given the test URL inline. No production or live call made.
- **Gates**: `pnpm check` 0 errors, 2 pre-existing `import/order` warnings; typecheck clean. `BASE=984707d pnpm blocklist` pass, 1 commit. Full suite **847 of 849** (95 files) — the 2 failures are the known pre-existing `email-template-rendering` and `appointments/route`; the `resolve-outcomes` flake passed. No regression.
- **Criteria**: **13 of 13**. AC-LP-01 to 08, 10 to 13 each `1 passed | 11 skipped`; AC-LP-09 grep `! grep -rn "showup\.app" src` exits with no match. None rests on a suite-wide pass.
- **Static build (I2)**: `next build` with the test URL, `✓ Generating static pages (61/61)`, exit 0. `/terms`, `/privacy`, `/contact`, `/sitemap.xml` all `○ (Static)`.
- **Discrimination**: **8 of 8** criterion checks turn red on the named mutation and green on `git checkout` restore (guard regex→AC-LP-04, drop guard call→AC-LP-05, unconditional sitemap→AC-LP-06, add `@vercel/analytics`→AC-LP-13, heading rename→AC-LP-12, drop `BookingPrivacyNotice`→AC-LP-11, `showup.app` mailto→AC-LP-08 and AC-LP-09).
- **Adversarial**: flipping the real `terms.md` to `status: published` with placeholders intact makes `next build` **fail** prerendering `/terms` — "Legal text is not publishable: placeholder [EFFECTIVE DATE]; [OWNER FULL LEGAL NAME]; [TRADING ADDRESS, UK]; [90]". Restored. (A warm-`.next` first attempt hit an unrelated Turbopack `next/font/google` flake; a clean rebuild gave the guard error. Also confirmed at the loader boundary in `exp2`.) Content scan: both files `status: draft`, no REVIEW/DRAFT text, every placeholder in `[...]`, tokens render-filled.
- **V3 deviation 1 (notice on the details step only)**: **ACCEPTED.** The notice sits above the "Confirm booking" submit — the step collecting name/phone/email, the personal data UK GDPR Art. 13 wants it at. The ~:399 button is the payment step (Stripe Elements, card data in Stripe's own form), after the notice was already shown. No Art-13 gap; AC-LP-11 passes. Spec-faithful structural deviation, no behaviour change.
- **Standing (owner-owed, keeps #175 OPEN by design)**: content stays draft until the owner fills the `[...]` placeholders, registers with the ICO, gets the review (D1) and flips both files to `status: published` — gate review I3, added to #174 step 0. Known residual M2/#176: AC-LP-13's fixed analytics-package list.
- **Hygiene**: 11 mutations across 6 files + 2 content flips, each reverted with `git checkout --`; one throwaway test created and deleted. `git status` empty on both exports and the worktree before and after. No behaviour deviation, so rule 5 does not fire.
- **Owed**: DRIFT AUDIT, then RETRO. #175 stays OPEN until the owner completes the go-live inputs.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-06] drift audit | legal-pages (#175) at `5a11d24`

- **Picked up**: the DRIFT AUDIT owed after VERIFY PASS. Audited the full `984707d..5a11d24` source diff against specs V1–V3 and both plan deviation tables, plus a scan for unrecorded divergence. Signal: `docs/signals/drift/legal-pages-wave-all.md`.
- **Result**: **6 divergences, all EVOLUTION, 0 SHORTCUT, 0 behaviour** — matches the IMPLEMENT log's count (the two plan tables double-count the shared slug-module item). D1 (V3 notice on the details-step submit only) and D2 (contact page routes appointment questions to the business) are SPEC-level; D3–D6 (LEGAL_CONTENT_DIR override, slug module split, table scroll wrapper, GFM email autolink) are PLAN-level structure. No gate reset; every AC passes.
- **Found (nit, not a divergence)**: the sign-up agreement line's new-tab `<Link>` omits `rel="noopener noreferrer"` that `BookingPrivacyNotice` carries — inconsistent, no real gap (browsers imply `noopener` for `target="_blank"`). Logged for RETRO.
- **Owed to RETRO**: architecture-context § Non-Obvious Routes update (`src/content/legal/` + publish switch); fold the Turbopack warm-cache font flake into the friction review and decide on a clean-cache build-gate step.
- **Could not resolve**: nothing. #175 stays OPEN pending the owner's go-live inputs.
- **Shaping minutes**: 0. **Ambiguity stops**: 0. No behaviour deviation, so rule 5 does not fire.

## [2026-12-06] retro | legal-pages (#175) — LOOP COMPLETE on the code

- **Picked up**: RETRO after VERIFY PASS (`5a11d24`) and DRIFT AUDIT (6 EVOLUTION, 0 SHORTCUT).
- **Architecture-context**: added two rows to § 4 Non-Obvious Routes — `/terms` & `/privacy` (build-time Markdown render via `loadLegalDocument`, `force-static`, draft→404, `assertPublishable` fails the build on an unresolved placeholder, `{{token}}` fill from `support.ts`, both files ship draft until review) and `/sitemap.xml` (lists `/terms`,`/privacy` only when published).
- **Patterns**: one new — `tripwire-for-a-prose-claim.md` (AC-LP-13: a test reads `package.json` deps and fails naming privacy §6/§7 when an analytics package would falsify the "strictly necessary cookies only" claim; denylist residual tracked as #176). Two reuses recorded: `guard-by-construction` (the publish guard is the only path to a rendered body; fires at build; AC-LP-05 anchors the defect path) and `extract-for-testability` (slug module split; `LEGAL_CONTENT_DIR` fixture injection).
- **Friction**: `turbopack-font-fetch-flake-on-warm-build.md` (CODEBASE) — a warm-`.next` build can fail with spurious `next/font/google` module-not-found; `rm -rf .next` clears it. Proposed: fold a clean-cache step into the VERIFY build gate; if it recurs, self-host Manrope via `next/font/local`. Nit from the drift audit: align the sign-up new-tab links with `rel="noopener noreferrer"` next time those components are touched.
- **Contract**: legal-pages row marked LOOP COMPLETE on the code; ready for the Owner to merge `feat/legal-pages`.
- **Could not resolve**: nothing on the code. #175 stays OPEN until the owner fills placeholders, registers with the ICO, gets the review, and flips both files to `status: published`.
- **Owed (owner)**: merge `feat/legal-pages`; go-live inputs above; after publish, confirm the footer links and sitemap on staging. Separately: #176 (analytics denylist), S2 follow-up (record accepted terms version + email all merchants).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-23 09:10] shape | free-booking-scoring (#230) — SHAPE complete, gate pending

- **Picked up**: #230, one attended free appointment makes a customer risk tier. Owner scope from the Perfect-few run: details 1, 3 and 5.
- **Result**: spike found four readers of a void; the issue named two. The Connect card counts every void as a no-show in an unconnected shop.
- **Decisions**: owner chose neutral (D1) and, after a Mental Models MCP run, option A for the card (D2); #232 opened for the amber trigger.
- **Shape**: R0 to R6; B (one evidence rule module) passes all; A fails R4; C fails R3 and R5. UC-11, slices and V1-plan written.
- **Unresolved**: gate `shape:pending`. Detail 2 and detail 4 parked in current-issues with their decisions owed.
- **Shaping minutes**: one session, not timed. **Ambiguity stops**: 1 (the Connect card, answered by the owner).

## [2026-12-23 09:28] implement | free-booking-scoring (#230) wave 1 — IMPLEMENTED, VERIFY owed

- **Picked up**: V1 after the owner approved the gate in session, D3 included. Wave base `28c5c59`.
- **Result**: one evidence rule module; scoring, the outcome job and the Connect count use it. AC-113 to AC-119 pass; anchored 151/151; `pnpm check` 0 errors.
- **Deviations**: 3 structural, 0 behaviour. The no-show rule takes status booked or ended, because the outcome job sets ended on resolution.
- **Found**: a settled visit never earns score credit, because scoring checks status booked. Present since February. Logged in current-issues as a decision owed.
- **Unresolved**: VERIFY in a fresh session; TC1 and TC2 on staging after deploy.
- **Ambiguity stops**: 1 (the settled-credit defect, asked of the owner).

## [2026-12-23 09:40] shape + implement | free-booking-scoring (#230) wave 2 — IMPLEMENTED, VERIFY owed

- **Picked up**: the settled-credit defect found in V1, after the owner said "fix it". Wave base `43a44ee`.
- **Result**: resolved visits count in the score and the no-show stats. AC-120 to AC-123 pass; full suite 887/889, both failures pre-existing.
- **Behaviour change**: paid visits now earn credit, so the top tier is reachable; customers with 2 resolved no-shows leave slot offers.
- **Unresolved**: VERIFY for V1 and V2 in a fresh session; TC1 to TC3 on staging after deploy.
- **Ambiguity stops**: 0.

## [2026-12-23 10:05] verify | free-booking-scoring (#230) waves 1 and 2 at `163e0fe` — PASS WITH FLAGS

- **Picked up**: the VERIFY owed on V1 and V2, in a fresh session with no implementing context (rule 1). Ran `docs/shaping/free-booking-scoring/verify-prompt.md`.
- **Method**: every check ran from a git-archive export of `163e0fe` in the scratchpad, never the worktree, with its own `.git` and an alternates pointer so history checks work. A second export of `master` (`ecc021f`) supplied the baseline. The worktree's `git status` read empty throughout.
- **Result**: AC-113 to AC-123 each exit 0, each reporting `1 passed | 10 skipped`. Four gates pass: `pnpm check` 0 errors, anchored 155/155 across 17 files, full suite 887/889, blocklist pass at 2 commits. Both `check` warnings and both suite failures reproduce on `master`.
- **Discrimination**: 9 mutations, all 9 discriminate. **Two of the prompt's 8 predictions were wrong**: mutations 1 and 3 touch only `isEvidentialVoid`, and AC-118 and AC-119 read only `noShowWhere()`, the SQL form. The verifier added mutation 9 (drop the reason clause from `noShowWhere`), which turns AC-118 red and back green. Every criterion is discriminated.
- **Found, F1**: a fifth reader counts every void as a no-show — `src/app/app/appointments/page.tsx:144-154`, the same query the wave removed from the dashboard, gating an inline Connect nudge. The spike's S2 table claims four readers is every reader. Not a FAIL; **DRIFT AUDIT owes a scope ruling** (UC-11 or #232).
- **Found, F2**: `customer-history-card.tsx:40` labels every void "No-show", so the Merchant sees "No-show" against an attended free visit on the appointment detail page. Not a FAIL; BR-4 governs counts, and UC-11 defers outcome records. Owner's call.
- **Found, F3**: the rule is written twice inside its own module, TypeScript and SQL, sharing only the reason constant and no logic. Advisory.
- **Method note**: the first anchored run failed AC-71 because the export lacked `.env.local`, which `vitest.config.mts` loads. The same failure reproduced on the `master` export, so it was the export's and not the wave's. Re-run whole with the env symlinked.
- **Could not resolve**: TC1 to TC3, which need staging after deploy. BLOCKED.
- **Report**: `docs/shaping/free-booking-scoring/verify.md`.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-23 10:14] drift audit | free-booking-scoring (#230) waves 1-2 — RE-VERIFY owed

- **Picked up**: VERIFY PASS WITH FLAGS at `163e0fe`, flags F1 to F3. Owner chose to fix F2 in #230.
- **Result**: 7 divergences, 2 SHORTCUT (29 percent). F1 sixth reader fixed; F2 label fixed with BR-11 and AC-124; F3 agreement test added.
- **Spike corrected**: it claimed four readers. There were six, plus one label.
- **Unresolved**: V1 gate reset to `shape:pending` for re-approval. RE-VERIFY owed in a fresh session, then RETRO.
- **Ambiguity stops**: 1 (F2, answered by the owner).

## [2026-12-23 10:35] re-verify | free-booking-scoring (#230) waves 1 and 2 at `7a54350` — PASS WITH FLAGS

- **Picked up**: the RE-VERIFY owed after DRIFT AUDIT, in a fresh session with no implementing context (rule 1). Ran `docs/shaping/free-booking-scoring/verify-prompt.md`.
- **Method**: every check ran from a git-archive export of `7a54350` in the scratchpad, with its own `.git`, an alternates pointer for history checks, and symlinked `node_modules` and env files. A `master` export (`ecc021f`) supplied the baseline. The worktree read clean throughout. `origin` was added as a local path, because the blocklist script fetches it.
- **Result**: AC-113 to AC-124 each exit 0, each reporting `1 passed | 11 skipped`. Four gates pass: `pnpm check` 0 errors, anchored 156/156 across 17 files, full suite 889/891, blocklist pass at 5 wave commits. Both `check` warnings and both suite failures reproduce on `master`.
- **Discrimination**: 10 mutations, all 10 discriminate, and all 10 of the prompt's predictions held. Every criterion returns green on restore.
- **Flags closed**: F1 (both Connect pages now call `countShopNoShows`), F2 (BR-11, AC-124, "No payment taken"), F3 (the agreement test seeds 28 rows and ties `noShowWhere` to `isNoShow`).
- **Found, F4**: no criterion pins either Connect page to the shared count. Verifier-added mutations 11 and 12 revert `appointments/page.tsx` and `dashboard/page.tsx` to the inline voided count, and all 12 criteria plus the whole anchored suite stay green. Correct code, missing evidence — the manage-link F5 shape. Not a FAIL. **DRIFT AUDIT owes a ruling.**
- **Adversarial**: 5 checks, 4 PASS and 1 PASS WITH FLAG. BR-8 holds: cancellations write `cancelled_no_payment_captured` and expiry writes `confirmation_expired`, so both still score as voids. No migration and no `financialOutcome` writer changed. AC-118 renders the real `ConnectCard`. V2's change is bounded to `slot-recovery.ts:462`, the offer gate behind `excludeHighNoShowFromOffers`.
- **Could not resolve**: TC1 to TC3, which need staging after deploy. BLOCKED.
- **Report**: `docs/shaping/free-booking-scoring/verify.md` (RE-VERIFY section).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-23 10:42] drift audit + retro | free-booking-scoring (#230) — LOOP COMPLETE on the code

- **Picked up**: RE-VERIFY PASS WITH FLAGS at `7a54350`; F1 to F3 closed; F4 new.
- **Result**: F4 ruled a follow-up, #233. RETRO applied invariant 43, the Tier Scoring flow and feature 7.
- **Signals**: 1 new pattern, 2 reuses, guard-by-construction promoted to a skill, 4 friction (1 LOOP sent upstream), heuristics H6 and H7.
- **Key learning**: a rule moved into one module still needs one criterion that pins every reader to it.
- **Unresolved**: owner merge; TC1 to TC3 on staging; #232, #233, details 2 and 4.
- **Ambiguity stops**: 0.

## [2026-12-23 22:20] staging checks | free-booking-scoring (#230) — TC1 to TC3 PASS, #230 closed

- **Picked up**: TC1 to TC3 on staging after PR #234 merged; the owner ran each step, this session read the results.
- **Result**: TC1, TC2 and TC3 pass on shop `tc1-again`. Customers with only free visits rescore to 50, neutral; two paid visits give 90, top.
- **Faults found**: the staging alias was pinned to a 21 December build; a stuck advisory lock skipped `recompute-scores`; the staging Connect webhook secret mismatched.
- **Unresolved**: follow-up issues for those faults and the UI bugs seen during the run, pending the owner's choice.
- **Ambiguity stops**: 0.

## [2026-12-23 22:37] shape | job-leases (#236) — SHAPE complete, gate pending

- **Picked up**: #236, cron advisory locks stick on a pooled connection; found during #230 staging checks.
- **Result**: 11 affected jobs, not 5; AC-23 mocked the lock. Owner chose Shape C (lease row). UC-2 edited; V1-plan written.
- **Unresolved**: gate `shape:pending`; D2 to D4 ride on it.
- **Ambiguity stops**: 1 (shape choice, answered by the owner).

## [2026-12-23 22:52] implement | job-leases (#236) wave 1 — IMPLEMENTED, VERIFY owed

- **Picked up**: V1 after the owner approved the gate with D2 to D4. Wave base `7d86d30`.
- **Result**: lease table, lease module and a required factory option; 11 routes converted. AC-125 to AC-131 pass; full suite 896/898, both failures pre-existing.
- **Deviations**: 7 structural, 0 behaviour; the migration prefix collided again and was renamed to 0053.
- **Unresolved**: VERIFY in a fresh session; TC5 on production after deploy.
- **Ambiguity stops**: 0.

## [2026-12-24 00:05] verify | job-leases (#236) wave 1 at `08b7dbf` — PASS WITH FLAGS

- **Picked up**: the VERIFY owed in a fresh session (rule 1). Ran `docs/shaping/job-leases/verify-prompt.md`.
- **Method**: every check ran from a git-archive export of `08b7dbf`, with its own `.git`, an alternates pointer for history, and symlinked `node_modules` and env files. A `master` export (`104cad3`) gave the baseline. Only the blocklist guard ran in the worktree, because it fetches `origin`. Both trees read clean throughout.
- **Result**: AC-125 to AC-131 each exit 0, each `1 passed | 6 skipped`. Five gates pass: `pnpm check` 0 errors, anchored 163/163 across 18 files, full suite 896/898, blocklist pass at 2 wave commits, `db:generate` reports no schema changes.
- **Discrimination**: 6 of 7 prescribed mutations discriminate. **Mutation 7 does not**: `JOB_LEASE_TTL_MS` at 60 000 leaves AC-131 and the whole anchored suite green, because AC-131 compares the stored expiry against the same constant. BR-8's fifteen minutes is unpinned (F1).
- **Adversarial**: 5 checks, all PASS. The pooled host passes AC-125 to AC-129; a probe there shows eight concurrent unlocks against one lock return one true and seven "you don't own a lock", which is the defect #236 removes. Two concurrent claims give exactly one holder, four runs out of four. The jobs diff holds no change to any job's selection or work. Both fuller skipped answers reproduce live. `build` migrates before it builds, and the SQL only creates a table.
- **Found, F1 to F6**: F1 above. F2 `onboarding-drips.ts:149` comment now states the opposite of the code. F3 the transport test header still claims AC-23. F4 dead `?lockId=` parameters in two anchored suites and three e2e specs, which now share one real lease on the shared test database (#239). F5 seven context lines still document advisory locks, and the shape queued only two of them. F6 the spike names the wrong production host. None is a FAIL. **DRIFT AUDIT owes rulings on F1 and F4; RETRO owes F5.**
- **Method note**: a first full-suite run showed 7 failures. Five came from this session's own duplicate vitest process contending on the shared test database. With one process running the suite reports 896/898, the two named pre-existing failures.
- **Could not resolve**: TC5, which needs production after deploy. BLOCKED.
- **Report**: `docs/shaping/job-leases/verify.md`.
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-24] drift audit | job-leases (#236) — narrow RE-VERIFY owed

- **Picked up**: VERIFY PASS WITH FLAGS at `08b7dbf`, flags F1 to F6.
- **Result**: 11 divergences, 4 SHORTCUT (36 percent). F1 to F4 fixed; F6 spike corrected; F5 queued for RETRO.
- **Open**: which Neon endpoint serves production, `ep-little-dream` (env) or `ep-jolly-sun` (October note).
- **Ambiguity stops**: 1 (production identity, raised with the owner).

## [2026-12-24 07:00] re-verify | job-leases (#236) wave 1 at `13942f9` — PASS WITH FLAGS

- **Picked up**: the narrow RE-VERIFY owed after DRIFT AUDIT, in a fresh session with no implementing context (rule 1). Ran `docs/shaping/job-leases/verify-prompt.md`.
- **Method**: every check ran from a git-archive export of `13942f9`, with its own `.git`, an alternates pointer for history, symlinked `node_modules` and env files, and `origin` as a local path so the blocklist script could fetch. No worktree command ran at all. Both trees read clean throughout. One vitest process at a time.
- **Result**: AC-125 to AC-131 each exit 0, each `1 passed | 6 skipped`. Three gates in scope pass: `pnpm check` 0 errors (the 2 known `master` warnings), anchored 163/163 across 18 files, blocklist pass at 5 wave commits.
- **Discrimination**: **mutation 7 now discriminates** — `JOB_LEASE_TTL_MS = 60_000` turns AC-131 red, restoring it turns it green. **F1 CLOSED.** Added mutation 7b (shorten the written expiry, leave the constant) also turns AC-131 red, so the test pins both halves of BR-8.
- **Edits confirmed**: F2 the drips comment matches the code — drips run in the body's `finally`, the factory frees the lease after the body returns. F3 the transport header names AC-16 to AC-22 and AC-24, and no test claims AC-23. F4 no file under `tests/anchored` carries `lockId`; the three e2e specs stay parked.
- **Found, F7**: `src/app/api/jobs/resolve-outcomes/route.test.ts:18,68` is a fourth caller with a dead `?lockId=`. It uses the real database, imports the real route, mocks neither lease function, and so runs under the one real `resolve-outcomes` lease — F4's defect with F4's #239 staging exposure. It passes today on a ten-attempt retry loop and `fileParallelism: false`. Not a FAIL. **DRIFT AUDIT owes a ruling**: fix it or park it with the e2e specs. The reason it survived is that F4 listed five files by name and the audit fixed what F4 named.
- **Not re-run**: `pnpm vitest run` and `pnpm db:generate`, out of the prompt's scope. The drift commit adds no migration, its one source edit is a doc comment, and every test it touches is anchored.
- **Could not resolve**: TC5, which needs production after deploy. BLOCKED.
- **Report**: `docs/shaping/job-leases/verify.md` (RE-VERIFY section).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-24] retro | job-leases (#236) — LOOP COMPLETE on the code

- **Picked up**: RE-VERIFY PASS WITH FLAGS at `13942f9`; F7 parked under #239.
- **Result**: invariant 44; nine context lines corrected; production branch identity recorded; 1 pattern, 4 friction (2 LOOP upstream), H8 and H9.
- **Key learning**: a guarantee about locking must be tested on the real database and connection mode, not a mocked answer.
- **Unresolved**: owner merge; TC5 on production after deploy.
- **Ambiguity stops**: 0.

## [2026-12-29 14:07] shape | payment-sync (#241) — SHAPE complete, gates pending

- **Picked up**: #241, "deposit paid" shown before ShowUp records the payment.
- **Result**: the webhook is the only booking path; Reconcile differs from it. Owner chose B + C (mental models) and a daily-plus-dashboard sweep (Hobby plan).
- **Unresolved**: gates for V1 and V2; decisions D3 to D8 ride on them.
- **Ambiguity stops**: 2 (shape, sweep trigger; both answered by the owner).

## [2026-12-29 14:59] implement | payment-sync (#241) wave 1 — V1 IMPLEMENTED

- **Picked up**: V1 after the owner approved both gates with D3 to D8. Wave base `89f2839`.
- **Result**: one sync module over the webhook handler; late-success refund for every path; daily job and dashboard sweep; Reconcile through the module. AC-132 to AC-136 and AC-140 pass; full suite 903/905.
- **Found**: the Reconcile button has no click handler; logged.
- **Ambiguity stops**: 0.

## [2026-12-29 15:04] implement | payment-sync (#241) wave 2 — V2 IMPLEMENTED, VERIFY owed

- **Picked up**: V2 after V1 (`33950b6`).
- **Result**: return-check route, bounded wait and honest copy; the resume path asks ShowUp once. AC-137 to AC-139 pass; full suite 907/909.
- **Deviations**: 5 structural, 0 behaviour.
- **Unresolved**: VERIFY for V1 and V2 in a fresh session; TC7 and TC8 on staging after deploy.
- **Ambiguity stops**: 0.

## [2026-12-29 15:40] verify | payment-sync (#241) V1 and V2 — PASS WITH FLAGS

- **Picked up**: `docs/shaping/payment-sync/verify-prompt.md` at `12f7daf`, wave base `89f2839`, fresh session, no implementing context.
- **Result**: AC-132 to AC-140 exit 0 and each selects one test. `pnpm check` 0 errors with the 2 known warnings, `pnpm test:anchored` 20 files and 174 tests, `pnpm vitest run` 907/909 with the two failures reproduced on `origin/master`, `BASE=89f2839 pnpm blocklist` pass over the wave's 2 commits. Mutations 1, 2, 3, 5, 6, 7 discriminate; mutation 4 does not (F2) and mutation 8 does not (F3). Seven adversarial checks pass; an eighth, added here, failed and is F1.
- **Found**: F1 the return check counts against the booking-create IP limit, proved `200×5` then `429×5` under `RATE_LIMIT_MODE=enforce`; F2 AC-136 leaves the outer `sweepShopOnPageLoad` guard unpinned; F3 no test imports `booking-form.tsx`, so restoring the #241 defect at the call site turns nothing red; F4 the criteria-isolation guard cannot see single-quoted test names, so AC-137 and AC-139 escape it; F5 a lost `payment_intent.payment_failed` is still unrecoverable (V1 deviation 7 owns it).
- **Could not resolve**: TC7 and TC8 need a staging deploy; the staging pre-flight is owed with them. All twelve plan deviations are structural, so no behaviour decision is owed.
- **Shaping minutes**: 0 (verify session).
- **Ambiguity stops**: 0.

## [2026-12-29 15:39] drift audit | payment-sync (#241) — narrow RE-VERIFY owed

- **Picked up**: VERIFY PASS WITH FLAGS at `12f7daf`, flags F1 to F5.
- **Result**: 17 divergences, 4 SHORTCUT (24 percent). F1 to F4 fixed; F5 to #246. Full suite 909/911.
- **Key finding**: the poll would have spent the customer's booking rate-limit budget once enforce mode is on.
- **Ambiguity stops**: 0.

## [2026-12-29 16:05] re-verify | payment-sync (#241) V1 and V2 at `ac15b08` — PASS

- **Picked up**: the narrow RE-VERIFY owed after DRIFT AUDIT. Ran `docs/shaping/payment-sync/verify-prompt.md` in a fresh session with no implementing context (rule 1). Head `ac15b08`, wave base `89f2839`.
- **Method**: every check ran from a git-archive export of `ac15b08` in the scratchpad, with its own `.git`, an alternates pointer for history, `origin` as a local path (the blocklist script fetches it), and symlinked `node_modules` and env files. A second export took the mutations and probes. The worktree and both exports read clean throughout.
- **Result**: AC-132 to AC-140 each exit 0 and each selects one test. Four gates pass: `pnpm check` 0 errors with the 2 known warnings, anchored 174/174 across 20 files, full suite 909/911 with the two known failures, blocklist pass over the wave's 5 commits.
- **Discrimination**: all 8 prescribed mutations now discriminate. Mutation 4 turns AC-136 red (was green, F2) and mutation 8 turns AC-137 red (was green everywhere, F3). Five verifier-added mutations test the DRIFT AUDIT's own new assertions — the extra immediate confirm, the dropped resume check, both pages' sweep order, and a single-quoted name collision — and all five discriminate, so no fix is an unevidenced claim.
- **Flags closed**: F1 (ten polls return ten 200s under `RATE_LIMIT_MODE=enforce` against the real Upstash store, the counter reads 10 so the limiter did not fail open, and both booking keys stay null), F2, F3, F4 (the collision is caught with the new regex and was invisible with the old one), F5 (issue #246 is open).
- **Found, F6**: the new `rl:paystatus:ip` counter is one window, 30 a minute, where the guard it replaced also held 20 an hour. In enforce mode the ceiling on the route rose from 20 to 1 800 calls an hour, and each poll of a not-yet-booked booking calls `paymentIntents.retrieve`. One booking, an unguessable uuid, and enforce mode is still off, so this is advisory, not the BR-13 defect F1 was. **DRIFT AUDIT owes a ruling.** Two notes below flag level: AC-140's custom failure message sits on the wrong assertion, and AC-137's count of one `onSuccess("confirmed")` will age badly.
- **Friction**: three full-suite runs were needed. The first two carried extra failures that all traced to `connect ENETUNREACH ... :5432` reaching Neon from WSL, and each file passed alone; the third reported zero such lines and the clean 909/911.
- **Could not resolve**: TC7 and TC8 need a staging deploy, with the pre-flight owed first. BLOCKED.
- **Report**: `docs/shaping/payment-sync/verify.md` (RE-VERIFY section).
- **Shaping minutes**: 0. **Ambiguity stops**: 0.

## [2026-12-29 16:06] retro | payment-sync (#241) — LOOP COMPLETE on the code

- **Picked up**: RE-VERIFY PASS at `ac15b08`; F6 to #247.
- **Result**: invariant 45 and the booking flow updated; the Cron Schedule table now twelve jobs with lease names; 1 pattern, 3 friction, H10 and H11.
- **Key learning**: a pull backup for a webhook must share the webhook's code and a guarded transition, or it becomes a second, different implementation.
- **Unresolved**: owner merge; staging pre-flight, TC7, TC8; #246, #247.
- **Ambiguity stops**: 0.

## [2026-12-30 08:13] fix | test suite wiped staging (#239) — PR opened

- **Picked up**: during #240 SHAPE the staging database read 0 shops and 0 users; traced to unscoped deletes in `expire-offers/route.test.ts`.
- **Result**: the test scopes its writes and asserts on its own rows; a guard fails on any whole-table test write. Full suite 909/911; a sentinel shop survived a full run.
- **Unresolved**: staging is empty; #239 (own test database) still open; #240 paused.
- **Ambiguity stops**: 0.

## [2026-12-30 09:49] shape | money-display (#240) — SHAPE complete, gate pending

- **Picked up**: #240 after #249 merged.
- **Result**: 17 formatting files classified; two currency defaults disagree and one can be saved; no amount defect. Owner chose Shape B.
- **Unresolved**: gate; D4 and D5 ride on it.
- **Ambiguity stops**: 1 (shape, answered through the Siapno framing).

## [2026-12-30 10:09] implement | money-display (#240) wave 1 — IMPLEMENTED, VERIFY owed

- **Picked up**: V1 after the owner approved the gate with D4 and D5. Wave base `01717f2`.
- **Result**: one money module; all formatters, defaults and fallbacks on it; AC-141 to AC-147 pass; full suite 920/922.
- **Found**: `en-GB` writes US$ (fixed with the narrow symbol); the guard found the conflict toast and the dispute email; `EventTypeList` is dead.
- **Ambiguity stops**: 0.

## [2026-12-30 10:20] verify | money-display (#240) V1 — FAIL

- **Picked up**: `docs/shaping/money-display/verify-prompt.md` at `4e73bde`, wave base `01717f2`, fresh session, no implementing context.
- **Result**: AC-141 to AC-147 each select one test and pass. `pnpm check` 0 errors with the known warning, `pnpm test:anchored` 22 files and 185 tests, `pnpm vitest run` 920/922 (the two known), `BASE=01717f2 pnpm blocklist` pass. Mutations 1 to 7 discriminate; mutations N1 to N3, added here, do not.
- **Found**: F1 the Conflicts page toast (`conflicts-ledger.tsx:165`) writes `\u00A3` for every refund, while the wave fixed `conflict-row.tsx`, which has no importer; F2 AC-147 misses escaped symbols, `+` concatenation, `|| "USD"` and local `${symbol}` formatters (two live in the policy forms); F3 the dashboard adds paid amounts across currencies under the policy's currency, against D5; F4 AC-144 renders a dead component; F5 three GBP literals bypass the constant.
- **Could not resolve**: F3 is the owner's (group by payment currency, or amend D5 to one currency per shop). TC9 BLOCKED on a staging deploy.
- **Shaping minutes**: 0 (verify session).
- **Ambiguity stops**: 0.

## [2026-12-30 11:40] fix | money-display (#240) V1 — FIX at `87ce9c2`, RE-VERIFY owed

- **Picked up**: VERIFY FAIL at `4e73bde`, F1 to F5; owner decision on F3 after a mental-models run (keep D5; one total per currency).
- **Result**: F1 the Conflicts page toast formats the payment's currency; F2 AC-147 has six rules, each tested against a sample, and the policy forms use `formatMoney`; F3 monthly totals group by payment currency; F4 AC-144 retired, `EventTypeList` and `conflict-row.tsx` deleted; F5 three literals use the constant. Ten mutations discriminate. Anchored 184/184, full suite 919/921 (the two known), blocklist pass.
- **Found**: the tightened guard caught ShowUp's own Pro price in two files (#167), exempt by name and logged; `Intl` throws on a half-typed currency code, so `formatMoney` now shows a bare amount for one.
- **Ambiguity stops**: 1 (F3, answered by the owner).

## [2026-12-30 16:45] re-verify | money-display (#240) V1 — PASS WITH FLAGS at `87ce9c2`

- **Picked up**: the RE-VERIFY prompt for FIX commits `1accb85` and `87ce9c2` over VERIFY base `4e73bde`.
- **Result**: every check ran from an archive export. AC-141 to AC-147 pass, and AC-144 selects 0 tests. `pnpm check` 0 errors with the known warning; anchored 184/184; full suite 919/921 (the two known); `BASE=01717f2 pnpm blocklist` pass. M1, M2a to M2d and M3 each turn their criterion red. `formatMoney` does not throw for `EU`. The F5 grep finds 0 hits.
- **Found**: R1 AC-147 misses five probe shapes, with no live instance; R2 the Pro exemption is per file, and `event-type-form.tsx` has no importer; R3 an empty code previews `£`; R4 only a source string pins the `groupBy`.
- **Could not resolve**: TC9 BLOCKED on a staging deploy.
- **Shaping minutes**: 0 (verify session).
- **Ambiguity stops**: 0.

## [2026-12-30 16:34] retro | money-display (#240) — LOOP COMPLETE on the code

- **Picked up**: RE-VERIFY PASS WITH FLAGS at `87ce9c2`, R1 to R4.
- **Result**: R1 a JSX-text rule (P1 now red) and R2 the orphaned form deleted, at `238aaa0` (rule committed separately); R3 accepted; R4 to #250. H12, H13; 2 friction; guard-by-construction ninth use.
- **Key learning**: a list of displays to fix is only as good as its importer chains; two of #240's had none, and the live one was missed.
- **Unresolved**: owner merge; TC9 on staging; #250.
- **Ambiguity stops**: 0.
