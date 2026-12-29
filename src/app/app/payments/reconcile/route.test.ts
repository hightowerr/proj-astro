// The Reconcile route is a thin caller of the payment-sync module (#241, UC-8 BR-12).
// What a reconcile does to a payment — book it, confirm it once, refund a late success on a
// cancelled booking — is tested against the real database in
// tests/anchored/uc-8-payment-sync.test.ts (AC-132 to AC-134). This file pins the wiring:
// the shop, no age limit, and the reply shape the page reads.
import { beforeEach, describe, expect, it, vi } from "vitest";

const { sweepMock, requireShopAuthMock } = vi.hoisted(() => ({
  sweepMock: vi.fn(),
  requireShopAuthMock: vi.fn(),
}));

vi.mock("@/lib/payment-sync", () => ({ sweepStalePayments: sweepMock }));
vi.mock("@/lib/session", () => ({ requireShopAuth: requireShopAuthMock }));

const { POST } = await import("./route");

describe("POST /app/payments/reconcile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireShopAuthMock.mockResolvedValue({ shop: { id: "shop-1" } });
  });

  it("sweeps this shop's unsettled payments with no age limit and reports the counts", async () => {
    sweepMock.mockResolvedValue({ checked: 4, repaired: 2, errors: ["payment p3: boom"] });

    const response = await POST();

    expect(sweepMock).toHaveBeenCalledWith({ shopId: "shop-1", olderThanMs: 0, limit: 500 });
    await expect(response.json()).resolves.toEqual({
      total: 4,
      updated: 2,
      unchanged: 1,
      errors: ["payment p3: boom"],
    });
  });

  it("reports a skip when Stripe is disabled", async () => {
    sweepMock.mockResolvedValue({ checked: 0, repaired: 0, errors: [], skipped: "Stripe is disabled in test mode" });

    const response = await POST();

    await expect(response.json()).resolves.toEqual({ skipped: true, reason: "Stripe is disabled in test mode" });
  });
});
