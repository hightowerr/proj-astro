// Anchored test for UC-2 job leases (#236), AC-125 to AC-131.
//
// AC-125 to AC-129 and AC-131 are DB-backed: they drive the real cron factory with a stub
// job body, against the real job_leases table, so a lease that outlives its run fails
// here. AC-23, which this file replaces, mocked the lock answer and could not see that.
// Each test uses its own lease name, so a staging run of a real job (#239: tests share the
// staging database) never meets these rows.
//
// AC-130 pins universal adoption (pattern guard-by-construction): every scheduled job
// route names its lease, and no job route takes a session advisory lock.
import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { requirePostgresUrl } from "@/test/db-test-guard";

const hasPostgresUrl = Boolean(requirePostgresUrl("tests/anchored/uc-2-job-leases.test.ts"));

const [{ db }, { jobLeases }, { defineCronRoute }, { claimJobLease, freeJobLease, JOB_LEASE_TTL_MS }] =
  await Promise.all([
    import("@/lib/db"),
    import("@/lib/schema"),
    import("@/lib/cron-route"),
    import("@/lib/job-lease"),
  ]);

const describeIf = hasPostgresUrl ? describe : describe.skip;

const SECRET = "uc2-lease-cron-secret";
const JOBS_DIR = path.join(process.cwd(), "src/app/api/jobs");
// Not scheduled jobs (UC-2 AC-22): neither goes through the cron factory.
const NOT_CRON_JOBS = new Set(["offer-loop", "resend-booking-confirmation"]);

const used: string[] = [];
const leaseName = (): string => {
  const name = `uc2-lease-test-${randomUUID()}`;
  used.push(name);
  return name;
};

const authorized = (): Request =>
  new Request("https://showup.dev/api/jobs/example", {
    headers: { authorization: `Bearer ${SECRET}` },
  });

const readLease = async (job: string) =>
  db.query.jobLeases.findFirst({ where: (t, { eq }) => eq(t.job, job) });

describeIf("UC-2 job leases (#236)", () => {
  beforeAll(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
  });

  afterEach(async () => {
    for (const job of used.splice(0)) {
      await db.delete(jobLeases).where(eq(jobLeases.job, job));
    }
  });

  it("AC-125 System runs a job when no run holds its lease, and frees the lease when the run ends", async () => {
    const job = leaseName();
    let heldDuringRun: string | undefined;
    const route = defineCronRoute(
      async () => {
        heldDuringRun = (await readLease(job))?.holder;
        return Response.json({ ran: true });
      },
      { lease: job }
    );

    const response = await route.GET(authorized());

    await expect(response.json()).resolves.toEqual({ ran: true });
    expect(heldDuringRun).toBeTruthy();
    expect(await readLease(job)).toBeUndefined();
  });

  it("AC-126 System reports a skipped run and does no work while another run holds an unexpired lease", async () => {
    const job = leaseName();
    const otherHolder = randomUUID();
    const expiresAt = new Date(Date.now() + 10 * 60_000);
    await db.insert(jobLeases).values({ job, holder: otherHolder, acquiredAt: new Date(), expiresAt });
    const handler = vi.fn(async () => Response.json({ ran: true }));

    const response = await defineCronRoute(handler, { lease: job }).GET(authorized());

    await expect(response.json()).resolves.toEqual({ skipped: true, reason: "locked" });
    expect(handler).not.toHaveBeenCalled();
    // The other run's lease is left exactly as it was (UC-2 failure postcondition).
    const row = await readLease(job);
    expect(row?.holder).toBe(otherHolder);
    expect(row?.expiresAt.getTime()).toBe(expiresAt.getTime());
  });

  it("AC-127 System takes over an expired lease and runs the job", async () => {
    const job = leaseName();
    const crashedHolder = randomUUID();
    await db.insert(jobLeases).values({
      job,
      holder: crashedHolder,
      acquiredAt: new Date(Date.now() - 20 * 60_000),
      expiresAt: new Date(Date.now() - 5 * 60_000),
    });
    let holderDuringRun: string | undefined;
    const route = defineCronRoute(
      async () => {
        holderDuringRun = (await readLease(job))?.holder;
        return Response.json({ ran: true });
      },
      { lease: job }
    );

    const response = await route.GET(authorized());

    await expect(response.json()).resolves.toEqual({ ran: true });
    expect(holderDuringRun).toBeTruthy();
    expect(holderDuringRun).not.toBe(crashedHolder);
    expect(await readLease(job)).toBeUndefined();
  });

  it("AC-128 System frees the lease when the job's work fails", async () => {
    const job = leaseName();
    const route = defineCronRoute(
      async () => {
        throw new Error("job body failed");
      },
      { lease: job }
    );

    await expect(route.GET(authorized())).rejects.toThrow("job body failed");
    expect(await readLease(job)).toBeUndefined();

    // The next run is not blocked.
    const next = await defineCronRoute(async () => Response.json({ ran: true }), {
      lease: job,
    }).GET(authorized());
    await expect(next.json()).resolves.toEqual({ ran: true });
  });

  it("AC-129 System leaves another run's lease in place when a run frees its own", async () => {
    const job = leaseName();
    const lateHolder = randomUUID();
    // A run whose lease expired: a newer run takes it over, then the late run finishes.
    await db.insert(jobLeases).values({
      job,
      holder: lateHolder,
      acquiredAt: new Date(Date.now() - 20 * 60_000),
      expiresAt: new Date(Date.now() - 5 * 60_000),
    });
    const newHolder = await claimJobLease(job);
    expect(newHolder).toBeTruthy();

    await freeJobLease(job, lateHolder);

    expect((await readLease(job))?.holder).toBe(newHolder);
  });

  it("AC-130 System builds every scheduled job route with a named lease, and no job route takes a session lock", () => {
    const jobs = readdirSync(JOBS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !NOT_CRON_JOBS.has(entry.name))
      .map((entry) => entry.name);
    // Twelve scheduled jobs since #241 added sync-stale-payments.
    expect(jobs.length).toBe(12);

    for (const name of jobs) {
      const source = readFileSync(path.join(JOBS_DIR, name, "route.ts"), "utf-8");
      expect(source, `${name} does not name its lease`).toMatch(
        new RegExp(`defineCronRoute\\(run, \\{\\s*lease: "${name}"`)
      );
      expect(source, `${name} still takes a session advisory lock`).not.toMatch(
        /pg_(try_)?advisory_(xact_)?(un)?lock\(/
      );
    }
  });

  it("AC-131 Operator reads the job, holder and expiry of a held lease", async () => {
    const job = leaseName();
    let seen: { job: string; holder: string; expiresAt: Date } | undefined;
    const before = Date.now();
    await defineCronRoute(
      async () => {
        const [row] = await db
          .select({ job: jobLeases.job, holder: jobLeases.holder, expiresAt: jobLeases.expiresAt })
          .from(jobLeases)
          .where(eq(jobLeases.job, job));
        seen = row;
        return Response.json({ ran: true });
      },
      { lease: job }
    ).GET(authorized());

    expect(seen?.job).toBe(job);
    expect(seen?.holder).toMatch(/^[0-9a-f-]{36}$/);
    // BR-8 / decision D2: the lease is a fixed 15 minutes. Compare with the literal, not
    // the constant, or a shorter TTL would pass (#236 VERIFY F1).
    const FIFTEEN_MINUTES = 15 * 60_000;
    expect(JOB_LEASE_TTL_MS).toBe(FIFTEEN_MINUTES);
    const ttl = (seen?.expiresAt.getTime() ?? 0) - before;
    expect(ttl).toBeGreaterThan(FIFTEEN_MINUTES - 60_000);
    expect(ttl).toBeLessThanOrEqual(FIFTEEN_MINUTES + 60_000);
  });
});
