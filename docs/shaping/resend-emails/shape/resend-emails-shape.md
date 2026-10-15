# Shape: Auth Emails (resend-emails)

Date: 2026-09-13. Issue: #100. Surface: backend.

## Context

The specs, build order and design prototypes in this folder already define the work. This document records the requirements set, the selected shape and the decisions that the specs leave open. It does not repeat the specs.

## Requirements

- R0: A password reset request sends a real email through `sendEmail()`.
- R1: A signup sends a verification email through `sendEmail()`.
- R2: Both emails use the prototypes in `design/` as the source of truth.
- R3: When `PLAYWRIGHT=true`, both handlers log to the console and do not call `sendEmail()`.
- R4: A failed reset send is logged with the `[auth-email]` prefix and does not throw. (Corrected 2026-09-14 — was "throws, so the user sees an error"; better-auth swallows callback rejections, see spec 05 "Failure semantics".)
- R5: A failed verification send logs and does not block signup (spec 09: no gate).
- R6: The auth UI does not mention "terminal" or "console".
- R7: Unit tests cover the send call, the E2E guard and both failure paths.
- R8: `pnpm check` passes after every slice.

## Shapes

- A: Wire `sendEmail()` inline inside the `betterAuth()` config closures in `src/lib/auth.ts`.
- B: Create `src/lib/auth-emails.ts` that exports the two send functions and the template builder. `auth.ts` delegates to them.

## Fit check

| Req | A | B |
|-----|---|---|
| R0–R6 | fits | fits |
| R7 | fails — closures inside `betterAuth()` are not importable; a test must build the whole auth config | fits — functions are importable and `sendEmail` mocks with `vi.mock` |
| R8 | fits | fits |

**Selected: B.** It applies the existing pattern `docs/signals/patterns/extract-for-testability.md`. The specs 05 and 06 describe shape A. The slice plan records this as a planned divergence, not drift.

## Decisions that the specs leave open

1. Template helper: `auth-emails.ts` owns one `renderAuthEmail()` builder for both emails. The Polar billing email in `auth.ts` keeps its own copy. Migrating it is out of scope (no tests cover it). Log as Low tech debt.
2. Greeting fallback: `firstName` falls back to `there`, as in the billing email.
3. Verification failure: log and continue (R5). Reset failure: log and continue (R4, corrected 2026-09-14 — a throw is swallowed by better-auth and never reaches the user).
4. Specs 01 and 08 are dashboard checks and a production smoke test. They belong to VERIFY and to the human, not to a code slice.

## Spikes

None. Every unknown resolves from the codebase: `sendEmail` is imported in `auth.ts`, `isPlaywrightE2E` exists at line 14, `escapeHtml` exists in `src/lib/html.ts`, `email.test.ts` shows the mocking pattern.
