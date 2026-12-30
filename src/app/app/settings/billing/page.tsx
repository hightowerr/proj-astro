import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ManageSubscriptionButton } from "@/components/billing/manage-subscription-button";
import { PaymentsTable } from "@/components/billing/payments-table";
import { DEFAULT_SHOP_CURRENCY, formatMoney } from "@/lib/money";
import type { BillingStats } from "@/lib/queries/billing";
import { getBillingData } from "@/lib/queries/billing";
import { getShopByOwnerId } from "@/lib/queries/shops";
import { requireAuth } from "@/lib/session";

function formatCurrency(cents: number, currency: string): string {
  return formatMoney(cents, currency, { wholeUnits: true });
}

function BillingSummaryCards({ stats, currency }: { stats: BillingStats; currency: string }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
      <article className="relative overflow-hidden rounded-2xl bg-al-surface-lowest p-6 group hover:bg-al-surface-container transition-colors duration-300">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <span className="material-symbols-outlined text-6xl text-al-primary">
            account_balance_wallet
          </span>
        </div>
        <h3 className="text-xs font-medium uppercase tracking-wider text-al-on-surface-variant mb-2">
          Collected (this month)
        </h3>
        <p className="text-4xl font-extrabold tabular-nums text-al-primary">
          {formatCurrency(stats.collectedCents, currency)}
        </p>
      </article>

      <article className="relative overflow-hidden rounded-2xl bg-[var(--al-status-caution-bg)] p-6 group hover:brightness-95 transition-colors duration-300">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <span className="material-symbols-outlined text-6xl text-[var(--al-status-caution)]">
            hourglass_top
          </span>
        </div>
        <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--al-status-caution)] mb-2">
          Pending Deposits
        </h3>
        <p className="text-4xl font-extrabold tabular-nums text-[var(--al-status-caution)]">
          {formatCurrency(stats.pendingCents, currency)}
        </p>
      </article>

      <article className="relative overflow-hidden rounded-2xl bg-[var(--al-status-negative-bg)] p-6 border border-[var(--al-status-negative-border)] group hover:brightness-95 transition-colors duration-300">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <span className="material-symbols-outlined text-6xl text-[var(--al-status-negative)]">
            undo
          </span>
        </div>
        <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--al-status-negative)] mb-2">
          Refunds Issued (this month)
        </h3>
        <p className="text-4xl font-extrabold tabular-nums text-[var(--al-status-negative)]">
          {formatCurrency(stats.refundedCents, currency)}
        </p>
      </article>

      <article className="relative overflow-hidden rounded-2xl bg-al-surface-lowest p-6 group hover:bg-al-surface-container transition-colors duration-300">
        <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
          <span className="material-symbols-outlined text-6xl text-al-primary">
            error_outline
          </span>
        </div>
        <h3 className="text-xs font-medium uppercase tracking-wider text-al-on-surface-variant mb-2">
          Failed Payments (this month)
        </h3>
        <p className="text-4xl font-extrabold tabular-nums text-al-primary">
          {stats.failedCount}
        </p>
      </article>
    </div>
  );
}

function LedgerSkeleton() {
  return (
    <div className="rounded-2xl bg-al-surface-lowest p-8 animate-pulse">
      <div className="h-4 bg-al-surface-container rounded w-1/4 mb-6" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="flex gap-4 py-4 border-b border-al-surface-container-low last:border-0"
        >
          <div className="w-10 h-10 rounded-full bg-al-surface-container shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 bg-al-surface-container rounded w-1/3" />
            <div className="h-3 bg-al-surface-container rounded w-1/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default async function BillingPage() {
  const session = await requireAuth();
  const shop = await getShopByOwnerId(session.user.id);

  if (!shop) {
    redirect("/app");
  }

  const { stats, payments } = await getBillingData(shop.id);
  const currency = payments[0]?.currency ?? DEFAULT_SHOP_CURRENCY;

  return (
    <div>
      <div className="px-12 pb-24 max-w-7xl mx-auto space-y-16 py-8">
        <section className="space-y-4">
          <h2 className="al-page-title">
            Billing & Payments
          </h2>
          <p className="text-al-on-surface-variant text-lg max-w-2xl leading-relaxed">
            Payment history, refund management, and deposit reconciliation for{" "}
            {shop.name}.
          </p>
        </section>

        {shop.stripeCustomerId ? (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-al-surface-container-lowest p-6 shadow-[var(--al-shadow-float)]">
            <div>
              <h3 className="text-[15px] font-semibold text-al-on-surface">ShowUp Pro subscription</h3>
              <p className="mt-1 text-[13.5px] text-al-on-surface-variant">
                Update your card, download invoices, switch plan or cancel.
              </p>
            </div>
            <ManageSubscriptionButton />
          </section>
        ) : null}

        <BillingSummaryCards stats={stats} currency={currency} />

        <Suspense fallback={<LedgerSkeleton />}>
          <PaymentsTable payments={payments} />
        </Suspense>
      </div>
    </div>
  );
}
