// Anchored test for UC-3 (offer loop never offers a slot that has passed), AC-25 to AC-28.
//
// Anchoring strategy: AC-25 and AC-26 pin the shared `slotHasPassed` predicate (BR-1). AC-27
// proves the defensive guard in `getEligibleCustomers` (BR-2) — it returns before any database
// access, so the mocked db is never touched. AC-28 drives the offer-loop route, the single
// chokepoint every trigger funnels through, and proves a past open slot is expired with no offer
// (BR-2, BR-3, BR-4). The db is mocked so the criteria run without a live Postgres.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { findFirstMock, updateMock, setMock } = vi.hoisted(() => {
  const whereMock = vi.fn(async () => undefined);
  const setMock = vi.fn(() => ({ where: whereMock }));
  const updateMock = vi.fn(() => ({ set: setMock }));
  const findFirstMock = vi.fn();
  return { findFirstMock, updateMock, setMock };
});

vi.mock("@/lib/db", () => ({
  db: {
    query: { slotOpenings: { findFirst: findFirstMock } },
    update: updateMock,
  },
}));

const { slotHasPassed, getEligibleCustomers } = await import(
  "@/lib/slot-recovery"
);
const { POST } = await import("@/app/api/jobs/offer-loop/route");

type OfferLoopResult = {
  success?: boolean;
  skipped?: boolean;
  reason?: string;
};

const makeRequest = (
  body: Record<string, unknown>,
  secret = "test-internal-secret"
): Request =>
  new Request("http://localhost:3000/api/jobs/offer-loop", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-internal-secret": secret,
    },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("INTERNAL_SECRET", "test-internal-secret");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("UC-3 offer loop past-slot guard", () => {
  it("AC-25 treats a slot whose start time is at or before the current time as passed", () => {
    const now = new Date("2026-10-19T12:00:00.000Z");

    // One second before now — passed.
    expect(slotHasPassed(new Date("2026-10-19T11:59:59.000Z"), now)).toBe(true);
    // Exactly now — the boundary is inclusive.
    expect(slotHasPassed(new Date("2026-10-19T12:00:00.000Z"), now)).toBe(true);
  });

  it("AC-26 treats a slot whose start time is in the future as not passed", () => {
    const now = new Date("2026-10-19T12:00:00.000Z");

    expect(slotHasPassed(new Date("2026-10-19T12:00:01.000Z"), now)).toBe(false);
    expect(slotHasPassed(new Date("2026-10-20T12:00:00.000Z"), now)).toBe(false);
  });

  it("AC-27 returns no eligible customer for a past-dated slot opening", async () => {
    const pastStart = new Date(Date.now() - 60 * 60 * 1000);

    // Only `startsAt` is read before the guard returns; the db mock is never reached.
    const result = await getEligibleCustomers({
      startsAt: pastStart,
    } as unknown as Parameters<typeof getEligibleCustomers>[0]);

    expect(result).toEqual([]);
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it("AC-28 expires a past-dated open slot opening and sends no offer, reporting slot_passed", async () => {
    const pastStart = new Date(Date.now() - 60 * 60 * 1000);
    findFirstMock.mockResolvedValue({
      id: "opening-1",
      status: "open",
      priorityExpiresAt: null,
      startsAt: pastStart,
      endsAt: new Date(pastStart.getTime() + 60 * 60 * 1000),
    });

    const response = await POST(makeRequest({ slotOpeningId: "opening-1" }));
    const data = (await response.json()) as OfferLoopResult;

    expect(response.status).toBe(200);
    expect(data).toMatchObject({
      success: true,
      skipped: true,
      reason: "slot_passed",
    });

    // The opening is expired (BR-3), not left open.
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: "expired" })
    );
    // No offer is sent: the guard returns before the offer path runs (BR-2).
  });
});
