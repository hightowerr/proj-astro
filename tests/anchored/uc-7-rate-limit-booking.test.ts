// Anchored test for UC-7 (rate limit on public booking writes), AC-47 to AC-53. #140.
//
// AC-47 to AC-51 unit-test the real limiter with getRedisClient mocked by an
// in-memory store, so no live Redis is needed. AC-52 asserts both booking-create
// routes call the guard before createAppointment (source-level, no unlimited
// twin). AC-53 drives the real appointments route to a 429.
import { readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// In-memory redis backing the limiter. Reset per test; `redisThrows` forces the
// fail-open path (AC-51).
const store = new Map<string, number>();
const ttlStore = new Map<string, number>();
let redisThrows = false;

vi.mock("@/lib/redis", () => ({
  getRedisClient: () => {
    if (redisThrows) throw new Error("redis down");
    return {
      incr: async (k: string) => {
        if (redisThrows) throw new Error("redis down");
        const n = (store.get(k) ?? 0) + 1;
        store.set(k, n);
        return n;
      },
      expire: async (k: string, s: number) => {
        ttlStore.set(k, s);
        return 1;
      },
      ttl: async (k: string) => ttlStore.get(k) ?? -1,
    };
  },
}));

// Route data deps mocked so the appointments route imports without a DB and its
// success path is never reached in AC-53 (the guard refuses first).
vi.mock("@/lib/queries/shops", () => ({
  getShopBySlug: vi.fn(async () => ({
    id: "shop_1",
    slug: "trimz",
    subscriptionStatus: "active",
    trialEndsAt: null,
    createdAt: new Date(),
    stripeOnboardingStatus: "complete",
  })),
}));
const createAppointmentMock = vi.fn();
vi.mock("@/lib/queries/appointments", () => ({
  createAppointment: createAppointmentMock,
  getBookingSettingsForShop: vi.fn(),
  InvalidSlotError: class extends Error {},
  ShopClosedError: class extends Error {},
  SlotTakenError: class extends Error {},
}));
vi.mock("@/lib/messages", () => ({
  sendBookingConfirmationSMS: vi.fn(),
  sendBookingConfirmationEmail: vi.fn(),
}));
vi.mock("@/lib/manage-tokens", () => ({ createManageToken: vi.fn() }));
vi.mock("@/lib/queries/event-types", () => ({ getEventTypeById: vi.fn() }));
vi.mock("@/lib/stripe", () => ({ stripeIsMocked: vi.fn(() => true) }));
vi.mock("@/lib/calendar-conflicts", () => ({
  validateBookingConflict: vi.fn(),
  CalendarConflictError: class extends Error {},
}));

const { checkBookingRateLimit, rateLimit } = await import("@/lib/rate-limit");

const req = (ip: string): Request =>
  new Request("https://showup.dev/api/appointments", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
  });

beforeEach(() => {
  store.clear();
  ttlStore.clear();
  redisThrows = false;
  createAppointmentMock.mockReset();
  delete process.env.RATE_LIMIT_MODE;
});

afterEach(() => {
  delete process.env.RATE_LIMIT_MODE;
});

describe("UC-7 rate limit on public booking writes", () => {
  it("AC-47 refuses a call over the per-IP cap within the window, in enforce mode", async () => {
    process.env.RATE_LIMIT_MODE = "enforce";
    const r = req("1.2.3.4");
    // Policy: per-IP 5/min. The 6th call in the window is over.
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await checkBookingRateLimit(r, undefined));
    expect(results.slice(0, 5).every((x) => x.ok)).toBe(true);
    expect(results[5]?.ok).toBe(false);
    expect(results[5]?.retryAfter).toBeGreaterThan(0);
  });

  it("AC-48 refuses a call over the per-phone cap within the window, in enforce mode", async () => {
    process.env.RATE_LIMIT_MODE = "enforce";
    const phone = "+447911123456";
    // Policy: per-phone 3/hour. Vary the IP so only the phone cap can trip.
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await checkBookingRateLimit(req(`10.0.0.${i}`), phone));
    expect(results.slice(0, 3).every((x) => x.ok)).toBe(true);
    expect(results[3]?.ok).toBe(false);
  });

  it("AC-49 allows a call within both caps", async () => {
    process.env.RATE_LIMIT_MODE = "enforce";
    const r = await checkBookingRateLimit(req("5.6.7.8"), "+447911999999");
    expect(r.ok).toBe(true);
    expect(r.retryAfter).toBe(0);
  });

  it("AC-50 allows every call while the mode is log-only", async () => {
    process.env.RATE_LIMIT_MODE = "log";
    const r = req("9.9.9.9");
    const results = [];
    for (let i = 0; i < 8; i++) results.push(await checkBookingRateLimit(r, undefined));
    expect(results.every((x) => x.ok)).toBe(true);
  });

  it("AC-51 allows the call when the rate-limit backend fails (fail-open)", async () => {
    process.env.RATE_LIMIT_MODE = "enforce";
    redisThrows = true;
    const single = await rateLimit("rl:book:ip:1.1.1.1:60", 1, 60);
    expect(single.ok).toBe(true);
    const guarded = await checkBookingRateLimit(req("1.1.1.1"), "+447911123456");
    expect(guarded.ok).toBe(true);
  });

  it("AC-52 applies the limiter to both booking-create routes", () => {
    const routes = [
      "src/app/api/bookings/create/route.ts",
      "src/app/api/appointments/route.ts",
    ];
    for (const rel of routes) {
      const src = readFileSync(path.join(process.cwd(), rel), "utf8");
      expect(src).toContain("checkBookingRateLimit(req, phone)");
      // The guard must run before the booking is created, or it is a no-op.
      expect(src.indexOf("checkBookingRateLimit(req, phone)")).toBeLessThan(
        src.indexOf("createAppointment({")
      );
    }
  });

  it("AC-53 answers a refused call with HTTP 429 and a retry hint", async () => {
    process.env.RATE_LIMIT_MODE = "enforce";
    // Seed the per-IP minute window at its cap so the route's guard call trips.
    store.set("rl:book:ip:2.2.2.2:60", 5);
    ttlStore.set("rl:book:ip:2.2.2.2:60", 42);

    const { POST } = await import("@/app/api/appointments/route");
    const res = await POST(
      new Request("https://showup.dev/api/appointments", {
        method: "POST",
        headers: { "x-forwarded-for": "2.2.2.2", "content-type": "application/json" },
        body: JSON.stringify({
          shop: "trimz",
          startsAt: "2026-12-01T10:00:00.000Z",
          customer: {
            fullName: "Test Customer",
            phone: "+447911123456",
            email: "test@example.com",
          },
        }),
      })
    );
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });

  it("AC-54 logs a would-block event and allows the caller while the mode defaults to log (env unset)", async () => {
    // beforeEach already deletes RATE_LIMIT_MODE, so the unset default is under test:
    // if the default were enforce, the 6th call would be refused and this fails.
    delete process.env.RATE_LIMIT_MODE;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const r = req("6.6.6.6");
      let last;
      for (let i = 0; i < 6; i++) last = await checkBookingRateLimit(r, undefined);
      expect(last?.ok).toBe(true); // default log => allowed (pins F3: unset default is log)
      expect(warn).toHaveBeenCalledWith(
        "[rate-limit] booking would-block",
        expect.objectContaining({ mode: "log" })
      ); // pins F1: BR-4's would-block log half
    } finally {
      warn.mockRestore();
    }
  });

  it("AC-55 answers a refused bookings/create call with HTTP 429 and a retry hint", async () => {
    // F2: bookings/create's refusal must be driven, not just grepped. The Stripe path.
    process.env.RATE_LIMIT_MODE = "enforce";
    store.set("rl:book:ip:3.3.3.3:60", 5);
    ttlStore.set("rl:book:ip:3.3.3.3:60", 30);

    const { POST } = await import("@/app/api/bookings/create/route");
    const res = await POST(
      new Request("https://showup.dev/api/bookings/create", {
        method: "POST",
        headers: { "x-forwarded-for": "3.3.3.3", "content-type": "application/json" },
        body: JSON.stringify({
          shop: "trimz",
          startsAt: "2026-12-01T10:00:00.000Z",
          customer: {
            fullName: "Test Customer",
            phone: "+447911123456",
            email: "test@example.com",
          },
        }),
      })
    );
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("30");
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });
});
