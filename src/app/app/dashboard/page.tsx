import Link from "next/link";
import { and, eq, isNull, ne, or, sql } from "drizzle-orm";
import { AllAppointmentsTable } from "@/components/dashboard/all-appointments-table";
import { AttentionRequiredTable } from "@/components/dashboard/attention-required-table";
import { ConnectCard } from "@/components/dashboard/connect-card";
import { DailyLogFeed } from "@/components/dashboard/daily-log-feed";
import { DashboardSearch } from "@/components/dashboard/dashboard-search";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { TierDistributionChart } from "@/components/dashboard/tier-distribution-chart";
import { TransferHeldCard } from "@/components/dashboard/transfer-held-card";
import { TrialUpgradeLink, dashboardTrialDaysLeft } from "@/components/dashboard/trial-upgrade-link";
import { db } from "@/lib/db";
import { sweepShopOnPageLoad } from "@/lib/payment-sync";
import { countShopNoShows, getDashboardDailyLog, getDashboardData } from "@/lib/queries/dashboard";
import { appointments } from "@/lib/schema";
import { requireShopAuth } from "@/lib/session";
import { cn } from "@/lib/utils";

function getTrialDay(trialEndsAt: Date | null): number {
  if (!trialEndsAt) return 0;
  return Math.max(0, 14 - Math.ceil((trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
}

const PERIOD_OPTIONS = new Set([24, 72, 168, 336]);

function parsePeriod(value?: string): number {
  if (!value) return 168;

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || !PERIOD_OPTIONS.has(parsed)) {
    return 168;
  }

  return parsed;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; view?: string }>;
}) {
  const { shop } = await requireShopAuth();
  // UC-8 BR-14 (#241): book any paid appointment whose webhook never arrived, before
  // reading what to show. Bounded and never throws, so the page always renders.
  await sweepShopOnPageLoad(shop.id);

  // Connect card gate queries — run in parallel, independent of view/period
  const needsConnectQueries = shop.stripeOnboardingStatus !== "complete" && shop.stripeOnboardingStatus !== "suspended";

  const transferHeldWhere = and(
    eq(appointments.shopId, shop.id),
    eq(appointments.transferHeld, true),
    ne(appointments.financialOutcome, "refunded"),
  );

  const [
    hasServicesResult,
    hasAvailabilityResult,
    unprotectedCountResult,
    heldCountResult,
    heldFirstResult,
    noShowCountResult,
    bookingCountResult,
    customerCountResult,
  ] = await Promise.all([
      db.query.eventTypes.findFirst({
        where: (t, { and, eq }) =>
          and(eq(t.shopId, shop.id), eq(t.isActive, true)),
        columns: { id: true },
      }),
      db.query.shopHours.findFirst({
        where: (t, { eq }) => eq(t.shopId, shop.id),
        columns: { id: true },
      }),
      needsConnectQueries
        ? db
            .select({ count: sql<number>`count(*)::int` })
            .from(appointments)
            .where(
              and(
                eq(appointments.shopId, shop.id),
                eq(appointments.status, "booked"),
                // Pre-migration fallback: depositSkipped IS NULL + paymentStatus = 'unpaid'
                // captures bookings created before the column existed.
                // Becomes inert once all pre-migration merchants complete Connect.
                or(
                  eq(appointments.depositSkipped, "connect_not_complete"),
                  and(
                    isNull(appointments.depositSkipped),
                    eq(appointments.paymentStatus, "unpaid")
                  )
                )
              )
            )
        : Promise.resolve([{ count: 0 }]),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(appointments)
        .where(transferHeldWhere),
      db
        .select({ id: appointments.id })
        .from(appointments)
        .where(transferHeldWhere)
        .limit(1),
      // Deferred Connect: no-show count, by the same rule as scoring (UC-11 BR-4)
      needsConnectQueries
        ? countShopNoShows(shop.id).then((count) => [{ count }])
        : Promise.resolve([{ count: 0 }]),
      // Deferred Connect: total booking count
      needsConnectQueries
        ? db
            .select({ count: sql<number>`count(*)::int` })
            .from(appointments)
            .where(eq(appointments.shopId, shop.id))
        : Promise.resolve([{ count: 0 }]),
      // Deferred Connect: unique customer count
      needsConnectQueries
        ? db
            .select({ count: sql<number>`count(distinct ${appointments.customerId})::int` })
            .from(appointments)
            .where(eq(appointments.shopId, shop.id))
        : Promise.resolve([{ count: 0 }]),
    ]);

  const heldTransferCount = heldCountResult[0]?.count ?? 0;
  const heldFirstAppointmentId = heldFirstResult[0]?.id;

  const trialDay = getTrialDay(shop.trialEndsAt);

  const connectCardProps = {
    stripeOnboardingStatus: shop.stripeOnboardingStatus,
    hasServices: !!hasServicesResult,
    hasAvailability: !!hasAvailabilityResult,
    unprotectedBookingCount: unprotectedCountResult[0]?.count ?? 0,
    noShowCount: noShowCountResult[0]?.count ?? 0,
    bookingCount: bookingCountResult[0]?.count ?? 0,
    customerCount: customerCountResult[0]?.count ?? 0,
    trialDay,
  };

  const { period, view } = await searchParams;
  const isLogView = view === "log";

  const tabSwitcher = (
    <nav className="flex w-fit gap-1 rounded-lg bg-al-surface-container p-1 border border-al-outline-variant/20">
      <Link
        href="/app/dashboard?view=quick"
        className={cn(
          "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors",
          !isLogView
            ? "bg-white text-al-primary shadow-sm"
            : "text-al-on-surface-variant hover:text-foreground"
        )}
      >
        Quick View
      </Link>
      <Link
        href="/app/dashboard?view=log"
        className={cn(
          "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors",
          isLogView
            ? "bg-white text-al-primary shadow-sm"
            : "text-al-on-surface-variant hover:text-foreground"
        )}
      >
        Daily Log
      </Link>
    </nav>
  );

  const daysLeft = dashboardTrialDaysLeft(shop);

  const pageHeader = (
    <section className="space-y-4">
      <div className="space-y-2">
        <h1 className="al-page-title">Dashboard</h1>
        <p className="al-lede">
          Monitor high-risk appointments and upcoming reliability trends for {shop.name}.
        </p>
      </div>
      {daysLeft !== null ? <TrialUpgradeLink daysLeft={daysLeft} /> : null}
      <DashboardSearch />
      {tabSwitcher}
    </section>
  );

  if (isLogView) {
    const logItems = await getDashboardDailyLog(shop.id, { days: 7, limit: 50 });

    return (
      <div>
        <div className="max-w-7xl mx-auto space-y-16 px-12 pb-24 py-8">
          {pageHeader}
          <ConnectCard {...connectCardProps} />
          <TransferHeldCard count={heldTransferCount} appointmentId={heldFirstAppointmentId} />
          <DailyLogFeed items={logItems} />
        </div>
      </div>
    );
  }

  const periodHours = parsePeriod(period);

  const dashboardData = await getDashboardData(shop.id, periodHours);

  const {
    highRiskAppointments,
    totalUpcoming,
    depositsAtRisk,
    highRiskCustomerCount,
    monthlyStats,
    tierDistribution,
    allAppointments,
  } = dashboardData;

  return (
    <div className="min-h-screen bg-al-surface-low">
      <div className="max-w-7xl mx-auto space-y-16 px-12 pb-24 py-8">
        {pageHeader}

        <ConnectCard {...connectCardProps} />

        <TransferHeldCard count={heldTransferCount} appointmentId={heldFirstAppointmentId} />

        <SummaryCards
          totalUpcoming={totalUpcoming}
          highRiskCustomerCount={highRiskCustomerCount}
          depositsAtRisk={depositsAtRisk}
          monthlyStats={monthlyStats}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2">
            <AttentionRequiredTable appointments={highRiskAppointments} currentPeriod={periodHours} />
          </div>
          <div>
            <TierDistributionChart distribution={tierDistribution} />
          </div>
        </div>

        <AllAppointmentsTable appointments={allAppointments} />
      </div>
    </div>
  );
}
