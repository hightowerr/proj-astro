// Anchored test for UC-4 (background jobs respect a history floor), AC-29 to AC-31.
//
// AC-29 and AC-30 are DB-backed: they seed one pre-floor and one post-floor appointment and
// assert the floor excludes the pre-floor row from each job's selection. AC-31 proves the
// fail-closed guard — with no floor configured, each route returns 500 and changes nothing,
// which it does before acquiring a lock or reading a row.
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { requirePostgresUrl } from "@/test/db-test-guard";

// Nothing in this file may send real mail: resolve-outcomes reaches the onboarding
// drips through its finally block, and AC-32 drives the drips directly.
const { sendEmailMock } = vi.hoisted(() => ({
  sendEmailMock: vi.fn(async (_params: { to?: string }) => ({
    success: true as const,
  })),
}));
vi.mock("@/lib/email", () => ({ sendEmail: sendEmailMock }));

const hasPostgresUrl = Boolean(
  requirePostgresUrl("tests/anchored/uc-4-jobs-history-floor.test.ts")
);

const [{ db }, { createShop }, schema, resolveRoute, expireRoute, confirmationLib] =
  await Promise.all([
    import("@/lib/db"),
    import("@/lib/queries/shops"),
    import("@/lib/schema"),
    import("@/app/api/jobs/resolve-outcomes/route"),
    import("@/app/api/jobs/expire-confirmations/route"),
    import("@/lib/confirmation"),
  ]);

const { processOnboardingDrips } = await import("@/lib/onboarding-drips");

const { appointments, customers, payments, shopPolicies, shops, user } = schema;
const { findExpiredConfirmationAppointments } = confirmationLib;

const describeIf = hasPostgresUrl ? describe : describe.skip;

const SECRET = "test-cron-secret";
const FLOOR = new Date("2026-06-01T00:00:00.000Z");
const FLOOR_ISO = FLOOR.toISOString();
// These DB-backed tests share one database with other suites running in parallel, and
// resolve-outcomes selects globally. To stay isolation-safe, seeded rows never become a
// no-show another suite could sweep up: the pre-floor date sits below every suite's floor,
// post-floor rows are paid (resolve to settled), and confirmation rows end in the future so
// resolve-outcomes never selects them.
const BELOW_ALL_FLOORS = new Date("2019-01-01T10:00:00.000Z");
const AFTER_FLOOR_PAST = new Date("2026-09-01T10:00:00.000Z");
// Distinct future ends-at values so the two AC-30 rows do not collide on (shop_id, starts_at).
const FUTURE_A = new Date("2027-09-01T10:00:00.000Z");
const FUTURE_B = new Date("2027-09-02T10:00:00.000Z");
const DEADLINE_BEFORE = new Date("2019-01-01T10:00:00.000Z");
const DEADLINE_AFTER = new Date("2026-09-01T10:00:00.000Z");

let userId: string;
let shopId: string;
let customerId: string;

const insertUser = async (id: string) => {
  await db.insert(user).values({
    id,
    name: "Test User",
    email: `user_${id}@example.com`,
    emailVerified: true,
  });
};

const seedAppointment = async (input: {
  endsAt: Date;
  paid?: boolean;
  confirmationStatus?: "none" | "pending";
  confirmationDeadline?: Date | null;
}) => {
  const [appointment] = await db
    .insert(appointments)
    .values({
      shopId,
      customerId,
      startsAt: new Date(input.endsAt.getTime() - 60 * 60 * 1000),
      endsAt: input.endsAt,
      status: "booked",
      paymentRequired: input.paid === true,
      paymentStatus: input.paid === true ? "paid" : "unpaid",
      financialOutcome: "unresolved",
      confirmationStatus: input.confirmationStatus ?? "none",
      confirmationDeadline: input.confirmationDeadline ?? null,
    })
    .returning({ id: appointments.id });

  if (!appointment) throw new Error("Failed to seed appointment");

  if (input.paid === true) {
    // A captured payment resolves to "settled", never a no-show, so a concurrent
    // resolve-outcomes run in another suite cannot be contaminated by this row.
    await db.insert(payments).values({
      shopId,
      appointmentId: appointment.id,
      provider: "stripe",
      amountCents: 2000,
      currency: "USD",
      status: "succeeded",
      refundedAmountCents: 0,
      attempts: 0,
    });
  }

  return appointment.id;
};

const resolveRequest = () =>
  new Request(
    // The job runs under its one real lease, "resolve-outcomes" (#236); there is no lock id to vary.
    "http://localhost:3000/api/jobs/resolve-outcomes",
    { method: "POST", headers: { "x-cron-secret": SECRET } }
  );

const expireRequest = () =>
  new Request("http://localhost:3000/api/jobs/expire-confirmations", {
    method: "POST",
    headers: { "x-cron-secret": SECRET },
  });

describeIf("UC-4 jobs history floor", () => {
  beforeAll(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(async () => {
    vi.stubEnv("JOBS_HISTORY_FLOOR", FLOOR_ISO);
    userId = randomUUID();
    await insertUser(userId);
    const shop = await createShop({
      ownerUserId: userId,
      name: "Floor Shop",
      slug: `floor-${userId.slice(0, 8)}`,
    });
    shopId = shop.id;
    await db
      .insert(shopPolicies)
      .values({
        shopId,
        currency: "USD",
        paymentMode: "deposit",
        depositAmountCents: 2000,
        resolutionGraceMinutes: 0,
      })
      .onConflictDoNothing();
    customerId = randomUUID();
    await db.insert(customers).values({
      id: customerId,
      shopId,
      fullName: "Floor Customer",
      phone: `+1202${Math.floor(Math.random() * 10_000_000)
        .toString()
        .padStart(7, "0")}`,
      email: `floor_${randomUUID()}@example.com`,
    });
  });

  afterEach(async () => {
    if (shopId) {
      await db.delete(appointments).where(eq(appointments.shopId, shopId));
      await db.delete(customers).where(eq(customers.id, customerId));
      await db.delete(shopPolicies).where(eq(shopPolicies.shopId, shopId));
      await db.delete(shops).where(eq(shops.id, shopId));
    }
    if (userId) {
      await db.delete(user).where(eq(user.id, userId));
    }
  });

  it("AC-29 resolves no appointment that ended before the history floor", async () => {
    // Pre-floor row sits below every suite's floor, so no run ever resolves it.
    const beforeId = await seedAppointment({ endsAt: BELOW_ALL_FLOORS, paid: true });
    // Post-floor row is paid, so it resolves to settled (never a no-show).
    const afterId = await seedAppointment({ endsAt: AFTER_FLOOR_PAST, paid: true });

    const response = await resolveRoute.POST(resolveRequest());
    expect(response.status).toBe(200);

    const beforeRow = await db.query.appointments.findFirst({
      where: (t, { eq: e }) => e(t.id, beforeId),
    });
    const afterRow = await db.query.appointments.findFirst({
      where: (t, { eq: e }) => e(t.id, afterId),
    });

    // Pre-floor appointment is untouched; post-floor appointment is resolved.
    expect(beforeRow?.status).toBe("booked");
    expect(beforeRow?.financialOutcome).toBe("unresolved");
    expect(afterRow?.status).toBe("ended");
    expect(afterRow?.financialOutcome).not.toBe("unresolved");
  });

  it("AC-30 selects no confirmation whose deadline precedes the history floor", async () => {
    // endsAt in the future keeps resolve-outcomes (in any parallel suite) from touching these.
    const beforeId = await seedAppointment({
      endsAt: FUTURE_A,
      confirmationStatus: "pending",
      confirmationDeadline: DEADLINE_BEFORE,
    });
    const afterId = await seedAppointment({
      endsAt: FUTURE_B,
      confirmationStatus: "pending",
      confirmationDeadline: DEADLINE_AFTER,
    });

    const selected = await findExpiredConfirmationAppointments(1000, FLOOR);
    const ids = selected.map((row) => row.appointmentId);

    expect(ids).toContain(afterId);
    expect(ids).not.toContain(beforeId);
  });

  it("AC-31 performs no work and returns 500 when no history floor is configured", async () => {
    vi.stubEnv("JOBS_HISTORY_FLOOR", "");

    const resolveResponse = await resolveRoute.POST(resolveRequest());
    const expireResponse = await expireRoute.POST(expireRequest());

    // Fail-closed: both return 500 before acquiring a lock or reading a row.
    expect(resolveResponse.status).toBe(500);
    expect(expireResponse.status).toBe(500);
    await expect(resolveResponse.json()).resolves.toEqual({
      error: "JOBS_HISTORY_FLOOR not configured",
    });
    await expect(expireResponse.json()).resolves.toEqual({
      error: "JOBS_HISTORY_FLOOR not configured",
    });
  });
  it("AC-32 emails no onboarding drip to a shop created before the history floor", async () => {
    const DAY = 24 * 60 * 60 * 1000;
    const now = new Date();
    const todayUTC = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );
    // Floor two days back: the 3-day-old shop is pre-floor, the 1-day-old shop is not.
    vi.stubEnv("JOBS_HISTORY_FLOOR", new Date(todayUTC - 2 * DAY).toISOString());

    const seedTrialingShop = async (daysAgo: number) => {
      const uid = randomUUID();
      await insertUser(uid);
      const shop = await createShop({
        ownerUserId: uid,
        name: `Drip Shop ${daysAgo}`,
        slug: `drip-${uid.slice(0, 8)}`,
      });
      // createShop stamps createdAt = now; move it back so trialDay matches a drip.
      await db
        .update(schema.shops)
        .set({ createdAt: new Date(todayUTC - daysAgo * DAY) })
        .where(eq(schema.shops.id, shop.id));
      return { shopId: shop.id, userId: uid, email: `user_${uid}@example.com` };
    };

    const pre = await seedTrialingShop(3); // would receive the day-3 drip
    const post = await seedTrialingShop(1); // receives the day-1 welcome drip

    try {
      sendEmailMock.mockClear();
      await processOnboardingDrips();

      const recipients = sendEmailMock.mock.calls.map((c) => c[0]?.to);
      expect(recipients).toContain(post.email);
      expect(recipients).not.toContain(pre.email);
    } finally {
      for (const s of [pre, post]) {
        await db.delete(schema.shops).where(eq(schema.shops.id, s.shopId));
        await db.delete(user).where(eq(user.id, s.userId));
      }
    }
  });
});
