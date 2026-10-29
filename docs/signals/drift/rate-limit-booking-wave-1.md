# Drift Audit — rate limit on public booking writes (UC-7, #140)

**Date**: 2026-10-26
**Feature**: rate-limit the public booking-create routes (V1)
**Verdict under audit**: V1 VERIFY PASS WITH FLAGS, 2026-10-26. **Amended 2026-10-27:** F1/F2/F3 closed by a
test-only V2 (AC-54, AC-55), re-VERIFIED PASS WITH FLAGS the same day. The two shortcuts went back to
IMPLEMENT per rule 8 and are resolved; F4/F5 (cosmetic EVOLUTION) stand.
**Evolution/shortcut ratio**: PLAN 3 evolution / 2 shortcut. **Shortcuts 40% (2 of 5).**

---

## Divergences

### F1 — BR-4's would-block-log half has no criterion (PLAN)

- Layer: **PLAN** (test under-delivered vs the plan's own AC table)
- What diverged: BR-4 is "the System records a would-block event **and** refuses nobody". AC-50 asserts only
  the second half. The V1 plan's AC-50 row promised the first half too ("a would-block line is logged"). The
  log line is exactly what TC2 reads during the log-only week, so the untested half is the half the rollout
  depends on.
- Classification: **SHORTCUT** — the shipped test delivered less than the plan's AC table stated. The
  behaviour is correct (verifier probe P1), but no criterion holds it.
- Resolution: **CLOSED by V2 (2026-10-27).** AC-54 pins the would-block log line with the env unset; a mutation flipping the default to enforce now fails it. Re-verified in a fresh session.

### F2 — BR-7 is verified on one route only (PLAN)

- Layer: **PLAN**
- What diverged: AC-53 drives the real `appointments` POST to a 429. `bookings/create`'s refusal is never
  executed; AC-52 only greps its source. The verifier's mutation — change `bookings/create`'s refusal to a
  400 with no `Retry-After` — leaves all seven ACs green. The V1 plan said AC-52/AC-53 would drive both route
  handlers; the shipped AC-52 is a source-text assertion instead. The gap is exactly the `bookings/create`
  Stripe path.
- Classification: **SHORTCUT** — the plan promised a route-driving instrument; the shipped one is weaker and
  cannot see a wrong status code on the second route.
- Resolution: **CLOSED by V2 (2026-10-27).** AC-55 drives the real `bookings/create` POST to a 429; a mutation to a 400 now fails it while AC-53 stays green. Re-verified in a fresh session.

### F3 — the unset-env default (`log`) is unpinned (PLAN)

- Layer: **PLAN**
- What diverged: a mutation flipping `getRateLimitMode`'s default to `enforce` leaves all seven ACs green.
  UC-7's preconditions say `RATE_LIMIT_MODE` "is set to log or enforce", so the default is not a stated rule
  and this is not a criterion failure — but the rollout (TC2, the V1 plan) ships with the variable **unset**,
  relying on the default being `log`. A regression here would refuse customers on deploy instead of observing
  them, silently.
- Classification: **EVOLUTION** (a load-bearing behaviour the spec did not name)
- Resolution: **CLOSED by V2 (2026-10-27).** AC-54 asserts the unset default is `log` (over-cap caller allowed); flipping the default to enforce now fails it.

### F4 — `remaining` dropped from the limiter return shape (PLAN)

- Layer: **PLAN**
- What diverged: shape A1 and breadboard N2 specified `rateLimit(...) → { ok, remaining, retryAfter }`. The
  implementation returns `{ ok, retryAfter }`. Nothing reads `remaining` and no criterion needs it.
- Classification: **EVOLUTION** — a dead field dropped; the shape doc is the stale side.
- Action: shape doc annotated; no behaviour change.

### F5 — guard placement "after validation" rather than "at the top" (PLAN)

- Layer: **PLAN**
- What diverged: shape A3 said the guard is called "at the top of" each route; the V1 plan corrected this to
  "after the body parses and the phone is known", and the implementation follows the plan. Necessary — the
  per-phone key needs the normalized phone — and better, because a malformed body costs no Redis round-trip.
  Still satisfies UC-7 and AC-52 ("before `createAppointment`").
- Classification: **EVOLUTION** — an improvement the plan already captured; A3 is the stale side.
- Action: shape doc annotated.

---

## Shortcut ratio

2 of 5 divergences are SHORTCUTs — **40%**, under rule 8's 50% threshold, tying the UC-6 wave for the highest
recorded here. Both shortcuts are the same shape as UC-6's: **the V1 plan's AC table promised test assertions
the shipped test did not deliver**, and no gate caught it because a gate cannot compare the shipped test to
the plan's own promises. Two waves, the same recurrence (verifier trajectory flag 2). This is now a pattern,
recorded in RETRO.

Unlike UC-6, the shipped **behaviour** is correct on every flagged point — the verifier proved F1 and F3 with
probes and showed F2's gap with a mutation, rather than inferring. So these are coverage shortcuts, not
behaviour defects: the slice refuses the right callers and allows the right ones; what is missing is the
criteria that would keep it that way.

## What held

- Every business rule is met in behaviour (verifier §3, §4). The limiter caps by IP and phone, allows within
  the caps, logs-and-allows in log mode, fails open, and refuses with 429 + `Retry-After`.
- SPEC layer did not move. No spec rewrite after the fact.
- Discrimination confirmed AC-52 and AC-53 walk the wiring; the six adversarial checks held; no hallucinated
  dependency; `@upstash/ratelimit` absent as Shape A requires.

## Decision owed (owner / RETRO)

Do F1, F2 and F3 earn criteria of their own in a V2 before merge, or does #141 merge as-is with the gaps
tracked? The behaviour is verified correct either way; the question is whether the suite should protect it.
**Recommendation: a small V2** — add AC-54 (would-block log line, env unset, closing F1 + F3) and extend the
429 assertion to `bookings/create` (closing F2) — because this is a money route, F2 leaves the Stripe path's
refusal unprotected, and a mutation already proves the gap is real. V2 is test-only; the limiter behaviour is
already proven, so it is cheap and then re-verified in a fresh session.

## Context files

UC-7's two queued architecture updates applied in RETRO: `architecture-context.md` invariant (booking-create
routes pass through `checkBookingRateLimit`, fail-open) and `env-setup.md` (`RATE_LIMIT_MODE` + policy
location).
