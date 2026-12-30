// #241 VERIFY F1: the payment-status poll has its own counter and never spends the
// Customer's booking-create budget.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, number>();
vi.mock("@/lib/redis", () => ({
  getRedisClient: () => ({
    incr: async (key: string) => {
      const next = (store.get(key) ?? 0) + 1;
      store.set(key, next);
      return next;
    },
    expire: async () => 1,
    ttl: async () => 30,
  }),
}));

const { checkPaymentStatusRateLimit, PAYMENT_STATUS_RATE_LIMIT } = await import("@/lib/rate-limit");

const request = () => new Request("https://showup.dev/api/bookings/x/payment-status", {
  method: "POST",
  headers: { "x-forwarded-for": "203.0.113.7" },
});

describe("checkPaymentStatusRateLimit", () => {
  beforeEach(() => {
    store.clear();
    vi.stubEnv("RATE_LIMIT_MODE", "enforce");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("allows one payment's full ten-second poll, and touches no booking key", async () => {
    const results = [];
    for (let i = 0; i < 11; i += 1) results.push(await checkPaymentStatusRateLimit(request()));

    expect(results.every((r) => r.ok)).toBe(true);
    expect([...store.keys()].every((key) => key.startsWith("rl:paystatus:"))).toBe(true);
  });

  it("refuses past its own cap in enforce mode", async () => {
    for (let i = 0; i < PAYMENT_STATUS_RATE_LIMIT.max; i += 1) await checkPaymentStatusRateLimit(request());

    await expect(checkPaymentStatusRateLimit(request())).resolves.toEqual({ ok: false, retryAfter: 30 });
  });
});
