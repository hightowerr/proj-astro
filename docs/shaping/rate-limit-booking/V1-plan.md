# V1 Plan — Rate Limit on Public Booking Writes

**Use case:** [UC-7](../../use-cases/UC-7-rate-limit-booking.md). **Criteria:** AC-47 to AC-53.
**Shape parts:** A1 to A4. **Depends on:** nothing.

## Structure

### New file: `src/lib/rate-limit.ts`

```
RATE_LIMIT_MODE = process.env.RATE_LIMIT_MODE === "enforce" ? "enforce" : "log"   // default log (fail-safe)

RATE_LIMIT_POLICY = {
  ip:    [{ max: 5,  windowSeconds: 60 }, { max: 20, windowSeconds: 3600 }],
  phone: [{ max: 3,  windowSeconds: 3600 }],
}

type RateResult = { ok: boolean; retryAfter: number }

async function hit(key, max, windowSeconds): Promise<RateResult>
  - getRedisClient(); const count = await redis.incr(key)
  - if (count === 1) await redis.expire(key, windowSeconds)
  - ok = count <= max; retryAfter = ok ? 0 : await redis.ttl(key)
  - try/catch → return { ok: true, retryAfter: 0 }   // fail-open (BR-5), matches connect-prompt-event

async function checkBookingRateLimit(req: Request, phone: string | undefined): Promise<RateResult>
  - ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown"
  - run every ip-policy window on key `rl:book:ip:<ip>:<windowSeconds>`
  - run every phone-policy window on key `rl:book:phone:<phone>:<windowSeconds>` when phone present
  - over = any window with ok=false; retryAfter = max retryAfter among the breached windows
  - if (over) { log a would-block line with the breached key and mode }
  - if (over && MODE === "enforce") return { ok:false, retryAfter }
  - return { ok:true, retryAfter:0 }   // log mode and within-cap both allow (BR-3, BR-4)
```

Keep the fail-open `try/catch` shape identical to `connect-prompt-event`'s `isRateLimited`, so the house
pattern stays one pattern.

### Changed: `src/app/api/bookings/create/route.ts` and `src/app/api/appointments/route.ts`

Both parse the body (they already do, for the Zod schema). After the body parses and the phone is known,
before `createAppointment`:

```ts
const rl = await checkBookingRateLimit(req, parsed.data.customer?.phone);
if (!rl.ok) {
  return Response.json(
    { error: "Too many booking attempts. Please try again shortly." },
    { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
  );
}
```

Placed after validation (a malformed body is rejected first) and after any existing auth/shop checks, and
before the first money/message side effect. No other route logic changes (BR-6: both routes, same guard).

### Test: `tests/anchored/uc-7-rate-limit-booking.test.ts`

Mock `@/lib/redis` `getRedisClient` with an in-memory counter map (the pattern UC-3/other suites use), so no
live Redis. The describe block carries **no** AC identifier (criteria-isolation guard). One `it` per AC:

| AC | Case |
|----|------|
| AC-47 | enforce mode; call `checkBookingRateLimit` 6× with one IP, no phone; 6th returns `ok:false` |
| AC-48 | enforce mode; 4th call with one phone (per-phone max 3/hour) returns `ok:false` |
| AC-49 | enforce mode; first call within caps returns `ok:true` |
| AC-50 | log mode; the 6th IP call returns `ok:true` and a would-block line is logged |
| AC-51 | the redis mock throws; `checkBookingRateLimit` returns `ok:true` (fail-open) |
| AC-52 | both route modules import and call `checkBookingRateLimit` before `createAppointment` — assert via a spy on the shared guard, invoked once per route POST with a seeded over-cap state → 429 |
| AC-53 | enforce mode over cap: the route returns status 429 with a `Retry-After` header |

AC-52 and AC-53 drive the real route handlers (POST) with `@/lib/rate-limit` spied/seeded and
`createAppointment` mocked, so they prove the wiring without a DB. AC-47 to AC-51 unit-test the guard.

## Gates

`pnpm check`, `pnpm blocklist`, `pnpm test:anchored` (expect +7 criteria and the isolation guard green).

## Rollout (operator, not code)

Ship with `RATE_LIMIT_MODE` unset (defaults to `log`). After a week watching would-block logs on production,
set `RATE_LIMIT_MODE=enforce` and redeploy. Tune `RATE_LIMIT_POLICY` if the logs show real customers near a cap.

## Risks

| Risk | Handling |
|------|----------|
| `x-forwarded-for` spoofable | IP is the cheap first gate, not the only one; the per-phone cap bounds the actual SMS cost. Documented in the shaping doc R3 note. |
| Phone absent or malformed in body | Guard runs the IP windows regardless; a missing phone skips only the phone windows. |
| A real customer retries a failed payment several times | Policy is loose (5/min IP); the log-only week surfaces any real clipping before enforce. |
