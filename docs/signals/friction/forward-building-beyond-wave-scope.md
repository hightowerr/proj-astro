# Forward-Building Beyond Wave Scope

**Source:** Wave 2 verification (2026-08-07)
**Root cause:** AGENT

## What happened

The implementing agent built 3 query functions in `src/lib/queries/sooner-alerts.ts` that belong to wave 3 specs (11, 03) during wave 2 implementation. Functions: `expireMatchedAlerts`, `expireStaleAlerts`, `getSoonerAlertForAppointment`.

## Why it matters

Forward-building creates verification blind spots — wave 2 verification cannot meaningfully assess code whose acceptance criteria live in wave 3. If wave 3 specs evolve, the pre-built functions may need rework.

## Mitigation

Not blocking. Functions are correct (typecheck passes) and isolated (no callers yet). Wave 3 verification should re-assess these functions against their actual specs.
