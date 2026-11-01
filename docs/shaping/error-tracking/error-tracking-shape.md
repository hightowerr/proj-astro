# Error Tracking — Shaping

**Status:** SELECTED. Shape A (Sentry free tier). Rigor lightweight. Owner approved 2026-10-30. Spike resolved.
**Date:** 2026-10-30
**Issue:** #145 (gate 01 on the launch-readiness artifact, part of #39).
**Surface:** backend + a small client hook.

---

## Frame

### Source

> Launch-readiness gate (artifact, 30 Oct): "No error tracking, no monitoring, no alerting.
> `instrumentation.ts` only checks env vars at boot. Vercel keeps runtime logs for a short time, so a
> failure that nobody looks at the same day is lost. Add error tracking before the sweep, so the sweep's
> own failures are captured. Roughly an afternoon. The rate-limit follow-up (#143) also needs logs that
> last longer than a day."

### Problem

- Production runs at showup.dev with no error capture, no review surface, and no alert.
- `src/instrumentation.ts` checks environment variables at boot only. Nothing records a runtime error.
- Vercel keeps runtime logs briefly. An error that nobody reads the same day is gone.
- The manual end-to-end sweep (#40 to #47) starts soon. Its failures need capture with diagnostic context.
- The rate-limit re-check (#143) needs would-block logs that persist beyond a day.
- 96 `console.error` sites write into short-lived logs with no grouping and no alert.

### Outcome

- Unhandled server errors in production are captured durably, with stack trace and request context.
- Unhandled client errors on the customer booking path are captured too.
- Captured errors survive beyond Vercel log retention and stay reviewable days later.
- Capture never breaks a request and adds no meaningful latency.
- Customer personal data (phone, email) does not leave the system inside an error event.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | System captures unhandled server errors from route handlers, server actions, and jobs, durably | Core goal |
| R1 | System captures unhandled client errors on the public booking path | Must-have |
| R2 | System records stack trace, route, timestamp, and environment with each error | Must-have |
| R3 | Captured errors persist beyond Vercel log retention and stay reviewable days later | Must-have |
| R4 | System notifies a person of a new error without a person watching a dashboard | Must-have |
| R5 | Capture is fail-open: it never breaks a request, blocks a response, or adds meaningful latency | Must-have |
| R6 | System removes customer personal data (phone, email) from an error before it leaves the system | Must-have |
| R7 | Pre-launch cost stays at or near zero while there are no customers | Must-have |
| R8 | Capture integrates through Next 16 native hooks and coexists with the boot env check | Must-have |

**Notes:**
- R5 follows the house fail-open convention (invariant 37, the rate-limit limiter, the connect-prompt limiter).
- R6 matters for a UK platform taking card payments. It also ties to the legal pages (readiness gate 04):
  a third-party error tracker is a sub-processor and belongs in the privacy policy.
- R7: both realistic shapes are free at pre-launch volume. R7 does not decide between them.
  - Sentry free Developer plan (verified 2026-10-30): 5k errors per month, 30-day retention, 1 user seat,
    email alerts included, Slack and integrated alerts paid. See the sources in the session.
  - Shape C: zero cost, retention is indefinite in the existing database, no seat limit, no alerting built.
  - On the free tier Sentry still delivers R4 by email, so alerting does not require paying. Shape C has no
    alert until C6 adds a digest cron.

---

## CURRENT

| Part | Mechanism |
|------|-----------|
| boot check | `src/instrumentation.ts` `register()` calls `checkEnv()`, fails the cold start on a missing env var |
| error boundary | `src/app/error.tsx` renders a fallback, logs nothing durable |
| ad-hoc logs | 96 `console.error` calls across `src/`, into Vercel's short-lived logs |

No `onRequestError` hook, no client instrumentation, no external monitoring dependency. Next.js 16.1.6.

---

## A: Sentry via Vercel Marketplace

Hosted error tracking through `@sentry/nextjs`, provisioned by the Marketplace.

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **A1** | Provision Sentry: `vercel integration add sentry` auto-wires env vars and unified billing (free tier) | |
| **A2** | Server capture: `instrumentation.ts` exports `onRequestError = Sentry.captureRequestError`; `register()` loads `sentry.server.config` for nodejs and keeps `checkEnv()` | |
| **A3** | Client capture: `instrumentation-client.ts` runs `Sentry.init`; `app/global-error.tsx` calls `captureException` | |
| **A4** | PII scrub: `sendDefaultPii: false` plus a `beforeSend` that redacts phone and email from the event | |
| **A5** | Alerting: a Sentry email rule on a new issue (email is on the free tier; Slack is paid) | |
| **A6** | Boot safety: init Sentry only when the DSN is present, so a missing DSN never crashes the cold start | |

- Review surface, grouping, and email alerting arrive out of the box.
- Error data leaves to a third-party sub-processor. `A4` scrubs personal data first.
- Spike resolved 2026-10-30: `onRequestError` needs `@sentry/nextjs` >= 8.28.0 and Next 15+. The project runs
  Next 16.1.6. The merge into the existing `register()` is the only real integration step (see `A6`).

## B: Vercel log drain to a store

Stream platform logs to an external destination, grep there.

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **B1** | Configure a Vercel log drain to a logging destination | ⚠️ |
| **B2** | Search and retain logs at the destination | |

- No exception grouping and no exception-level alerting. Client errors never reach a server log.
- Still needs a second provider for the destination, so it does not stand alone.

## C: Self-contained Postgres capture

Capture into the existing database. No external provider.

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **C1** | `error_events` table: id, occurredAt, env, kind, route, message, stack, fingerprint, context jsonb | |
| **C2** | Server capture: `onRequestError` inserts a row through the existing client, fail-open try/catch | ⚠️ |
| **C3** | Client capture: `global-error.tsx` posts to a rate-limited `/api/client-error` beacon that inserts | ⚠️ |
| **C4** | PII scrub at the insert boundary: never store raw phone or email | |
| **C5** | Review surface: an auth-gated `/app` view listing recent errors grouped by fingerprint | |
| **C6** | Alerting: a daily digest email through the existing cron (optional) | ⚠️ |

- Nothing leaves the system, the strongest personal-data posture, zero marginal cost.
- We build the review surface, grouping, and any alert ourselves. More code to write and verify.
- `C5` is a design-system view (Atelier Light). `C6` would need a new daily cron.

---

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | System captures unhandled server errors from route handlers, server actions, and jobs, durably | Core goal | ✅ | ✅ | ✅ |
| R1 | System captures unhandled client errors on the public booking path | Must-have | ✅ | ❌ | ✅ |
| R2 | System records stack trace, route, timestamp, and environment with each error | Must-have | ✅ | ❌ | ✅ |
| R3 | Captured errors persist beyond Vercel log retention and stay reviewable days later | Must-have | ✅ | ❌ | ✅ |
| R4 | System notifies a person of a new error without a person watching a dashboard | Must-have | ✅ | ❌ | ❌ |
| R5 | Capture is fail-open: it never breaks a request, blocks a response, or adds meaningful latency | Must-have | ✅ | ✅ | ✅ |
| R6 | System removes customer personal data (phone, email) from an error before it leaves the system | Must-have | ✅ | ❌ | ✅ |
| R7 | Pre-launch cost stays at or near zero while there are no customers | Must-have | ✅ | ❌ | ✅ |
| R8 | Capture integrates through Next 16 native hooks and coexists with the boot env check | Must-have | ✅ | ✅ | ✅ |

**Notes:**
- B fails R1, R2, R3, R6, R7: a log drain carries no client errors, no grouping, raw log lines, and needs a
  paid destination. B does not stand alone and is dropped.
- C fails R4 only: no built-in alerting. C6 (a daily digest cron) would close it, as added scope.
- A passes every requirement, including R4.

---

## Recommendation

**Shape A (Sentry via Marketplace)** if R4 (alerting) is a must-have, which the readiness gate implies by
naming "no alerting" as a gap. A is the afternoon the gate estimates: the Marketplace wires the env vars,
Next 16 support is first-class, the free tier covers pre-launch, and alerting and a review surface come free.
Its one real cost is a third-party sub-processor holding error data, which the privacy policy (gate 04) must
list anyway, and `A4` scrubs personal data from events first.

**Shape C (Postgres capture)** if the owner wants no third party and all data in-house. C holds the strongest
personal-data posture and zero cost, at the price of building the review surface and grouping, and no alert
until C6 adds a digest cron.

Both satisfy the immediate drivers: capture the sweep's failures, and persist #143's would-block logs.

---

## Decisions (resolved 2026-10-30, owner)

- **D1 Rigor — lightweight.** Loop without a full UC. Two anchored tests only: R6 (personal-data scrub)
  and R5 (fail-open boot). Reason: observability infra, no money, payout, tenancy, or auth behavior.
- **D2 Shape — A (Sentry free tier).** Hosted, first-class Next 16 support, free tier covers pre-launch,
  alerting and a review surface arrive out of the box.
- **D3 Alerting (R4) — must-have, satisfied by A.** The Sentry free tier includes email alerts, so R4
  costs nothing. This confirmed A over C, which has no built-in alert.
- **D4 Client capture (R1) — in scope for V1.** The public booking path is customer-facing, so client
  errors ship in the first slice, not deferred.

## Spike — resolved 2026-10-30

- **Next 16 Sentry mechanism.** `instrumentation.ts` exports `onRequestError = Sentry.captureRequestError`
  (needs `@sentry/nextjs` >= 8.28.0, Next 15+; the project runs 16.1.6). Client init lives in
  `instrumentation-client.ts`; render errors are caught by `app/global-error.tsx`. `next.config` wraps with
  `withSentryConfig`. The existing `register()` keeps `checkEnv()` and adds a DSN-guarded Sentry init.
  Source: Sentry Next.js manual-setup docs, read in session. The shipped Next docs directory is absent
  locally, so re-confirm the installed SDK API during IMPLEMENT.

## Open item for IMPLEMENT (owner provisioning)

- Provisioning is a connectable Marketplace step: `vercel integration add sentry` connects the project in a
  browser and sets the DSN env var. The owner runs it. Code wiring verifies locally without a live DSN
  (Sentry init no-ops when the DSN is absent); the live "test error reaches the dashboard" check is a human
  TC on preview, like other features' TC1.
