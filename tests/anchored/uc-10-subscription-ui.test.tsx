// @vitest-environment jsdom
// Anchored test for UC-10 (Merchant subscribes to ShowUp Pro), criteria the Merchant reads. #167.
//
// V1: AC-111 and AC-112. V3: AC-103 and AC-104. Each renders the real
// component and asserts visible text. AC-111 pairs with AC-110, which proves on
// the test database that the return path records the shop active with no webhook.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  confirmCheckoutSession: vi.fn(),
  getSubscriptionStatus: vi.fn(),
  pricesRetrieve: vi.fn(),
  replace: vi.fn(),
  sessionId: "cs_uc10" as string | null,
  shop: null as unknown,
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(mocks.sessionId ? { session_id: mocks.sessionId } : {}),
}));
vi.mock("@/app/app/billing/processing/actions", () => ({
  confirmCheckoutSession: mocks.confirmCheckoutSession,
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));
vi.mock("@/app/app/billing/subscribe/actions", () => ({
  startSubscriptionCheckout: vi.fn(),
}));
vi.mock("next/cache", () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
}));
vi.mock("@/lib/session", () => ({
  requireAuth: vi.fn(async () => ({ user: { id: "user_uc10", email: "uc10@example.com" } })),
}));
vi.mock("@/lib/queries/shops", () => ({
  getShopByOwnerId: vi.fn(async () => mocks.shop),
}));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/stripe", () => ({
  getStripeClient: () => ({ prices: { retrieve: mocks.pricesRetrieve } }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.sessionId = "cs_uc10";
  vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_uc10_monthly");
  vi.stubEnv("STRIPE_PRICE_ID_ANNUAL", "price_uc10_annual");
  mocks.pricesRetrieve.mockImplementation(async (id: string) =>
    id === "price_uc10_annual"
      ? { id, unit_amount: 46800, currency: "gbp" }
      : { id, unit_amount: 4900, currency: "gbp" }
  );
  mocks.getSubscriptionStatus.mockResolvedValue("trialing");
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("return from checkout", () => {
  it("AC-111 Merchant who pays during the trial sees the live screen on return, with no paywall in between", async () => {
    mocks.confirmCheckoutSession.mockResolvedValue({
      status: "active",
      nextChargeAt: "2027-01-03T12:00:00.000Z",
    });
    const { default: ProcessingPage } = await import("@/app/app/billing/processing/page");

    render(<ProcessingPage />);

    expect(await screen.findByText("You’re live")).toBeVisible();
    expect(screen.getByText(/Your booking page is taking bookings\./)).toBeVisible();
    expect(screen.getByText(/Next charge on 3 January 2027\./)).toBeVisible();
    expect(mocks.confirmCheckoutSession).toHaveBeenCalledWith("cs_uc10");
    expect(screen.queryByText(/trial has ended/i)).toBeNull();
    expect(screen.queryByText(/Activating your shop/)).toBeNull();
    expect(mocks.replace).not.toHaveBeenCalledWith("/app/billing/subscribe");
  });
});

describe("prices", () => {
  it("AC-112 Merchant sees the Stripe Price's amount and currency on the subscribe page and the landing page", async () => {
    const { loadProPrices } = await import("@/lib/stripe-prices");
    const prices = await loadProPrices();
    expect(prices).not.toBeNull();

    const { PricingCard } = await import("@/app/app/billing/subscribe/pricing-card");
    const card = render(<PricingCard ctaLabel="Keep my shop live" prices={prices} />);
    // The subscribe card opens on annual.
    expect(screen.getByText("Billed £468/year")).toBeVisible();
    expect(screen.getByText(/£39/)).toBeVisible();
    expect(screen.getByText(/Save £120 a year/)).toBeVisible();
    expect(screen.getByText(/14-day money-back guarantee/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Monthly" }));
    expect(screen.getByText(/£49/)).toBeVisible();
    expect(screen.queryByText(/\$/)).toBeNull();
    card.unmount();

    const { default: PricingSection } = await import("@/components/landing/pricing-section");
    render(<PricingSection prices={prices} />);
    // The landing section opens on monthly.
    expect(screen.getByText(/£49/)).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: /annual/i }));
    expect(screen.getByText(/£39/)).toBeVisible();
    expect(screen.getByText(/billed £468 annually/)).toBeVisible();
  });
});

describe("upgrade during the trial", () => {
  const DAY = 24 * 60 * 60 * 1000;

  it("AC-103 Merchant sees an Upgrade link on the dashboard while the shop is in its trial", async () => {
    const { TrialUpgradeLink, dashboardTrialDaysLeft, trialDaysLeft } = await import(
      "@/components/dashboard/trial-upgrade-link"
    );
    const now = new Date("2026-12-03T12:00:00.000Z");

    const daysLeft = trialDaysLeft(new Date(now.getTime() + 5 * DAY), now);
    expect(daysLeft).toBe(5);
    render(<TrialUpgradeLink daysLeft={daysLeft as number} />);

    const link = screen.getByRole("link", { name: "Upgrade to ShowUp Pro" });
    expect(link).toBeVisible();
    expect(link).toHaveAttribute("href", "/app/billing/subscribe");
    expect(screen.getByText("Free trial: 5 days left")).toBeVisible();
    // An ended trial gets no link: the dashboard renders it only for a number.
    expect(trialDaysLeft(new Date(now.getTime() - DAY), now)).toBeNull();

    // #167 VERIFY F3: the dashboard's own gate. Only a shop in its trial gets days left.
    const trialEndsAt = new Date(now.getTime() + 5 * DAY);
    expect(dashboardTrialDaysLeft({ subscriptionStatus: "trialing", trialEndsAt }, now)).toBe(5);
    for (const subscriptionStatus of ["active", "past_due", "canceled"]) {
      expect(dashboardTrialDaysLeft({ subscriptionStatus, trialEndsAt }, now)).toBeNull();
    }
  });

  it("AC-104 Merchant in a trial sees immediate-charge copy, not trial-ended copy, on the subscribe page", async () => {
    mocks.shop = {
      id: "shop_uc10",
      subscriptionStatus: "trialing",
      trialEndsAt: new Date(Date.now() + 5 * DAY),
      createdAt: new Date(Date.now() - 9 * DAY),
      polarCustomerId: null,
      stripeCustomerId: null,
    };
    const { default: SubscribePage } = await import("@/app/app/billing/subscribe/page");

    render(await SubscribePage());

    expect(screen.getByText("Subscribe to ShowUp Pro")).toBeVisible();
    expect(screen.getByText(/Your card is charged today and your free trial ends now\./)).toBeVisible();
    expect(screen.queryByText(/trial has ended/i)).toBeNull();
  });
});

