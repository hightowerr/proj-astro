import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const {
  cleanupOldAlertsMock,
  dbMock,
  debugScanConflictsForShopMock,
  executeMock,
  groupByMock,
  scanAndDetectConflictsMock,
} = vi.hoisted(() => {
  const executeMock = vi.fn();
  const groupByMock = vi.fn();
  const whereMock = vi.fn(() => ({
    groupBy: groupByMock,
  }));
  const fromMock = vi.fn(() => ({
    where: whereMock,
  }));

  return {
    executeMock,
    groupByMock,
    debugScanConflictsForShopMock: vi.fn(),
    scanAndDetectConflictsMock: vi.fn(),
    cleanupOldAlertsMock: vi.fn(),
    dbMock: {
      execute: executeMock,
      select: vi.fn(() => ({
        from: fromMock,
      })),
    },
  };
});

// #236: a job runs under its lease (src/lib/job-lease.ts). "Held" is a claim that returns null.
const { claimLeaseMock, freeLeaseMock } = vi.hoisted(() => ({
  claimLeaseMock: vi.fn(),
  freeLeaseMock: vi.fn(),
}));

vi.mock("@/lib/job-lease", () => ({
  claimJobLease: claimLeaseMock,
  freeJobLease: freeLeaseMock,
}));

vi.mock("@/lib/db", () => ({
  db: dbMock,
}));

vi.mock("@/lib/calendar-conflicts", () => ({
  scanAndDetectConflicts: scanAndDetectConflictsMock,
  cleanupOldAlerts: cleanupOldAlertsMock,
  debugScanConflictsForShop: debugScanConflictsForShopMock,
}));

const { POST } = await import("./route");

describe("POST /api/jobs/scan-calendar-conflicts", () => {
  const makeRequest = (secret = "test-cron-secret") =>
    new Request("http://localhost:3000/api/jobs/scan-calendar-conflicts", {
      method: "POST",
      headers: {
        "x-cron-secret": secret,
      },
    });

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CRON_SECRET", "test-cron-secret");
    executeMock.mockResolvedValue([]);
    claimLeaseMock.mockResolvedValue("test-holder");
    freeLeaseMock.mockResolvedValue(undefined);
    groupByMock.mockResolvedValue([{ shopId: "shop-1" }]);
    scanAndDetectConflictsMock.mockResolvedValue({
      conflictsDetected: 2,
      alertsCreated: 1,
      alertsAutoResolved: 1,
    });
    debugScanConflictsForShopMock.mockResolvedValue({
      shopId: "shop-1",
      timezone: "UTC",
      futureAppointmentCount: 1,
      datesScanned: 1,
      calendarEventsFetched: 1,
      comparisons: 1,
      overlapsDetected: 0,
      decisionLimit: 200,
      decisionsTruncated: false,
      decisions: [],
      dates: [],
    });
    cleanupOldAlertsMock.mockResolvedValue(3);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 401 when CRON_SECRET is invalid", async () => {
    const response = await POST(makeRequest("wrong-secret"));

    expect(response.status).toBe(401);
  });

  it("returns 500 when CRON_SECRET is missing", async () => {
    vi.stubEnv("CRON_SECRET", "");

    const response = await POST(makeRequest("whatever"));
    expect(response.status).toBe(500);
  });

  it("returns skipped when the job lease is already held", async () => {
    claimLeaseMock.mockResolvedValueOnce(null);

    const response = await POST(makeRequest());
    const body = (await response.json()) as { skipped: boolean; reason: string };

    expect(response.status).toBe(200);
    expect(body).toEqual({ skipped: true, reason: "locked" });
    expect(scanAndDetectConflictsMock).not.toHaveBeenCalled();
  });

  it("scans shops, aggregates totals, and runs cleanup", async () => {
    groupByMock.mockResolvedValue([{ shopId: "shop-1" }, { shopId: "shop-2" }]);
    scanAndDetectConflictsMock
      .mockResolvedValueOnce({
        conflictsDetected: 2,
        alertsCreated: 1,
        alertsAutoResolved: 1,
      })
      .mockResolvedValueOnce({
        conflictsDetected: 1,
        alertsCreated: 1,
        alertsAutoResolved: 0,
      });
    cleanupOldAlertsMock.mockResolvedValue(4);

    const response = await POST(makeRequest());
    const body = (await response.json()) as {
      success: boolean;
      shopsProcessed: number;
      shopsErrored: number;
      conflictsDetected: number;
      alertsCreated: number;
      alertsAutoResolved: number;
      alertsCleaned: number;
    };

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.shopsProcessed).toBe(2);
    expect(body.shopsErrored).toBe(0);
    expect(body.conflictsDetected).toBe(3);
    expect(body.alertsCreated).toBe(2);
    expect(body.alertsAutoResolved).toBe(1);
    expect(body.alertsCleaned).toBe(4);
    expect(scanAndDetectConflictsMock).toHaveBeenCalledWith("shop-1");
    expect(scanAndDetectConflictsMock).toHaveBeenCalledWith("shop-2");
    expect(cleanupOldAlertsMock).toHaveBeenCalledTimes(1);
  });

  it("continues processing when one shop scan fails", async () => {
    groupByMock.mockResolvedValue([{ shopId: "shop-1" }, { shopId: "shop-2" }]);
    scanAndDetectConflictsMock
      .mockRejectedValueOnce(new Error("calendar api down"))
      .mockResolvedValueOnce({
        conflictsDetected: 0,
        alertsCreated: 0,
        alertsAutoResolved: 0,
      });
    cleanupOldAlertsMock.mockResolvedValue(0);

    const response = await POST(makeRequest());
    const body = (await response.json()) as {
      success: boolean;
      shopsProcessed: number;
      shopsErrored: number;
    };

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.shopsProcessed).toBe(1);
    expect(body.shopsErrored).toBe(1);
  });

  it("returns debug report when debug mode is enabled", async () => {
    debugScanConflictsForShopMock.mockResolvedValueOnce({
      shopId: "shop-1",
      timezone: "UTC",
      futureAppointmentCount: 1,
      datesScanned: 1,
      calendarEventsFetched: 1,
      comparisons: 1,
      overlapsDetected: 0,
      decisionLimit: 5,
      decisionsTruncated: false,
      decisions: [],
      dates: [],
    });

    const request = new Request(
      "http://localhost:3000/api/jobs/scan-calendar-conflicts?debug=1&debugLimit=5",
      {
        method: "POST",
        headers: {
          "x-cron-secret": "test-cron-secret",
        },
      }
    );

    const response = await POST(request);
    const body = (await response.json()) as {
      debug?: {
        enabled: boolean;
        decisionLimit: number;
        shops: Array<{ shopId: string; report?: { decisionLimit: number } }>;
      };
    };

    expect(response.status).toBe(200);
    expect(body.debug?.enabled).toBe(true);
    expect(body.debug?.decisionLimit).toBe(5);
    expect(body.debug?.shops).toHaveLength(1);
    expect(body.debug?.shops[0]?.shopId).toBe("shop-1");
    expect(body.debug?.shops[0]?.report?.decisionLimit).toBe(5);
    expect(debugScanConflictsForShopMock).toHaveBeenCalledWith("shop-1", 5);
  });
});
