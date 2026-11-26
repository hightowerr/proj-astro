# Drift — manage-link wave 1 (UC-9, #164)

**Date**: 2026-11-25. **Feature**: manage-link. **Wave**: 1. **Phase**: DRIFT AUDIT.
**Scope**: the V1 plan and UC-9, which are the only artifacts the loop contract lists for this feature.
**Code audited**: `0f545bb` on `feat/164-manage-link`. **Wave base**: `e6f0559`.

This phase changed no code. It edited the plan, the spec, and the gate line only.

## PLAN layer

| # | What diverged | Classification | Action | Why |
|---|---------------|----------------|--------|-----|
| P1 | The helper is `buildManageUrl`, not `manageUrl` | EVOLUTION | plan edit | The name matches `buildBookingBaseUrl`, and `manageUrl` would have shadowed a local variable |
| P2 | `createManageToken` stays, marked legacy | EVOLUTION | plan edit | AC-80 and the UC-8 fixture need a pre-#164 random token to test row replacement |
| P3 | Outside production the key falls back to `BETTER_AUTH_SECRET` | EVOLUTION | plan edit | A local checkout and the test suite then need no extra setup |
| P4 | The manage link is unconditional | EVOLUTION | plan edit | A null `bookingUrl` previously left the customer no route to cancel, which BR-1 forbids |
| P5 | Three senders build the link before the dedup claim | EVOLUTION | plan edit | BR-9 needs a failed write to leave no claim, so the next run retries |
| P6 | `bookingUrl` stays in both reminder senders' parameter types, ignored inside | **SHORTCUT** | plan edit + follow-up | Removing the parameter would have changed three call sites, so the wave kept an accepted and ignored field |
| P7 | `MANAGE_TOKEN_SECRET` is optional in the zod schema | EVOLUTION | plan edit | `checkEnv` carries the production guard, which follows the `STRIPE_CONNECT_WEBHOOK_SECRET` precedent |
| P8 | The queued RETRO update targets `docs/app-breadboard.md` | EVOLUTION | plan edit | `docs/context/api-context.md` does not exist in this repository |
| P9 | The wave touched six files the plan never listed | EVOLUTION | plan edit | VERIFY and RE-VERIFY found flags F1, F4, F6 and F7, and each fix needed a file the plan did not anticipate |
| P10 | `redactManageTokens` is new code the plan never named | EVOLUTION | plan edit | The owner chose Option 2 for flag F4, which keeps the UC-9 postcondition true |
| P11 | Both production guards call `isProductionRuntime()`, and one moved below the mock-switch block | EVOLUTION | plan edit | A raw `NODE_ENV` check stopped Vercel Preview from booting and masked three other guards |

## SPEC layer

| # | What diverged | Classification | Action | Why |
|---|---------------|----------------|--------|-----|
| S1 | AC-88 joins the criteria table | EVOLUTION | criterion edit + re-approval | No criterion pinned the postcondition "the database holds no raw manage token" |
| S2 | Flow 2d said the System "releases the dedup key" | EVOLUTION | flow edit + re-approval | The System claims no key before the write, so no key exists to release |
| S3 | The header said Status Draft and cited a stale gate value | EVOLUTION | spec edit | The field records bookkeeping, not behaviour, and it contradicted the contract |

Flow 2d now reads "claims no dedup key". The Failure Postcondition above it was already correct and
did not change.

## Quality ratchet

| Layer | Divergences | EVOLUTION | SHORTCUT | Shortcut share |
|-------|-------------|-----------|----------|----------------|
| PLAN | 11 | 10 | 1 | 9 percent |
| SPEC | 3 | 3 | 0 | 0 percent |
| Both | 14 | 13 | 1 | **7 percent** |

Shortcuts are under the 50 percent threshold, so the system is not drifting toward lower quality.

## The one shortcut

P6 leaves `bookingUrl` in `sendAppointmentReminderSMS` and `sendAppointmentReminderEmail` as a parameter
both senders accept and ignore. A comment records why. The cost is a misleading signature: a caller may
believe the value still reaches the message.

The follow-up removes the parameter and updates the three call sites. It is not urgent, because no
behaviour depends on it, and it is recorded in `docs/context/current-issues.md`.

## Re-verification

None of the three SPEC divergences needs a return to VERIFY.

- S1 names AC-88, which the independent re-verify already ran and discriminated.
- S2 edits wording to match behaviour that AC-87 and a dedup probe already confirmed.
- S3 edits a status field.

## Flags that are not drift

F2 and F3 carry from VERIFY. Neither is a divergence between a spec and the implementation.

- F2 is a coverage gap: AC-87 does not assert that a failed issue leaves no dedup row.
- F3 is a process gap: no wave gate runs the unit tests under `src/**`.

The full test suite is also slow and non-deterministic against the shared Neon test branch. That is an
environment property, and it is recorded in `current-issues.md`.

## Gate

DRIFT AUDIT reset the loop contract to `shape:pending`. Two SPEC EVOLUTION divergences need the owner to
re-approve UC-9 before the wave merges. Neither changes shipped behaviour.
