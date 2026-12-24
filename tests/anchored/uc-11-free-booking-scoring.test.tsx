// @vitest-environment node
// Anchored test for UC-11 (Merchant reads a tier built from evidence), #230. AC-113 to AC-124.
// V1: AC-113 to AC-119 and AC-124 (free appointments). V2: AC-120 to AC-123 (resolved visits count).
//
// DB-backed: each test seeds a shop that takes no payment, resolves its appointments through the
// real resolve-outcomes route, then scores them through the real scoring job function. AC-118
// renders the real Connect card to static markup and asserts the text the Merchant reads.
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { renderToStaticMarkup } from "react-dom/server";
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

// resolve-outcomes reaches the onboarding drips in its finally block: send no real mail.
const { sendEmailMock } = vi.hoisted(() => ({
  sendEmailMock: vi.fn(async (_params: { to?: string }) => ({ success: true as const })),
}));
vi.mock("@/lib/email", () => ({ sendEmail: sendEmailMock }));

const hasPostgresUrl = Boolean(
  requirePostgresUrl("tests/anchored/uc-11-free-booking-scoring.test.tsx")
);

const [
  { db },
  { createShop },
  schema,
  resolveRoute,
  scoresRoute,
  dashboardQueries,
  { ConnectCard },
  noShowStatsRoute,
  { CustomerHistoryCard },
] = await Promise.all([
    import("@/lib/db"),
    import("@/lib/queries/shops"),
    import("@/lib/schema"),
    import("@/app/api/jobs/resolve-outcomes/route"),
    import("@/app/api/jobs/recompute-scores/route"),
    import("@/lib/queries/dashboard"),
    import("@/components/dashboard/connect-card"),
    import("@/app/api/jobs/recompute-no-show-stats/route"),
    import("@/components/appointments/customer-history-card"),
  ]);

const {
  appointments,
  payments,
  customerNoShowStats,
  customerScores,
  customers,
  shopPolicies,
  shops,
  user,
} = schema;
const { computeScoreAndTier } = scoresRoute;
const { countShopNoShows } = dashboardQueries;
const { computeNoShowStatsForCustomer } = noShowStatsRoute;

const describeIf = hasPostgresUrl ? describe : describe.skip;

const SECRET = "uc11-cron-secret";

let userId: string;
let shopId: string;
let customerId: string;
// Each run's history floor sits just before its own appointments, so resolve-outcomes (which
// selects across every shop) does not sweep up older rows left by other suites.
let floorIso: string;

const runResolveOutcomes = async () => {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const response = await resolveRoute.POST(
      // One real lease per job (#236): a staging run holding "resolve-outcomes" makes this skip.
      new Request("http://localhost:3000/api/jobs/resolve-outcomes", {
        method: "POST",
        headers: { "x-cron-secret": SECRET },
      })
    );
    expect(response.status).toBe(200);
    const body = (await response.json()) as { skipped?: boolean; noShowsDetected: number };
    if (body.skipped !== true) return body;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("resolve-outcomes stayed locked");
};

let slot = 0;
const seedEndedAppointment = async (input: {
  paymentRequired: boolean;
  status?: "booked" | "cancelled";
  financialOutcome?: "unresolved" | "voided";
  resolutionReason?: string | null;
}) => {
  slot += 1;
  const now = Date.now();
  // Distinct start times per row: (shop_id, starts_at) is unique.
  const startsAt = new Date(now - 2 * 60 * 60 * 1000 - slot * 60 * 1000);
  const endsAt = new Date(now - 60 * 60 * 1000 - slot * 60 * 1000);
  const status = input.status ?? "booked";
  const financialOutcome = input.financialOutcome ?? "unresolved";
  const [row] = await db
    .insert(appointments)
    .values({
      shopId,
      customerId,
      startsAt,
      endsAt,
      status,
      cancelledAt: status === "cancelled" ? new Date() : null,
      cancellationSource: status === "cancelled" ? "customer" : null,
      paymentStatus: "unpaid",
      paymentRequired: input.paymentRequired,
      financialOutcome,
      resolvedAt: financialOutcome === "unresolved" ? null : new Date(),
      resolutionReason: input.resolutionReason ?? null,
    })
    .returning({ id: appointments.id });
  if (!row) throw new Error("seed failed");
  return row.id;
};

const addCapturedPayment = async (appointmentId: string) => {
  await db.insert(payments).values({
    shopId,
    appointmentId,
    provider: "stripe",
    amountCents: 2000,
    currency: "GBP",
    status: "succeeded",
    refundedAmountCents: 0,
    attempts: 0,
  });
};

const readScore = async () =>
  db.query.customerScores.findFirst({
    where: (table, { and, eq }) =>
      and(eq(table.customerId, customerId), eq(table.shopId, shopId)),
  });

const readNoShowStats = async () =>
  db
    .select({
      noShowCount: customerNoShowStats.noShowCount,
      completedCount: customerNoShowStats.completedCount,
    })
    .from(customerNoShowStats)
    .where(eq(customerNoShowStats.customerId, customerId));

const renderCard = (noShowCount: number, trialDay: number) =>
  renderToStaticMarkup(
    <ConnectCard
      stripeOnboardingStatus="not_started"
      hasServices
      hasAvailability
      unprotectedBookingCount={2}
      noShowCount={noShowCount}
      bookingCount={2}
      customerCount={1}
      trialDay={trialDay}
    />
  );

describeIf("UC-11 free bookings are no evidence (#230)", () => {
  beforeAll(() => {
    vi.stubEnv("CRON_SECRET", SECRET);
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  beforeEach(async () => {
    floorIso = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    vi.stubEnv("JOBS_HISTORY_FLOOR", floorIso);

    userId = randomUUID();
    await db.insert(user).values({
      id: userId,
      name: "UC-11 Merchant",
      email: `uc11_${userId}@example.com`,
      emailVerified: true,
    });
    const shop = await createShop({
      ownerUserId: userId,
      name: "UC-11 Free Shop",
      slug: `uc11-${userId.slice(0, 8)}`,
    });
    shopId = shop.id;
    await db
      .insert(shopPolicies)
      .values({ shopId, currency: "GBP", paymentMode: "none", resolutionGraceMinutes: 0 })
      .onConflictDoNothing();
    customerId = randomUUID();
    await db.insert(customers).values({
      id: customerId,
      shopId,
      fullName: "Attended Once",
      phone: `+4477${Math.floor(Math.random() * 100_000_000)
        .toString()
        .padStart(8, "0")}`,
      email: `uc11_${randomUUID()}@example.com`,
    });
  });

  afterEach(async () => {
    await db.delete(customerScores).where(eq(customerScores.shopId, shopId));
    await db.delete(customerNoShowStats).where(eq(customerNoShowStats.shopId, shopId));
    await db.delete(payments).where(eq(payments.shopId, shopId));
    await db.delete(appointments).where(eq(appointments.shopId, shopId));
    await db.delete(customers).where(eq(customers.id, customerId));
    await db.delete(shopPolicies).where(eq(shopPolicies.shopId, shopId));
    await db.delete(shops).where(eq(shops.id, shopId));
    await db.delete(user).where(eq(user.id, userId));
  });

  it("AC-113 System scores a customer with one ended free appointment at 50, in the neutral tier", async () => {
    await seedEndedAppointment({ paymentRequired: false });
    await runResolveOutcomes();
    await computeScoreAndTier(customerId, shopId);

    const score = await readScore();
    expect(score?.score).toBe(50);
    expect(score?.tier).toBe("neutral");
  });

  it("AC-114 System keeps a customer with two ended free appointments in 90 days out of the risk tier", async () => {
    await seedEndedAppointment({ paymentRequired: false });
    await seedEndedAppointment({ paymentRequired: false });
    await runResolveOutcomes();
    await computeScoreAndTier(customerId, shopId);

    const score = await readScore();
    expect(score?.tier).toBe("neutral");
    expect(score?.score).toBe(50);
    expect(score?.stats.voidedLast90Days).toBe(0);
  });

  it("AC-115 System records no no-show and counts none when the outcome job resolves a free appointment", async () => {
    const appointmentId = await seedEndedAppointment({ paymentRequired: false });
    const run = await runResolveOutcomes();

    const row = await db.query.appointments.findFirst({
      where: (table, { eq }) => eq(table.id, appointmentId),
    });
    // The financial ledger is unchanged (UC-11 failure postcondition): still a void.
    expect(row?.financialOutcome).toBe("voided");
    expect(row?.resolutionReason).toBe("no_payment_required");
    expect(run.noShowsDetected).toBe(0);
    expect(await readNoShowStats()).toEqual([]);
  });

  it("AC-116 System scores a customer with one recent unpaid paid appointment at 10, in the risk tier", async () => {
    await seedEndedAppointment({ paymentRequired: true });
    const run = await runResolveOutcomes();
    await computeScoreAndTier(customerId, shopId);

    const row = await db.query.appointments.findFirst({
      where: (table, { eq }) => eq(table.customerId, customerId),
    });
    expect(row?.resolutionReason).toBe("payment_not_captured");
    expect(run.noShowsDetected).toBeGreaterThanOrEqual(1);
    const score = await readScore();
    expect(score?.score).toBe(10);
    expect(score?.tier).toBe("risk");
    expect(score?.stats.voidedLast90Days).toBe(1);
  });

  it("AC-117 System rescores a stored risk-tier customer whose only voids are free appointments to neutral", async () => {
    await seedEndedAppointment({ paymentRequired: false });
    await runResolveOutcomes();
    // The score the old rule stored (#230 staging run): 10, risk, one void.
    await db.insert(customerScores).values({
      customerId,
      shopId,
      score: 10,
      tier: "risk",
      windowDays: 180,
      stats: {
        settled: 0,
        voided: 1,
        refunded: 0,
        lateCancels: 0,
        lastActivityAt: new Date().toISOString(),
        voidedLast90Days: 1,
      },
    });

    await computeScoreAndTier(customerId, shopId);

    const score = await readScore();
    expect(score?.score).toBe(50);
    expect(score?.tier).toBe("neutral");
    expect(score?.stats.voided).toBe(0);
    expect(score?.stats.voidedLast90Days).toBe(0);
  });

  it("AC-118 Merchant sees no no-show count on the Connect card of a free shop with ended appointments", async () => {
    await seedEndedAppointment({ paymentRequired: false });
    await seedEndedAppointment({ paymentRequired: false });
    await runResolveOutcomes();

    const noShowCount = await countShopNoShows(shopId);
    expect(noShowCount).toBe(0);

    // Before day 7 the card stays hidden: no no-show trigger fires.
    expect(renderCard(noShowCount, 3)).toBe("");
    // From day 7 the fallback card shows, with no no-show line and no amber variant.
    const day7 = renderCard(noShowCount, 7);
    expect(day7).not.toBe("");
    expect(day7).not.toMatch(/no-show/i);
    expect(day7).not.toMatch(/Deposits at risk/);
  });

  it("AC-119 System counts one dashboard no-show for a booked appointment that ended unpaid", async () => {
    await seedEndedAppointment({ paymentRequired: true });
    // A cancellation with no payment is a void but never a no-show (gate decision D3).
    await seedEndedAppointment({
      paymentRequired: false,
      status: "cancelled",
      financialOutcome: "voided",
      resolutionReason: "cancelled_no_payment_captured",
    });
    await runResolveOutcomes();

    expect(await countShopNoShows(shopId)).toBe(1);
  });
  it("AC-120 System adds the settled credit for a paid visit that the outcome job resolved", async () => {
    const id = await seedEndedAppointment({ paymentRequired: true });
    await addCapturedPayment(id);
    await runResolveOutcomes();

    const row = await db.query.appointments.findFirst({
      where: (table, { eq }) => eq(table.id, id),
    });
    expect(row?.status).toBe("ended");
    expect(row?.financialOutcome).toBe("settled");

    await computeScoreAndTier(customerId, shopId);
    const score = await readScore();
    // +10 per settled visit, doubled in the last 30 days.
    expect(score?.score).toBe(70);
    expect(score?.tier).toBe("neutral");
    expect(score?.stats.settled).toBe(1);
  });

  it("AC-121 System counts a resolved paid visit as completed in the no-show stats", async () => {
    const id = await seedEndedAppointment({ paymentRequired: true });
    await addCapturedPayment(id);
    await runResolveOutcomes();
    await computeNoShowStatsForCustomer(customerId, shopId);

    expect(await readNoShowStats()).toEqual([{ noShowCount: 0, completedCount: 1 }]);
  });

  it("AC-122 System counts a resolved unpaid paid appointment as a no-show in the no-show stats", async () => {
    await seedEndedAppointment({ paymentRequired: true });
    await runResolveOutcomes();
    await computeNoShowStatsForCustomer(customerId, shopId);

    expect(await readNoShowStats()).toEqual([{ noShowCount: 1, completedCount: 0 }]);
  });

  it("AC-123 System counts no free appointment as a no-show in the no-show stats, resolved or not", async () => {
    await seedEndedAppointment({ paymentRequired: false });
    await runResolveOutcomes();
    // A second free appointment, ended but not yet resolved (the stats job runs before the outcome job).
    await seedEndedAppointment({ paymentRequired: false });
    await computeNoShowStatsForCustomer(customerId, shopId);

    expect(await readNoShowStats()).toEqual([{ noShowCount: 0, completedCount: 0 }]);
  });
  it("AC-124 Merchant sees no 'No-show' label in the customer history for an ended free appointment", async () => {
    const freeId = await seedEndedAppointment({ paymentRequired: false });
    const unpaidId = await seedEndedAppointment({ paymentRequired: true });
    await runResolveOutcomes();

    const rows = await db.query.appointments.findMany({
      where: (table, { eq }) => eq(table.customerId, customerId),
    });
    const history = rows.map((row) => ({
      id: row.id,
      startsAt: row.startsAt,
      endsAt: row.endsAt,
      status: row.status,
      financialOutcome: row.financialOutcome,
      resolutionReason: row.resolutionReason,
      createdAt: row.createdAt,
    }));
    const render = (id: string) =>
      renderToStaticMarkup(
        <CustomerHistoryCard
          customerName="Attended Once"
          history={history.filter((item) => item.id === id)}
          timezone="Europe/London"
        />
      );

    const free = render(freeId);
    expect(free).not.toMatch(/No-show/);
    expect(free).toMatch(/No payment taken/);
    // A paid appointment that ended unpaid still reads as a no-show.
    expect(render(unpaidId)).toMatch(/No-show/);
  });
});
