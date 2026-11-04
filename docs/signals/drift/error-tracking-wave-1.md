# Drift Audit — error tracking (#145, launch gate 01)

**Date**: 2026-11-01
**Feature**: unhandled server and client errors reach Sentry, fail-open, with no customer personal data.
**Verdict under audit**: V1 **VERIFY PASS WITH FLAGS** 2026-10-31/11-01; amended R6 **RE-VERIFY PASS WITH
FLAGS** 2026-11-01 (independent fresh session); TC1/TC2/TC3 **EXECUTED PASS** 2026-11-01 (owner, assisted).
**Rigor**: lightweight (two anchored behaviours, R5 and R6; no UC, no AC ids).
**Evolution/shortcut ratio**: 4 EVOLUTION, 1 SHORTCUT. **Shortcuts 20% (1 of 5).**

---

## Divergences

### D1 — Init inlined; the two config files were never created (PLAN)

- Layer: **PLAN**
- What diverged: the plan named `src/sentry.server.config.ts` and `src/sentry.edge.config.ts`, imported by
  `register()`. The implementation inlined one DSN-guarded `initSentry()` in `src/instrumentation.ts`, called
  for both the nodejs and edge runtimes. The two files do not exist.
- Classification: **EVOLUTION**
- Why: fewer files, identical behaviour. No business rule or test depends on the file layout. The guarded
  init runs the same `Sentry.init` the plan specified. Recorded in the plan's "As built" at IMPLEMENT.

### D2 — `instrumentation.test.ts` left untouched (PLAN)

- Layer: **PLAN**
- What diverged: the plan said to mock `./sentry.server.config` in the boot test so `register()` under test
  would not pull the real SDK. With the config file gone (D1) and the init DSN-guarded, the existing boot
  tests pass unchanged: no DSN means no `Sentry.init`, so the SDK import has no side effect.
- Classification: **EVOLUTION**
- Why: the plan's instruction became inapplicable, and no asserted behaviour was dropped. The anchored R5
  test pins the fail-open boot directly, so coverage did not fall.

### D3 — v11 API reconciliation (PLAN)

- Layer: **PLAN**
- What diverged: the plan was written against a pre-v11 API. `@sentry/nextjs@11.10.0` removed
  `sendDefaultPii` and `disableLogger` from the option types and moved `withSentryConfig` to the
  `@sentry/nextjs/config` subpath. The implementation dropped both options, imported from the subpath, and
  spreads `org`/`project` only when set (`exactOptionalPropertyTypes`).
- Classification: **EVOLUTION**
- Why: forced by the installed SDK, reconciled against it per AGENTS.md. No behaviour change — PII is off by
  default and `beforeSend: scrubEvent` is the real R6 guarantee, so dropping `sendDefaultPii: false` loses
  nothing.

### D4 — Two anchored tests planned, five shipped (PLAN)

- Layer: **PLAN**
- What diverged: the plan named two tests (R5 fail-open, R6 scrub). The slice shipped four at IMPLEMENT and a
  fifth with the R6 fix: a `redact` unit test, a shallow scrub, the deep scrub (`deepRedact`), the fail-open
  boot, and the `onRequestError` export assertion.
- Classification: **EVOLUTION** (strengthening)
- Why: more coverage than planned, same behaviour. The extra tests pin `deepRedact` and the redaction order,
  which the two-test plan would have left unpinned.

### D5 — The R6 scrub was narrower than R6 required; V1 leaked PII in `breadcrumbs[].data` (PLAN)

- Layer: **PLAN**
- What diverged: R6 is "no error event leaves with customer personal data." The plan translated R6 into a
  field list — redact `event.message`, each exception value, `request` query/data, and breadcrumb
  **messages**. That list omitted nested breadcrumb `data` and object `request.data`. The V1 scrub followed
  the list faithfully, and the R6 unit test exercised only those fields, so every gate passed. TC1 on the
  live project then found the raw `Error` (its `message` and `stack`) under `breadcrumbs[].data.arguments`:
  Sentry's console-breadcrumb integration records `console.error(error)`, and Next logs server errors to the
  console, so a message carrying personal data survived there.
- Classification: **SHORTCUT** (corrected)
- Why not EVOLUTION: the spec (R6) did not move. The shipped scrub delivered less than R6's guarantee, and
  the loop returned the slice to IMPLEMENT — rule 8 names that path SHORTCUT. The gap began in the plan's
  field list, which no unit gate could contradict, because the test tested only the fields the plan named.
  This is the same shape as the UC-6 and UC-7 shortcuts: a plan assertion that no gate can check against the
  shipped test. A **runtime TC**, not a gate, caught it.
- Returned to IMPLEMENT: `deepRedact` (commit `384299e`) recurses every string leaf of `breadcrumbs[].data`
  and object `request.data`. A fifth anchored test pins it and fails when `deepRedact` is neutered.
  Independently RE-VERIFIED 2026-11-01. Closes verify flags F2's sibling F3.

---

## Shortcut ratio

1 of 5 divergences is a shortcut — **20%**, under rule 8's 50% systemic-drift threshold, and back to the
project's baseline after UC-6 (40%) and UC-7 (40%). Prior waves: 0%, 0%, 0%, 20%, 40%, 40%, now 20%.

The one shortcut repeats a known cause: a plan asserted a behaviour the gates could not contradict. Here the
plan enumerated the scrub's fields, and the R6 unit test only probed those fields, so `pnpm check`, the
blocklist and 70 green tests all passed over an event path that still carried personal data. What caught it
was a **runtime check against the live project** (TC1), not a gate — the lightweight-rigor equivalent of
rule 1 earning its keep.

## What held

- **Fail-open boot (R5).** `checkEnv()` stays the only fail-closed boot check; every `Sentry.init` is
  DSN-guarded, so a missing key never crashes the cold start. Both VERIFY and RE-VERIFY discriminated by
  removing the guard and failing the no-DSN test.
- **No hallucinated dependency.** `@sentry/nextjs@11.10.0` is in `package.json`, the lockfile and installed;
  `withSentryConfig` resolves from `@sentry/nextjs/config`; `onRequestError = Sentry.captureRequestError`.
- **Client capture is scrubbed.** `instrumentation-client.ts` wires the same `scrubEvent` through
  `beforeSend`; `error.tsx` and `global-error.tsx` both report through `Sentry.captureException`. TC2
  confirmed a client error reaches Sentry with PII scrubbed.
- **Design-system rule respected.** `global-error.tsx` renders without app CSS using inline Atelier Light
  values, not the Sentry template. The blocklist passed — no `--color-` tokens added under `src`.
- **Build tolerance.** `next build` with the DSN and auth token empty exits 0 and prerenders every static
  page; source-map upload is gated on `SENTRY_AUTH_TOKEN`.

## Trajectory flags from VERIFY / RE-VERIFY

Handled in RETRO rather than returned to IMPLEMENT (rule 6):

1. **F1 — TC2/TC3 blocked on the Vercel DSN. RESOLVED 2026-11-01.** `vercel env ls` confirms
   `NEXT_PUBLIC_SENTRY_DSN` on Production, Preview and Development; the server init falls back to it from
   `SENTRY_DSN ?? NEXT_PUBLIC_SENTRY_DSN`. TC2 and TC3 executed PASS.
2. **F2 — client scrub wiring unpinned (coverage, low risk, carries).** No anchored test asserts that the two
   client-side inits wire `beforeSend` to `scrubEvent`. Removing it would leak client PII and no gate would
   catch it. A grep confirms both reference `scrubEvent` today. Candidate for a pinning test; see the pattern
   below.
3. **F3 — string-only `request.data`. CLOSED** by `deepRedact` (D5).
4. **F4 — the V1 build probe mutated the tree (process, DOC).** `next build` rewrote `tsconfig.json`'s
   `include` and dropped its output under the repo; both were cleaned. The verify prompt should warn that
   check 8 is not read-only and should name a `.gitignore`d output path.

## Pattern for RETRO

**A field-enumerated scrub spec under-covers a "no personal data" guarantee.** When a requirement is "no PII
leaves", a plan that lists the fields to redact, and a unit test that probes those same fields, agree with
each other and both miss any field the list forgot. Pin the guarantee, not the fields: a property-style
assertion (no email or phone pattern survives in **any** string leaf of a representative event) or a runtime
full-event scan. D5 is the instance; F2 is the same risk still open on the client wiring. Root cause: LOOP
(a shaping/planning heuristic), so RETRO copies the friction to the vault upstream.

## Context files (queued architecture updates — apply in RETRO)

From the plan's "Architecture context updates needed", plus one discovered at the DSN check:

1. `env-setup.md`: add `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, optional `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`,
   `SENTRY_PROJECT` — all optional; absence disables tracking and never breaks boot. Note that the Sentry
   Vercel Marketplace integration also provisions `SENTRY_PUBLIC_KEY`, `SENTRY_OTLP_TRACES_URL` and
   `SENTRY_VERCEL_LOG_DRAIN_URL` on all three environments; these are integration-managed.
2. `architecture-context.md`: a new invariant — unhandled server and client errors route to Sentry through
   DSN-guarded, fail-open capture, and no error event leaves with customer personal data (`beforeSend`
   runs `scrubEvent`/`deepRedact` on every init).
