// @vitest-environment jsdom
// Anchored test for UC-8 (Connect direct charges and managed risk), AC-56 to AC-72. #151.
//
// This file holds the criteria that need jsdom: AC-56, AC-57, AC-58, AC-62, AC-72.
// uc-8-connect-payments.test.ts holds the criteria that need the test database.
// Stripe is mocked: real Stripe behaviour is proven by the staging Human Checks.
import type React from "react";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const stripeMock = vi.hoisted(() => ({
  accounts: { create: vi.fn(), createLoginLink: vi.fn() },
  accountLinks: { create: vi.fn() },
}));

const stripeJs = vi.hoisted(() => {
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = "pk_test_uc8";
  return { loadStripe: vi.fn(async () => null) };
});
const searchParams = vi.hoisted(() => ({ value: new URLSearchParams() }));

const shopState = vi.hoisted(() => ({
  shop: null as null | {
    id: string;
    slug: string;
    name: string;
    businessType: string;
    stripeAccountId: string | null;
    stripeOnboardingStatus: string;
  },
}));

vi.mock("@/lib/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stripe")>()),
  getStripeClient: () => stripeMock,
}));
vi.mock("@/lib/session", () => ({
  requireAuth: vi.fn(async () => ({
    user: { id: "user_1", name: "Sam Owner", email: "sam@showup.test" },
  })),
}));
vi.mock("@/lib/queries/shops", () => ({
  getShopByOwnerId: vi.fn(async () => shopState.shop),
}));
vi.mock("@/lib/db", () => ({
  db: {
    update: () => ({ set: () => ({ where: async () => undefined }) }),
  },
}));
vi.mock("@/lib/env", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/env")>()),
  getClientEnv: () => ({ NEXT_PUBLIC_APP_URL: "https://showup.test" }),
}));
vi.mock("next/navigation", () => ({
  useSearchParams: () => searchParams.value,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock("@stripe/stripe-js", () => ({ loadStripe: stripeJs.loadStripe }));
vi.mock("@stripe/react-stripe-js", () => ({
  Elements: ({ children }: { children: React.ReactNode }) => <div data-testid="elements">{children}</div>,
  PaymentElement: () => null,
  useStripe: () => null,
  useElements: () => null,
}));

const pendingShop = {
  id: "shop_1",
  slug: "trimz",
  name: "Trimz",
  businessType: "hair_salon",
  stripeAccountId: null,
  stripeOnboardingStatus: "not_started",
};
const completeShop = {
  ...pendingShop,
  stripeAccountId: "acct_merchant",
  stripeOnboardingStatus: "complete",
};

beforeEach(() => {
  vi.clearAllMocks();
  searchParams.value = new URLSearchParams();
  stripeMock.accounts.create.mockResolvedValue({ id: "acct_new" });
  stripeMock.accountLinks.create.mockResolvedValue({ url: "https://connect.stripe.com/setup" });
});
afterEach(cleanup);

describe("onboarding under managed risk", () => {
  it("AC-56 creates a managed-risk account with a full dashboard and no legacy type", async () => {
    shopState.shop = pendingShop;
    const { POST } = await import("@/app/api/settings/stripe-connect/create-account/route");

    const res = await POST();

    expect(res.status).toBe(200);
    const params = stripeMock.accounts.create.mock.calls[0]?.[0];
    expect(params).not.toHaveProperty("type");
    expect(params.controller).toEqual({
      losses: { payments: "stripe" },
      fees: { payer: "account" },
      stripe_dashboard: { type: "full" },
      requirement_collection: "stripe",
    });
    expect(params.capabilities).toEqual({
      card_payments: { requested: true },
      transfers: { requested: true },
    });
    expect(stripeMock.accountLinks.create).toHaveBeenCalledWith(
      expect.objectContaining({ account: "acct_new", type: "account_onboarding" }),
    );
  });

  it("AC-72 sends the shop name as the business name when it creates a connected account", async () => {
    shopState.shop = { ...pendingShop, name: "Bob's Barbers" };
    const { POST } = await import("@/app/api/settings/stripe-connect/create-account/route");

    const res = await POST();

    expect(res.status).toBe(200);
    const params = stripeMock.accounts.create.mock.calls[0]?.[0];
    expect(params.business_profile.name).toBe("Bob's Barbers");
  });

  it("AC-57 gives a connected merchant the dashboard address without a login link", async () => {
    shopState.shop = completeShop;
    const createRoute = await import("@/app/api/settings/stripe-connect/create-account/route");
    const dashboardRoute = await import("@/app/api/settings/stripe-connect/dashboard/route");

    const fromCreate = await (await createRoute.POST()).json();
    const fromDashboard = await (await dashboardRoute.GET()).json();

    expect(fromCreate.url).toBe("https://dashboard.stripe.com");
    expect(fromDashboard.url).toBe("https://dashboard.stripe.com");
    expect(stripeMock.accounts.createLoginLink).not.toHaveBeenCalled();
  });

  it("AC-58 states Stripe's fee wherever a merchant payout or fee is shown", async () => {
    const { PaymentCard } = await import("@/components/appointments/payment-card");
    const { StripeConnectCard } = await import("@/components/settings/stripe-connect-card");

    const card = render(
      <PaymentCard
        amountCents={2000}
        currency="GBP"
        paymentStatus="paid"
        paymentRequired
        financialOutcome="settled"
        resolvedAt={null}
        formatter={new Intl.DateTimeFormat("en-GB")}
        stripeOnboardingStatus="complete"
        isConnectPayment
        depositSkipped={null}
      />,
    );
    expect(screen.getByText(/your payout before stripe's fee/i)).toBeTruthy();
    card.unmount();

    const connected = render(
      <StripeConnectCard initialStatus="complete" stripeAccountId="acct_merchant" payoutsEnabled />,
    );
    expect(screen.getByText(/plus stripe's processing fee/i)).toBeTruthy();
    connected.unmount();

    render(<StripeConnectCard initialStatus="not_started" stripeAccountId={null} payoutsEnabled />);
    expect(screen.getByText(/stripe's processing fee also applies/i)).toBeTruthy();
  });

  it("AC-62 loads the payment form for the connected account of the booking", async () => {
    searchParams.value = new URLSearchParams("appointment=appt_1");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("/api/bookings/appt_1")) {
          return Response.json({
            appointment: {
              id: "appt_1",
              startsAt: "2030-01-07T09:00:00.000Z",
              endsAt: "2030-01-07T09:30:00.000Z",
              bookingUrl: null,
              paymentStatus: "pending",
            },
            amountCents: 2000,
            currency: "GBP",
            paymentRequired: true,
            clientSecret: "pi_1_secret_1",
            stripeAccountId: "acct_merchant",
            usePaymentSimulator: false,
            bookingUrl: null,
            manageToken: null,
          });
        }
        return Response.json({ slots: [] });
      }),
    );
    const { BookingForm } = await import("@/components/booking/booking-form");

    render(
      <BookingForm
        shopSlug="trimz"
        shopName="Trimz"
        timezone="Europe/London"
        slotMinutes={30}
        defaultDate="2030-01-07"
        paymentsEnabled
      />,
    );

    await waitFor(() => expect(screen.getByTestId("elements")).toBeTruthy());
    expect(stripeJs.loadStripe).toHaveBeenCalledWith("pk_test_uc8", { stripeAccount: "acct_merchant" });
    vi.unstubAllGlobals();
  });
});
