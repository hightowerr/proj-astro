import Link from "next/link";
import { ConnectConfirmationBanner } from "./connect-confirmation-banner";
import { ConnectPromptCta } from "./connect-prompt-cta";
import { ConnectPromptLogger } from "./connect-prompt-logger";

/* ------------------------------------------------------------------ */
/*  Shell — shared wrapper for all Connect card variants               */
/* ------------------------------------------------------------------ */

interface ConnectCardShellProps {
  ariaLabel: string;
  watermarkIcon: string;
  watermarkClassName: string;
  className: string;
  style?: React.CSSProperties;
  contentClassName?: string;
  children: React.ReactNode;
}

function ConnectCardShell({
  ariaLabel,
  watermarkIcon,
  watermarkClassName,
  className,
  style,
  contentClassName = "relative space-y-3",
  children,
}: ConnectCardShellProps) {
  return (
    <article role="region" aria-label={ariaLabel} className={`relative overflow-hidden rounded-2xl border p-6 ${className}`} style={style}>
      <span className={`material-symbols-outlined absolute -top-4 -right-4 text-[150px] pointer-events-none select-none ${watermarkClassName}`} aria-hidden="true">
        {watermarkIcon}
      </span>
      <div className={contentClassName}>
        {children}
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/*  ConnectCard                                                        */
/* ------------------------------------------------------------------ */

interface ConnectCardProps {
  stripeOnboardingStatus: "not_started" | "pending" | "complete" | "suspended";
  hasServices: boolean;
  hasAvailability: boolean;
  unprotectedBookingCount: number;
  noShowCount: number;
  bookingCount: number;
  customerCount: number;
  trialDay: number;
}

export function ConnectCard({
  stripeOnboardingStatus,
  hasServices,
  hasAvailability,
  unprotectedBookingCount,
  noShowCount,
  bookingCount,
  customerCount,
  trialDay,
}: ConnectCardProps) {
  // Connected — brief green confirmation banner (shown once per session)
  if (stripeOnboardingStatus === "complete") {
    return <ConnectConfirmationBanner />;
  }

  // Suspended — Stripe has disabled charges_enabled on a previously-complete
  // account (compliance review, chargeback investigation, etc.). The owner did
  // nothing wrong and there is nothing to "set up" — show an informational card
  // with a link to the Stripe Express Dashboard, not an action prompt.
  if (stripeOnboardingStatus === "suspended") {
    return (
      <ConnectCardShell
        ariaLabel="Stripe account under review"
        watermarkIcon="schedule"
        watermarkClassName="text-[rgba(59,130,246,0.06)]"
        className=""
        style={{
          borderColor: "rgba(59,130,246,0.25)",
          borderLeftWidth: "4px",
          borderLeftColor: "rgba(59,130,246,0.5)",
          background: "linear-gradient(to bottom, rgba(59,130,246,0.06), rgba(59,130,246,0.03))",
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="inline-flex shrink-0 items-center justify-center w-[46px] h-[46px] rounded-xl"
            style={{ background: "rgba(59,130,246,0.1)" }}
          >
            <span
              className="material-symbols-outlined text-2xl"
              style={{ color: "rgba(37,99,235,0.85)" }}
              aria-hidden="true"
            >
              schedule
            </span>
          </span>
          <p
            className="text-xs font-medium uppercase tracking-wider"
            style={{ color: "rgba(37,99,235,0.75)" }}
          >
            Account under review
          </p>
        </div>
        <h2
          className="text-lg font-extrabold"
          style={{ color: "rgba(30,64,175,0.9)" }}
        >
          Stripe is reviewing your account — deposits are temporarily paused.
        </h2>
        <p
          className="text-sm"
          style={{ color: "rgba(37,99,235,0.7)" }}
        >
          This is usually resolved within 1–3 business days. No action is
          needed on your end. Visit your Stripe dashboard to see the status
          and any messages from Stripe.
        </p>
        <Link
          href="/app/settings/stripe-connect"
          className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          style={{ background: "rgba(37,99,235,0.85)" }}
        >
          Open Stripe Dashboard
          <span className="material-symbols-outlined text-[18px]">open_in_new</span>
        </Link>
      </ConnectCardShell>
    );
  }

  // Visibility gate — don't show setup prompts until shop is bookable
  if (!hasServices || !hasAvailability) {
    return null;
  }

  // Tier 2b — Pending (merchant started Stripe setup but did not finish)
  if (stripeOnboardingStatus === "pending") {
    return (
      <ConnectCardShell
        ariaLabel="Payment setup required"
        watermarkIcon="hourglass_top"
        watermarkClassName="text-amber-700/[0.07]"
        className="border-[rgba(201,122,42,0.3)] bg-gradient-to-b from-[rgba(201,122,42,0.11)] to-[rgba(201,122,42,0.06)] border-l-[4px] border-l-[rgba(201,122,42,0.7)]"
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex shrink-0 items-center justify-center w-[46px] h-[46px] rounded-xl bg-amber-100">
            <span className="material-symbols-outlined text-2xl text-amber-700" aria-hidden="true">hourglass_top</span>
          </span>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-amber-700">
                Almost there
              </p>
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-700">
                Account created &middot; one step left
              </span>
            </div>
          </div>
        </div>
        <h2 className="text-lg font-extrabold text-amber-900">
          Your Stripe setup isn&apos;t complete yet.
        </h2>
        <p className="text-sm text-amber-800/80">
          You have{" "}
          <span className="font-mono font-bold" style={{ fontSize: "21px", color: "var(--al-status-caution, #b45309)" }}>{unprotectedBookingCount}</span>{" "}
          {unprotectedBookingCount === 1 ? "booking" : "bookings"} without
          deposit protection. Finish setup to start collecting deposits.
        </p>
        <Link
          href="/app/settings/stripe-connect"
          className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-800"
        >
          Continue setup
          <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
        </Link>
      </ConnectCardShell>
    );
  }

  // Deferred trigger: show card only when no-show occurs OR trial day >= 7
  const triggerFired = noShowCount > 0 || trialDay >= 7;

  if (!triggerFired) {
    return null;
  }

  const triggerType = noShowCount > 0 ? "no_show" as const : "day_7_fallback" as const;

  // Tier 2 — No-show trigger (amber, endowment→loss→near-miss copy)
  if (noShowCount > 0) {
    return (
      <ConnectCardShell
        ariaLabel="Payment setup required"
        watermarkIcon="warning"
        watermarkClassName="text-amber-700/[0.07]"
        className="border-[rgba(201,122,42,0.3)] bg-gradient-to-b from-[rgba(201,122,42,0.11)] to-[rgba(201,122,42,0.06)] border-l-[4px] border-l-[var(--al-status-caution)]"
      >
        <ConnectPromptLogger triggerType={triggerType} />
        <div className="flex items-center gap-3">
          <span className="inline-flex shrink-0 items-center justify-center w-[46px] h-[46px] rounded-xl" style={{ background: "rgba(201,122,42,0.16)" }}>
            <span className="material-symbols-outlined text-2xl" style={{ color: "var(--al-status-caution)" }} aria-hidden="true">warning</span>
          </span>
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--al-status-caution)" }}>
            Deposits at risk
          </p>
        </div>
        <h2 className="text-[17px] font-extrabold" style={{ color: "#7a4715" }}>
          {bookingCount === 0
            ? "Your booking page is live — enable deposits before your first customer books."
            : <>
                You&apos;ve managed {bookingCount} {bookingCount === 1 ? "booking" : "bookings"} and built {customerCount === 1 ? "a profile for 1 customer" : `profiles for ${customerCount} customers`}.
              </>
          }
        </h2>
        {bookingCount > 0 && (
          <div className="space-y-1">
            {unprotectedBookingCount > 0 && (
              <p className="text-sm" style={{ color: "#8a5a2a" }}>
                {unprotectedBookingCount} {unprotectedBookingCount === 1 ? "booking" : "bookings"} had no deposit protection.
              </p>
            )}
            <p className="text-sm" style={{ color: "#8a5a2a" }}>
              You had{" "}
              <span className="font-bold" style={{ color: "var(--al-status-caution)" }}>{noShowCount}</span>{" "}
              {noShowCount === 1 ? "no-show" : "no-shows"} with no deposit collected.
            </p>
          </div>
        )}
        <ConnectPromptCta
          triggerType={triggerType}
          className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-800"
        />
      </ConnectCardShell>
    );
  }

  // Tier 1 — Day-7 fallback (navy, endowment→loss copy, no near-miss)
  if (bookingCount === 0) {
    // Edge case: 0 bookings on day 7
    return (
      <ConnectCardShell
        ariaLabel="Payment setup"
        watermarkIcon="account_balance_wallet"
        watermarkClassName="text-[rgba(0,30,64,0.05)]"
        className="border-[rgba(0,30,64,0.13)] bg-gradient-to-b from-[rgba(0,30,64,0.045)] to-[rgba(0,30,64,0.025)]"
        contentClassName="relative flex items-center gap-4"
      >
        <ConnectPromptLogger triggerType={triggerType} />
        <span className="inline-flex shrink-0 items-center justify-center w-[40px] h-[40px] rounded-xl bg-[rgba(0,30,64,0.08)]">
          <span className="material-symbols-outlined text-xl" style={{ color: "var(--al-primary)" }} aria-hidden="true">account_balance_wallet</span>
        </span>
        <div className="flex-1">
          <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--al-primary)", opacity: 0.62 }}>
            0 Bookings
          </p>
          <p className="text-[17px] font-extrabold" style={{ color: "var(--al-primary)" }}>
            Your booking page is live — enable deposits before your first customer books.
          </p>
        </div>
        <ConnectPromptCta
          triggerType={triggerType}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors hover:opacity-90"
          style={{ background: "var(--al-primary)" }}
        />
      </ConnectCardShell>
    );
  }

  return (
    <ConnectCardShell
      ariaLabel="Payment setup"
      watermarkIcon="account_balance_wallet"
      watermarkClassName="text-[rgba(0,30,64,0.05)]"
      className="border-[rgba(0,30,64,0.13)] bg-gradient-to-b from-[rgba(0,30,64,0.045)] to-[rgba(0,30,64,0.025)]"
    >
      <ConnectPromptLogger triggerType={triggerType} />
      <div className="flex items-center gap-3">
        <span className="inline-flex shrink-0 items-center justify-center w-[46px] h-[46px] rounded-xl bg-[rgba(0,30,64,0.08)]">
          <span className="material-symbols-outlined text-2xl" style={{ color: "var(--al-primary)" }} aria-hidden="true">account_balance_wallet</span>
        </span>
        <p className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--al-primary)", opacity: 0.62 }}>
          Next step
        </p>
      </div>
      <h2 className="text-[17px] font-extrabold" style={{ color: "var(--al-primary)" }}>
        You&apos;ve managed {bookingCount} {bookingCount === 1 ? "booking" : "bookings"} and built {customerCount === 1 ? "a profile for 1 customer" : `profiles for ${customerCount} customers`}.
      </h2>
      {unprotectedBookingCount > 0 && (
        <p className="text-sm" style={{ color: "var(--al-on-surface-variant)" }}>
          {unprotectedBookingCount} {unprotectedBookingCount === 1 ? "booking" : "bookings"} had no deposit protection.
        </p>
      )}
      <ConnectPromptCta
        triggerType={triggerType}
        className="mt-1 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors hover:opacity-90"
        style={{ background: "var(--al-primary)" }}
      />
    </ConnectCardShell>
  );
}
