# UC-7 — Rate Limit on Public Booking Writes

**Rigor:** spec-anchored. **Issue:** #140. **Shaping:** [rate-limit-booking-shape.md](../shaping/rate-limit-booking/rate-limit-booking-shape.md).
**Status:** **shape:approved 2026-10-25 (owner).** Shape A. V1 implemented 2026-10-26; V2 (AC-54, AC-55) implemented 2026-10-26 to close coverage flags F1–F3. **VERIFY V2 2026-10-27 (fresh session): PASS WITH FLAGS** — all of AC-47 to AC-55 exit 0, three gates green (anchored 65/65), six adversarial checks hold, and both V2 mutations now turn a test red (F1–F3 closed; AC-54 and AC-55 discriminate). Only F4/F5 cosmetic EVOLUTION remain. TC1/TC2 BLOCKED, so #140 stays OPEN. Report at [verify.md](../shaping/rate-limit-booking/verify.md). (V1 VERIFY 2026-10-26: PASS WITH FLAGS, AC-47 to AC-53.) **TC1 artifact built 2026-10-27** — `bruno/TC1 Rate limit booking/` (six `bookings/create` POSTs; 01–05 not-429, 06 → 429 + `Retry-After`; cost-free). **TC1 PASS 2026-10-29** on the staging preview in enforce mode (01–05 → 400, 06 → 429 + `Retry-After`, `breached: ['ip:60s']`, no sends; evidence on #140). TC2 redefined 2026-10-29 (owner): no customers yet, so the log-only week is N/A; **production set to `RATE_LIMIT_MODE=enforce` 2026-10-29**. Post-launch would-block re-check tracked as #143. **Production check PASS 2026-10-29** (`www.showup.dev`: 01–05 → 400, 06 → 429 + `retry-after: 53`). **PRODUCTION-COMPLETE — #140 CLOSED 2026-10-29.**

## Actors

- **Caller**: any unauthenticated client that POSTs a booking-create route — a real customer, or a script.
- **System**: ShowUp's booking-create routes and the shared rate limiter.

## Scope

How often a caller may create a booking through the public routes `POST /api/bookings/create` and
`POST /api/appointments`. The booking logic, pricing and messaging are out of scope and do not change.

## Preconditions

- The caller submits a valid booking-create request.
- `RATE_LIMIT_MODE` is set to `log` or `enforce`.

## Main Success Flow

1. Caller POSTs a booking-create route within both the per-IP and per-phone caps.
2. System allows the request and creates the booking, as today.

## Alternate Flows

- **1a. The caller is over the per-IP cap for the window, and the mode is `enforce`.** System refuses with
  HTTP 429 and a retry hint, and creates no booking.
- **1b. The caller is over the per-phone cap for the window, and the mode is `enforce`.** Same refusal.
- **1c. The mode is `log`.** System records a would-block event for an over-cap caller and allows the request.
- **1d. The rate-limit backend fails.** System allows the request (fail-open).

## Business Rules

| ID | Rule |
|----|------|
| BR-1 | In `enforce` mode, a caller over the per-IP cap for the window is refused. |
| BR-2 | In `enforce` mode, a caller over the per-phone cap for the window is refused. |
| BR-3 | A caller within both caps is allowed. |
| BR-4 | In `log` mode, the System records a would-block event and refuses nobody. |
| BR-5 | A rate-limit backend failure allows the request; the limiter never blocks on its own fault. |
| BR-6 | Both booking-create routes apply the same policy; neither is unlimited. |
| BR-7 | A refused request returns HTTP 429 with a retry hint and creates no booking. |

## Success Postconditions

- A single caller cannot exceed the per-IP or per-phone cap in `enforce` mode.
- A caller within the caps books exactly as before.

## Failure Postconditions

- The System never refuses a caller who is within both caps.
- The System never refuses any caller while the mode is `log`.
- The System never blocks a booking because the rate-limit backend is unavailable.

## Acceptance Criteria

The exit code of each command is the evidence. Test names start with the AC ID, so `-t` selects each one.
The suite mocks `getRedisClient()`, so no live Redis is needed. AC-54 and AC-55 were added in V2 (owner-approved,
2026-10-26) to close VERIFY coverage flags F1–F3: AC-54 pins BR-4's would-block log line and the unset-env
`log` default; AC-55 drives `bookings/create`'s own 429 (BR-7 on the Stripe path).

| ID | Criterion | Slice | Verification command |
|----|-----------|-------|----------------------|
| AC-47 | System refuses a booking-create call that exceeds the per-IP cap within the window, in enforce mode. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-47"` |
| AC-48 | System refuses a booking-create call that exceeds the per-phone cap within the window, in enforce mode. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-48"` |
| AC-49 | System allows a booking-create call that is within both caps. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-49"` |
| AC-50 | System allows every booking-create call while the mode is log-only. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-50"` |
| AC-51 | System allows the booking-create call when the rate-limit backend fails. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-51"` |
| AC-52 | System applies the limiter to both booking-create routes. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-52"` |
| AC-53 | System answers a refused call with HTTP 429 and a retry hint. | V1 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-53"` |
| AC-54 | System logs a would-block event and allows the caller while the mode defaults to log. | V2 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-54"` |
| AC-55 | System answers a refused bookings/create call with HTTP 429 and a retry hint. | V2 | `pnpm vitest run tests/anchored/uc-7-rate-limit-booking.test.ts -t "AC-55"` |

## Human Checks (VERIFY)

| # | Check |
|---|-------|
| TC1 | A Bruno case: six rapid `bookings/create` POSTs from one IP in a minute, mode `enforce`, returns one 429 with `Retry-After` after the fifth. |
| TC2 | ~~During the log-only week on production, the logs show would-block events but no customer is refused.~~ **Redefined 2026-10-29 (owner): N/A at launch — no customers, so a log-only week observes nothing.** Production enforces from 2026-10-29. Re-check the would-block logs after the first ~2 weeks of real bookings; raise a cap in `RATE_LIMIT_POLICY` if a real customer appears near one. |

## Architecture Context Updates Needed (apply in RETRO)

1. `architecture-context.md` §10: a new invariant — public booking-create routes pass through
   `checkBookingRateLimit` before `createAppointment`; the limiter is fail-open.
2. `env-setup.md`: `RATE_LIMIT_MODE` (`log`|`enforce`) and the policy constants' location.
