# Rate Limit — Public Booking Write Routes — Shaping

**Issue:** #140 (JSM lineage audit B6, 2026-09-20). **Rigor:** spec-anchored (proposed).
**Surface:** backend. **Status:** SHAPE complete 2026-10-25. **Shape A selected.** D1–D7 answered by the owner.
Awaiting `shape:approved`. **Use case:** [UC-7](../../use-cases/UC-7-rate-limit-booking.md).

---

## Frame

### Source

`docs/security/jsmastery-lineage-audit-2026-09-20.md` B6, verbatim:

> **B6 — Public write routes without rate limiting (hardening, not urgent).** `POST /api/bookings/create`,
> `/api/manage/[token]/*`, `/api/availability`, `/api/search` are unauthenticated by design. Rate limiting
> exists for `connect-prompt-event` and Better Auth, not for booking create — which triggers SMS (Twilio
> cost) and email per call. Tutorials never rate-limit public endpoints; a production booking page must.
> Upstash Redis is already a dependency.
> **Fix:** a per-IP + per-phone limiter on `bookings/create` via `@upstash/ratelimit` (sliding window);
> log-only for one week before enforcing.

`docs/context/current-issues.md` records the same, adding: "Needs its own shaped slice."

### Spike findings (read before shaping)

| # | Finding | Evidence |
|---|---------|----------|
| S1 | Two public routes create a booking, not one. The payment path and the no-payment path both call `createAppointment`. | `bookings/create/route.ts:176`, `appointments/route.ts:84` |
| S2 | The no-payment path sends the confirmation SMS/email **synchronously** on the public call. The payment path creates a Stripe PaymentIntent on the call and sends after the webhook. So `/api/appointments` is the larger direct send-cost exposure; `bookings/create` spends a Stripe API call per hit. | `appointments/route.ts`, `bookings/create/route.ts` |
| S3 | The codebase already has a rate-limit house pattern: `INCR` then `EXPIRE` a per-key counter on the shared `@upstash/redis` client, **fail-open** on any Redis error. | `connect-prompt-event/route.ts:18-33` (`isRateLimited`), `src/lib/redis.ts` |
| S4 | `@upstash/ratelimit` (the audit's suggested package) is **not** installed. Only `@upstash/redis` is. The audit's "already a dependency" refers to redis, not ratelimit. | `package.json:50` |
| S5 | Better Auth has its own per-path limiter (`window`/`max`) for the reset routes; it does not cover app API routes. | `src/lib/auth.ts:249` |
| S6 | `availability` and `search` are reads (GET); they cost a DB query, not SMS/email. The money exposure is the booking-create writes. | route methods |

### Problem

- An unauthenticated caller can POST the booking-create routes without limit. Each no-payment booking sends
  a real SMS (Twilio cost) and email; each payment booking spends a Stripe API call. A script can run up
  cost and spam real customers' phones with confirmations for bookings made in their name.
- The booking page is the one public, money-spending surface with no limiter, while lower-risk internal
  routes (`connect-prompt-event`) already have one.

### Outcome

- A single caller cannot drive unbounded SMS/email or Stripe cost through the booking-create routes.
- A real customer making one booking is never blocked.
- The limit can be watched before it blocks anyone, then switched to enforce without a deploy.
- One persisted criterion proves the N+1th call is refused.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | The System caps how often an unauthenticated caller may create a booking, bounding SMS, email and Stripe cost | Core goal |
| R1 | A legitimate customer who makes one booking is never blocked | Must-have |
| R2 | Every public path that creates a booking is covered; no limited route has an unlimited twin | Must-have |
| R3 | A caller is identified by something not free to rotate (the phone number) as well as by IP | Must-have |
| R4 | The System can run the limit in log-only mode, then enforce it, without a code change | Must-have |
| R5 | A rate-limit backend failure does not block booking (fail-open), and that choice is explicit | Must-have |
| R6 | A refused caller receives HTTP 429 with a retry hint, not a generic error | Should-have |
| R7 | One criterion proves the N+1th call in a window is refused, without a live Redis in CI | Must-have |
| R8 | The limit policy (counts, windows) lives in one place an operator can change | Should-have |

**Notes:**
- R3 matters because IP alone is cheap to rotate (mobile NAT, proxies). Phone is the cost-bearing identity —
  the SMS goes to it — so a per-phone cap directly bounds the harm. IP is the cheap first gate.
- R5 follows the house precedent (S3): the limiter must never be the reason a paying customer cannot book.

---

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | `connect-prompt-event` limits per shop: `redis.incr(key)`, `expire(key, 60)` on first hit, refuse over `MAX`; `catch → false` (fail-open). |
| CUR2 | Better Auth limits `/request-password-reset` and `/reset-password` (window 60, max 5). |
| CUR3 | `bookings/create` and `appointments` have **no** limiter. Both call `createAppointment`; `appointments` then sends SMS/email. |
| CUR4 | `src/lib/redis.ts` exposes `getRedisClient()` (shared Upstash REST client) plus lock/cooldown helpers. |

---

## A: Reuse the house fixed-window pattern — **SELECTED**

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | New `src/lib/rate-limit.ts`: `rateLimit(key, max, windowSeconds)` → `{ ok, retryAfter }` (shipped without `remaining` — VERIFY F4, nothing read it), built on `getRedisClient()` `INCR`+`EXPIRE`, **fail-open** on any Redis error (returns `ok` — the connect-prompt-event precedent, extracted and shared). | |
| A2 | A `RATE_LIMIT_POLICY` constant (per-IP max/window, per-phone max/window) and a `RATE_LIMIT_MODE` env (`log` \| `enforce`), both in one module. | |
| A3 | A guard called at the top of `bookings/create` and `appointments`: derive IP (`x-forwarded-for` first hop) and phone (from the parsed body), call `rateLimit` for each key; in `log` mode record-and-continue, in `enforce` mode return 429 with `Retry-After` when either key is over. | |
| A4 | Anchored test mocks `getRedisClient()` (as other suites do) and asserts the guard refuses the N+1th call and allows the Nth; fail-open returns `ok` when the mock throws. | |

## B: Adopt `@upstash/ratelimit` (sliding window)

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | Add `@upstash/ratelimit`; construct two `Ratelimit` instances (per-IP, per-phone) with `slidingWindow(max, "60 s")` on the shared redis client, in `src/lib/rate-limit.ts`. | |
| B2 | = A2 (policy + mode in one module). | |
| B3 | = A3 but calls `limiter.limit(key)`; sliding window smooths the fixed-window burst-at-boundary edge. Fail-open requires wrapping `.limit()` in try/catch (the package throws on redis error). | |
| B4 | Anchored test mocks the `Ratelimit` instances; same N+1th assertion. | |

## C: Limit at routing middleware

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | A limiter in `middleware.ts`/routing middleware, keyed per-IP from headers, applied to the booking route paths before the handler runs. | |
| C2 | Policy + mode as A2. | ⚠️ |
| C3 | Per-phone keying would require reading and re-streaming the request body in middleware before the handler parses it. | ⚠️ |

---

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | The System caps how often an unauthenticated caller may create a booking, bounding SMS, email and Stripe cost | Core goal | ✅ | ✅ | ✅ |
| R1 | A legitimate customer who makes one booking is never blocked | Must-have | ✅ | ✅ | ✅ |
| R2 | Every public path that creates a booking is covered; no limited route has an unlimited twin | Must-have | ✅ | ✅ | ✅ |
| R3 | A caller is identified by something not free to rotate (the phone number) as well as by IP | Must-have | ✅ | ✅ | ❌ |
| R4 | The System can run the limit in log-only mode, then enforce it, without a code change | Must-have | ✅ | ✅ | ✅ |
| R5 | A rate-limit backend failure does not block booking (fail-open), and that choice is explicit | Must-have | ✅ | ✅ | ✅ |
| R6 | A refused caller receives HTTP 429 with a retry hint, not a generic error | Should-have | ✅ | ✅ | ✅ |
| R7 | One criterion proves the N+1th call in a window is refused, without a live Redis in CI | Must-have | ✅ | ✅ | ❌ |

**Notes:**
- C fails R3: the phone is in the request body, which routing middleware does not parse; keying per-phone
  there means reading and re-streaming the body before the handler, which the other shapes avoid.
- C fails R7: a middleware limiter is exercised by an integration request, not a unit test of a guard
  function, so the per-criterion browserless proof is awkward.
- A and B both pass. The choice is judgment, not fit: **A** reuses the exact house pattern (S3), adds no
  dependency, and inherits the fail-open behaviour already in the tree; **B** is the audit's literal
  suggestion and gives a true sliding window (no fixed-window burst at the boundary) at the cost of a new
  dependency and a pattern the codebase does not yet use. A fixed window at these volumes is adequate — the
  goal is a cost ceiling, not precise fairness.

---

## Decisions owed (owner)

| ID | Decision | Options | Recommendation |
|----|----------|---------|----------------|
| D1 | Rigor | spec-anchored / light | 🟡 **spec-anchored.** UC-7, AC-47 to AC-53. |
| D2 | Mechanism | A / B | 🟡 **A (house fixed-window).** No new dependency; reuses the fail-open precedent. |
| D3 | Scope | one route / both / both + manage | 🟡 **Both booking-create routes** (`bookings/create` + `appointments`). |
| D4 | Keys | IP / phone / both | 🟡 **Both** (IP first gate, phone cost-bearing identity). |
| D5 | Policy numbers | loose / tight / later | 🟡 **Loose:** per-IP 5/min + 20/hour, per-phone 3/hour. Tune during log-only. |
| D6 | Rollout | enforce now / log-only then enforce | 🟡 **Log-only one week, then enforce** via `RATE_LIMIT_MODE`. |
| D7 | Fail mode | fail-open / fail-closed | 🟡 **Fail-open** — never block a paying customer on a limiter fault. |

## Not in scope

- `availability` and `search` (reads; no SMS/email/Stripe cost) — S6.
- `manage/[token]/*` unless D3 widens — the token is itself a capability guard.
- Better Auth's limiter and `connect-prompt-event` (already limited).
- Any change to `createAppointment` behaviour.


---

## Breadboard (Detail A)

### Non-UI Affordances

| ID | Affordance | Place | Wires Out |
|----|------------|-------|-----------|
| N1 | `RATE_LIMIT_POLICY` (per-IP max/window, per-phone max/window) + `RATE_LIMIT_MODE` (`log`\|`enforce`) | `src/lib/rate-limit.ts` | read by N2, N3 |
| N2 | `rateLimit(key, max, windowSeconds)` → `{ ok, remaining, retryAfter }` — `INCR`+`EXPIRE` on `getRedisClient()`, `catch → { ok:true }` (fail-open) | `src/lib/rate-limit.ts` | N4 (redis) |
| N3 | `checkBookingRateLimit(req, phone)` — derive IP from `x-forwarded-for`, call N2 per key; `log` mode records and returns ok; `enforce` mode returns a block result when either key is over | `src/lib/rate-limit.ts` | N2 |
| N4 | `getRedisClient()` (existing) | `src/lib/redis.ts` | Upstash |
| N5 | `bookings/create` POST — calls N3 before `createAppointment`; on block returns 429 + `Retry-After` | route | N3, createAppointment |
| N6 | `appointments` POST — same guard before `createAppointment` | route | N3, createAppointment |

```mermaid
flowchart TB
    subgraph rl["PLACE: src/lib/rate-limit.ts"]
        N1["N1: POLICY + MODE"]
        N2["N2: rateLimit() INCR+EXPIRE, fail-open"]
        N3["N3: checkBookingRateLimit(req, phone)"]
    end
    subgraph routes["PLACE: booking-create routes"]
        N5["N5: bookings/create POST"]
        N6["N6: appointments POST"]
    end
    N4["N4: getRedisClient()"]

    N5 -->|before createAppointment| N3
    N6 -->|before createAppointment| N3
    N3 --> N2
    N1 -.->|read| N2
    N1 -.->|read| N3
    N2 --> N4

    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    class N1,N2,N3,N4,N5,N6 nonui
```

**Legend:** Grey = code affordances. Solid = calls. Dashed = reads.

## Slices

One vertical slice. The limiter module, both route guards and the test ship together; the log→enforce
switch is an operator env flip, not a second slice.

| Slice | Scope | Demo |
|-------|-------|------|
| V1 | A1 to A4 | With `RATE_LIMIT_MODE=enforce`, the 6th booking-create call in a minute from one IP returns 429 with `Retry-After`; the 5th succeeds. With `MODE=log`, all succeed and a would-block line is logged. A redis outage lets every call through. |

Plan: [V1-plan.md](./V1-plan.md). Criteria AC-47 to AC-53.


---

## RETRO note (2026-10-26)

- **F4**: `rateLimit` ships `{ ok, retryAfter }`; A1/N2's `remaining` was dropped (dead field). EVOLUTION, PLAN layer.
- **F5**: the guard runs **after** validation and phone normalization, not "at the top" as A3 said; the V1 plan already corrected this and the code follows it. The per-phone key needs the normalized phone, and a malformed body costs no Redis call. EVOLUTION, improvement.
- **F1–F3** (coverage gaps): see `docs/signals/drift/rate-limit-booking-wave-1.md` and the contract decision — a V2 to add the criteria is recommended.
