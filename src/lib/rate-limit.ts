import { getRedisClient } from "@/lib/redis";

// UC-7 (#140): rate limit the public booking-create routes so one caller cannot
// run up SMS/email/Stripe cost or spam a customer's phone. Reuses the house
// fixed-window pattern (INCR + EXPIRE, fail-open) from connect-prompt-event.

export type RateLimitMode = "log" | "enforce";

// Default "log": a fail-safe. Enforcement is switched on by the operator after a
// week of watching would-block logs, with no code change.
export function getRateLimitMode(): RateLimitMode {
  return process.env.RATE_LIMIT_MODE === "enforce" ? "enforce" : "log";
}

type Window = { max: number; windowSeconds: number };

// Loose starting policy (owner decision D5, 2026-10-25); tune during the
// log-only week. IP is the cheap first gate; phone is the cost-bearing identity.
export const RATE_LIMIT_POLICY: { ip: Window[]; phone: Window[] } = {
  ip: [
    { max: 5, windowSeconds: 60 },
    { max: 20, windowSeconds: 60 * 60 },
  ],
  phone: [{ max: 3, windowSeconds: 60 * 60 }],
};

export type RateResult = { ok: boolean; retryAfter: number };

/**
 * One fixed-window counter. INCR, set the TTL on first hit, allow while count is
 * within max. Fail-open on any Redis error — the limiter must never be the reason
 * a paying customer cannot book (UC-7 BR-5).
 */
export async function rateLimit(
  key: string,
  max: number,
  windowSeconds: number
): Promise<RateResult> {
  try {
    const redis = getRedisClient();
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, windowSeconds);
    }
    if (count <= max) {
      return { ok: true, retryAfter: 0 };
    }
    const ttl = await redis.ttl(key);
    return { ok: false, retryAfter: ttl > 0 ? ttl : windowSeconds };
  } catch {
    return { ok: true, retryAfter: 0 };
  }
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}

/**
 * Rate-limit a public booking-create call by IP and by phone. In "log" mode it
 * records a would-block event and allows the call; in "enforce" mode it refuses
 * an over-cap caller. Both booking-create routes call this before any side effect
 * (UC-7 BR-6).
 */
export async function checkBookingRateLimit(
  req: Request,
  phone: string | undefined
): Promise<RateResult> {
  const ip = clientIp(req);
  const checks: Array<{ kind: string; result: RateResult }> = [];

  for (const { max, windowSeconds } of RATE_LIMIT_POLICY.ip) {
    checks.push({
      kind: `ip:${windowSeconds}s`,
      result: await rateLimit(`rl:book:ip:${ip}:${windowSeconds}`, max, windowSeconds),
    });
  }
  if (phone) {
    for (const { max, windowSeconds } of RATE_LIMIT_POLICY.phone) {
      checks.push({
        kind: `phone:${windowSeconds}s`,
        result: await rateLimit(`rl:book:phone:${phone}:${windowSeconds}`, max, windowSeconds),
      });
    }
  }

  const breached = checks.filter((c) => !c.result.ok);
  if (breached.length === 0) {
    return { ok: true, retryAfter: 0 };
  }

  const retryAfter = Math.max(...breached.map((c) => c.result.retryAfter));
  const mode = getRateLimitMode();
  console.warn("[rate-limit] booking would-block", {
    mode,
    ip,
    breached: breached.map((c) => c.kind),
    retryAfter,
  });

  if (mode === "enforce") {
    return { ok: false, retryAfter };
  }
  return { ok: true, retryAfter: 0 };
}

/**
 * The booking page's payment-status poll (#241, VERIFY F1) has its own counter, so it
 * never spends the Customer's booking-create budget. One payment polls up to eleven
 * times in ten seconds; 30 a minute per IP leaves room for a few payments at once on
 * a shared connection. Same mode as the booking guard: "log" records, "enforce" refuses.
 */
export const PAYMENT_STATUS_RATE_LIMIT: Window = { max: 30, windowSeconds: 60 };

export async function checkPaymentStatusRateLimit(req: Request): Promise<RateResult> {
  const ip = clientIp(req);
  const { max, windowSeconds } = PAYMENT_STATUS_RATE_LIMIT;
  const result = await rateLimit(`rl:paystatus:ip:${ip}:${windowSeconds}`, max, windowSeconds);
  if (result.ok) {
    return result;
  }
  const mode = getRateLimitMode();
  console.warn("[rate-limit] payment-status would-block", { mode, ip, retryAfter: result.retryAfter });
  return mode === "enforce" ? result : { ok: true, retryAfter: 0 };
}
