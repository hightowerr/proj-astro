/* eslint-disable import/order */
// Anchored test for UC-2 (scheduler executes a background job), AC-16 to AC-24.
//
// Anchoring strategy: AC-16 to AC-21 and AC-23 exercise the shared transport, which is the
// system's authorization for every job. AC-22 then proves that every job endpoint goes
// through that transport and answers both methods, so the two together cover all 11 routes
// without importing eleven dependency trees per criterion.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { authorizeCronRequest, defineCronRoute } from "@/lib/cron-route";

const SECRET = "test-cron-secret-value";
const JOBS_DIR = path.join(process.cwd(), "src/app/api/jobs");

// offer-loop is called in process behind x-internal-secret, and
// resend-booking-confirmation is a verification helper. Neither is a scheduled job.
const NOT_CRON_JOBS = new Set(["offer-loop", "resend-booking-confirmation"]);

const jobNames = (): string[] =>
  readdirSync(JOBS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !NOT_CRON_JOBS.has(entry.name))
    .map((entry) => entry.name)
    .sort();

const request = (headers: Record<string, string> = {}): Request =>
  new Request("https://showup.dev/api/jobs/example", { headers });

let originalSecret: string | undefined;

beforeEach(() => {
  originalSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = SECRET;
});

afterEach(() => {
  if (originalSecret === undefined) {
    delete process.env.CRON_SECRET;
  } else {
    process.env.CRON_SECRET = originalSecret;
  }
  vi.restoreAllMocks();
});

describe("UC-2 cron execution", () => {
  it("AC-16 runs a job when the scheduler presents a valid bearer token", async () => {
    const handler = vi.fn(async () => Response.json({ ran: true }));
    const route = defineCronRoute(handler);

    const response = await route.GET(
      request({ authorization: `Bearer ${SECRET}` })
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ran: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("AC-17 runs a job when an operator presents a valid custom header", async () => {
    const handler = vi.fn(async () => Response.json({ ran: true }));
    const route = defineCronRoute(handler);

    const response = await route.POST(request({ "x-cron-secret": SECRET }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ran: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("AC-18 refuses a request that presents no secret", async () => {
    const response = await defineCronRoute(
      vi.fn(async () => Response.json({ ran: true }))
    ).GET(request());

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: "Unauthorized" });
  });

  it("AC-19 refuses a request that presents a secret which does not match", async () => {
    const wrongBearer = await defineCronRoute(
      vi.fn(async () => Response.json({ ran: true }))
    ).GET(request({ authorization: "Bearer not-the-secret" }));
    const wrongHeader = await defineCronRoute(
      vi.fn(async () => Response.json({ ran: true }))
    ).POST(request({ "x-cron-secret": "not-the-secret" }));

    expect(wrongBearer.status).toBe(401);
    expect(wrongHeader.status).toBe(401);

    // A secret of a different length must be refused, not throw.
    const shortSecret = await defineCronRoute(
      vi.fn(async () => Response.json({ ran: true }))
    ).POST(request({ "x-cron-secret": "short" }));

    expect(shortSecret.status).toBe(401);
  });

  it("AC-20 refuses every request when the environment holds no cron secret", async () => {
    delete process.env.CRON_SECRET;
    const handler = vi.fn(async () => Response.json({ ran: true }));
    const route = defineCronRoute(handler);

    const getResponse = await route.GET(
      request({ authorization: `Bearer ${SECRET}` })
    );
    const postResponse = await route.POST(request({ "x-cron-secret": SECRET }));

    expect(getResponse.status).toBe(500);
    expect(postResponse.status).toBe(500);
    await expect(getResponse.json()).resolves.toEqual({
      error: "CRON_SECRET not configured",
    });
    expect(handler).not.toHaveBeenCalled();
  });

  it("AC-21 performs no work when it refuses a request", async () => {
    const handler = vi.fn(async () => Response.json({ ran: true }));
    const route = defineCronRoute(handler);

    await route.GET(request());
    await route.POST(request({ "x-cron-secret": "not-the-secret" }));
    await route.GET(request({ authorization: "Bearer not-the-secret" }));

    delete process.env.CRON_SECRET;
    await route.POST(request({ "x-cron-secret": SECRET }));

    expect(handler).not.toHaveBeenCalled();
  });

  it("AC-22 answers both request methods on every job endpoint", async () => {
    const names = jobNames();
    expect(names.length).toBeGreaterThanOrEqual(11);

    for (const name of names) {
      const source = readFileSync(
        path.join(JOBS_DIR, name, "route.ts"),
        "utf-8"
      );

      // Every job reaches the scheduler through the shared transport, which is what
      // makes a one-method route impossible to ship (#118).
      expect(source, `${name} does not use the shared cron transport`).toContain(
        "defineCronRoute"
      );

      const routeModule: Record<string, unknown> = await import(
        `@/app/api/jobs/${name}/route`
      );

      expect(typeof routeModule.GET, `${name} GET`).toBe("function");
      expect(typeof routeModule.POST, `${name} POST`).toBe("function");
    }
  });

  it("AC-24 schedules the eleven jobs cleared to run, and no other job", () => {
    const scheduled = (
      JSON.parse(readFileSync(path.join(process.cwd(), "vercel.json"), "utf-8"))
        .crons as Array<{ path: string }>
    )
      .map((cron) => cron.path)
      .sort();

    // BR-6 cleared by UC-3 (#120): expire-offers, expire-pending-recoveries scheduled.
    // BR-5 cleared by the history floor (UC-4, #128): resolve-outcomes and
    // expire-confirmations scheduled behind JOBS_HISTORY_FLOOR. connect-reengagement
    // is scheduled after the product decision (#128 follow-up); it is window-bounded
    // (24-48h) and deduped. No job remains held.
    expect(scheduled).toEqual(
      [
        "/api/jobs/connect-reengagement",
        "/api/jobs/expire-confirmations",
        "/api/jobs/expire-offers",
        "/api/jobs/expire-pending-recoveries",
        "/api/jobs/recompute-no-show-stats",
        "/api/jobs/recompute-scores",
        "/api/jobs/resolve-outcomes",
        "/api/jobs/scan-calendar-conflicts",
        "/api/jobs/send-confirmations",
        "/api/jobs/send-email-reminders",
        "/api/jobs/send-reminders",
      ].sort()
    );
  });
});

describe("UC-2 cron execution, lock behaviour", () => {
  it("AC-23 reports a skipped run when another run holds the same job's lock", async () => {
    vi.resetModules();

    vi.doMock("@/lib/db", () => ({
      db: { execute: vi.fn(async () => [{ locked: false }]) },
    }));
    vi.doMock("@/lib/messages", () => ({
      sendAppointmentReminderSMS: vi.fn(),
    }));
    vi.doMock("@/lib/queries/appointments", () => ({
      findHighRiskAppointments: vi.fn(async () => []),
    }));

    process.env.CRON_SECRET = SECRET;

    const route = (await import("@/app/api/jobs/send-reminders/route")) as {
      GET: (req: Request) => Promise<Response>;
    };

    const response = await route.GET(
      request({ authorization: `Bearer ${SECRET}` })
    );

    await expect(response.json()).resolves.toEqual({
      skipped: true,
      reason: "locked",
    });

    vi.doUnmock("@/lib/db");
    vi.doUnmock("@/lib/messages");
    vi.doUnmock("@/lib/queries/appointments");
    vi.resetModules();
  });
});

describe("UC-2 transport, direct", () => {
  it("authorizeCronRequest returns null for an authorized caller", () => {
    expect(
      authorizeCronRequest(request({ authorization: `Bearer ${SECRET}` }))
    ).toBeNull();
    expect(authorizeCronRequest(request({ "x-cron-secret": SECRET }))).toBeNull();
  });
});
