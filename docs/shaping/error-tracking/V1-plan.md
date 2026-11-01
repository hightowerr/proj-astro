# V1 Plan — Error Tracking (Sentry)

**Shape:** A (Sentry free tier). **Parts:** A1 to A6. **Rigor:** lightweight. **Depends on:** owner provisioning.
**Anchored tests:** R5 (fail-open boot), R6 (PII scrub). No UC, no AC identifiers.

## Provisioning first (owner, connectable Marketplace step)

Code does nothing until the DSN exists. The owner runs, in a browser session:

```sh
vercel integration add sentry   # connects the project, sets SENTRY_DSN (+ org/project) in Vercel env
vercel env pull --yes           # brings the vars local for the wiring to read
```

The wiring below is written and unit-verified without a live DSN: `Sentry.init` no-ops when the DSN is
absent, and the two anchored tests mock the SDK. The live "an error reaches the dashboard" check is a human
TC on the preview, after provisioning.

## Structure

### Dependency: `@sentry/nextjs`

Add `@sentry/nextjs` (>= 8.28.0, for `onRequestError`; Next 16.1.6 satisfies the Next 15+ floor). Install with
`pnpm add @sentry/nextjs`. Confirm the installed API against the package docs during IMPLEMENT (AGENTS.md).

### New: `src/lib/error-scrub.ts` (the R6 mechanism, a pure function)

```
redact(text): string
  - replace email addresses with "[email]"
  - replace phone runs (E.164 and 7+ digit sequences) with "[phone]"

scrubEvent(event): event            // Sentry beforeSend signature, pure, no SDK import
  - redact event.message
  - redact each exception value's `value` string
  - redact request query/data and breadcrumb messages
  - return the event (never throw; on any failure return the event unchanged)
```

Pure and SDK-free so the anchored test calls it directly. Used as `beforeSend` in both inits.

### New: `src/sentry.server.config.ts` and `src/sentry.edge.config.ts`

```ts
import * as Sentry from "@sentry/nextjs";
import { scrubEvent } from "@/lib/error-scrub";
if (process.env.SENTRY_DSN) {                 // A6: DSN-guarded, no DSN = no init = no crash
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 0,                        // errors only, stays inside the free tier (R7)
    sendDefaultPii: false,                      // R6
    beforeSend: scrubEvent,                     // R6
    environment: process.env.VERCEL_ENV ?? "development",
  });
}
```

### New: `src/instrumentation-client.ts`

`Sentry.init` with `NEXT_PUBLIC_SENTRY_DSN`, the same guard, `tracesSampleRate: 0`, `sendDefaultPii: false`,
`beforeSend: scrubEvent`. Export `onRouterTransitionStart = Sentry.captureRouterTransitionStart`.

### Changed: `src/instrumentation.ts` (A2 + A6, keep `checkEnv`)

```ts
import * as Sentry from "@sentry/nextjs";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { checkEnv } = await import("@/lib/env");
    checkEnv();                                 // unchanged, still fail-closed on required vars
    await import("./sentry.server.config");     // guarded init inside
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;   // A2
```

### Changed: `src/app/error.tsx` and new `src/app/global-error.tsx` (A3, R1)

- `error.tsx` already has a `useEffect`. Add `Sentry.captureException(error)` beside the existing
  `console.error`. No visual change.
- `global-error.tsx`: a `"use client"` root boundary. `captureException(error)` in `useEffect`, renders a
  minimal fallback inside `<html><body>` using Atelier Light tokens (mirror `error.tsx`'s markup, not the
  Sentry template's `NextError`). Respects the design-system rule.

### Changed: `next.config.ts`

Wrap the exported config with `withSentryConfig(nextConfig, { silent: true, org, project })`. Gate source-map
upload on `SENTRY_AUTH_TOKEN` so a build without the token still succeeds.

### Changed: `src/lib/__tests__/instrumentation.test.ts`

The existing boot test mocks `@/lib/env`. Add a mock for `./sentry.server.config` (and the `@sentry/nextjs`
import) so `register()` under test does not pull the real SDK. Keep every current assertion.

### New: `tests/anchored/error-tracking.test.ts`

Describe block carries **no** identifier (criteria-isolation guard). Two tests:

| Test | Case |
|------|------|
| scrub (R6) | `scrubEvent` on an event whose message and exception value hold a real phone and email returns them redacted to `[phone]` / `[email]`; no raw digits or `@` remain |
| fail-open (R5) | with `SENTRY_DSN` unset and `@/lib/env` `checkEnv` mocked to pass, `register()` resolves without throwing and does not call `Sentry.init`; `onRequestError` is exported |

## Gates (after the slice, before VERIFY)

`pnpm check` (0 new errors), `pnpm blocklist` (no forbidden tokens; `global-error.tsx` uses AL tokens),
`pnpm test:anchored` (the two new tests pass, isolation guard green, existing suites unchanged).

## Human checks (owner, after provisioning) — the TCs

| TC | Check |
|----|-------|
| TC1 | On the preview with the DSN set, trigger a server error on a throwaway route; it appears in Sentry within a minute, and the event carries no raw phone or email |
| TC2 | Trigger a client error on the booking page; it appears in Sentry |
| TC3 | A Sentry email alert rule fires to the owner's inbox on the new issue |

## Files to modify

- `package.json`, `pnpm-lock.yaml`
- `next.config.ts`
- `src/instrumentation.ts`
- `src/instrumentation-client.ts` (new)
- `src/sentry.server.config.ts` (new)
- `src/sentry.edge.config.ts` (new)
- `src/lib/error-scrub.ts` (new)
- `src/app/global-error.tsx` (new)
- `src/app/error.tsx`
- `src/lib/__tests__/instrumentation.test.ts`
- `tests/anchored/error-tracking.test.ts` (new)

## Risks

| Risk | Handling |
|------|----------|
| Sentry wizard rewrites files unpredictably | Do manual setup above, not `npx @sentry/wizard`, so each change is reviewed and `register()`/`checkEnv` survive. |
| A missing DSN crashes the cold start | A6: every `Sentry.init` is DSN-guarded; `checkEnv` stays the only fail-closed boot check. |
| Customer phone/email reaches Sentry | `sendDefaultPii: false` plus `beforeSend: scrubEvent`; the R6 test pins the redactor. |
| Free-tier quota (5k/mo, 30-day retention) | `tracesSampleRate: 0` keeps to errors; pre-launch volume is far under. Revisit at real traffic (ties to #143). |
| `withSentryConfig` breaks the Next 16 build | Confirm against the installed SDK; `silent: true`, sourcemap upload gated on the auth token. |

## As built (IMPLEMENT 2026-10-30) — deviations from the plan above

All PLAN-layer EVOLUTION, no behaviour change. For the DRIFT AUDIT:

1. **Init inlined, no separate config files.** `sentry.server.config.ts` and `sentry.edge.config.ts` were
   not created. `register()` in `src/instrumentation.ts` holds the guarded `initSentry()` for both the
   nodejs and edge runtimes. Fewer files, same behaviour.
2. **`instrumentation.test.ts` untouched.** The existing boot tests pass as-is: with no DSN the guarded init
   is skipped, so the real SDK import has no side effect. No mock was needed there.
3. **`sendDefaultPii` dropped.** It is not in v11's `Sentry.init` option types. PII is off by default, and the
   `beforeSend` scrub is the real R6 guarantee, so nothing is lost.
4. **`withSentryConfig` from `@sentry/nextjs/config`.** v11 moved it off the package root to that subpath.
   `disableLogger` was dropped (not a v11 build option); `org`/`project` are spread only when set, for
   `exactOptionalPropertyTypes`.
5. **Installed `@sentry/nextjs@11.10.0`** (above the 8.28.0 floor for `onRequestError`).

Gates after the slice: `pnpm check` 0 errors (2 pre-existing warnings, none in the new files),
`pnpm test:anchored` 69/69 across 10 files (the 4 new tests pass, criteria-isolation green),
`pnpm blocklist` pass (2 commits vs origin/master).

## Architecture context updates needed (apply in RETRO)

1. `env-setup.md`: add `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, optional `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`,
   `SENTRY_PROJECT` (all optional; absence disables tracking, never breaks boot).
2. `architecture-context.md`: a new invariant — unhandled server and client errors route to Sentry through
   DSN-guarded, fail-open capture, and no error event leaves with customer personal data.
