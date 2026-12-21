// @vitest-environment jsdom
// Anchored test for the legal pages (#175), spec-first slices V1 to V3.
//
// The real content files stay `status: draft` until the owner's review (D1), so
// the page criteria serve fixture content through a mocked readFileSync and
// render the real page modules. AC-LP-12 reads the real privacy file.
import { mkdtempSync, readFileSync as realReadFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSubscriptionStatus: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/app/app/billing/processing/actions", () => ({
  confirmCheckoutSession: vi.fn(),
  getSubscriptionStatus: mocks.getSubscriptionStatus,
}));
vi.mock("@/lib/auth-client", () => ({ signUp: { email: vi.fn() } }));

const PUBLISHED_TERMS = `status: published
# ShowUp Terms of Service

**Last updated:** 1 January 2027

## 1. Definitions

Contact {{support_email}}. We aim to reply {{support_reply_time}}.
`;
const PUBLISHED_PRIVACY = `status: published
# ShowUp Privacy Policy

## 7. Who we share information with

| Provider | What they do |
|---|---|
| **Stripe** | Payments |
`;

let fixtureDir = "";
/** Write fixture content files and point the loader at them (LEGAL_CONTENT_DIR). */
const serve = (files: Record<string, string>) => {
  for (const [name, body] of Object.entries(files)) writeFileSync(path.join(fixtureDir, name), body);
  vi.stubEnv("LEGAL_CONTENT_DIR", fixtureDir);
};

beforeEach(() => {
  vi.resetModules();
  fixtureDir = mkdtempSync(path.join(os.tmpdir(), "legal-pages-"));
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  rmSync(fixtureDir, { recursive: true, force: true });
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("terms and privacy pages", () => {
  it("AC-LP-01 Visitor sees the published terms, with their headings, at /terms", async () => {
    serve({ "terms.md": PUBLISHED_TERMS });
    const { default: Page } = await import("@/app/terms/page");

    render(Page());

    expect(screen.getByRole("heading", { level: 1, name: "ShowUp Terms of Service" })).toBeVisible();
    const section = screen.getByRole("heading", { level: 2, name: "1. Definitions" });
    expect(section).toHaveAttribute("id", "1-definitions");
    // Tokens are filled from the support constants (gate review M1); GFM links the address.
    expect(screen.getByRole("link", { name: "support@showup.dev" })).toHaveAttribute("href", "mailto:support@showup.dev");
    expect(screen.getByText(/We aim to reply within two working days\./)).toBeVisible();
  });

  it("AC-LP-02 Visitor sees the privacy policy at /privacy, with its tables rendered as tables", async () => {
    serve({ "privacy.md": PUBLISHED_PRIVACY });
    const { default: Page } = await import("@/app/privacy/page");

    render(Page());

    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Provider" })).toBeVisible();
    expect(within(table).getByRole("cell", { name: "Payments" })).toBeVisible();
  });

  it("AC-LP-03 System shows not-found for a legal page whose file is a draft", async () => {
    serve({ "terms.md": PUBLISHED_TERMS.replace("status: published", "status: draft") });
    const { default: Page } = await import("@/app/terms/page");

    expect(() => Page()).toThrow("NOT_FOUND");
  });

  it("AC-LP-04 System rejects published text holding any bracketed placeholder, REVIEW note or DRAFT banner", async () => {
    const { assertPublishable } = await import("@/lib/legal-documents");
    const rejected = [
      "We keep it for [90] days.",
      "Hosted in [REGION — e.g. EU/US].",
      "Registration number **[ICO\nREGISTRATION NUMBER]**.",
      "Email {{support_email}}.",
      "> **REVIEW:** check this.",
      "> **DRAFT for review**",
      "By **[OWNER FULL LEGAL NAME]**.",
    ];
    for (const text of rejected) {
      expect(() => assertPublishable(text), text).toThrow(/not publishable/);
    }
    expect(() =>
      assertPublishable("See our [Privacy Policy](/privacy) and the [agreement](https://stripe.com/legal/connect-account).")
    ).not.toThrow();
  });

  it("AC-LP-05 System refuses to render a published fixture that still holds a placeholder", async () => {
    serve({ "terms.md": `${PUBLISHED_TERMS}\nWe keep data for [90] days.\n` });
    const { default: Page } = await import("@/app/terms/page");

    expect(() => Page()).toThrow(/not publishable: placeholder \[90\]/);
  });

  it("AC-LP-06 System lists a legal page in the sitemap only when its file is published", async () => {
    serve({
      "terms.md": PUBLISHED_TERMS,
      "privacy.md": PUBLISHED_PRIVACY.replace("status: published", "status: draft"),
    });
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://showup.test");
    const { default: sitemap } = await import("@/app/sitemap");

    const urls = sitemap().map((entry) => entry.url);

    expect(urls).toContain("https://showup.test/terms");
    expect(urls).toContain("https://showup.test/contact");
    expect(urls).not.toContain("https://showup.test/privacy");
  });

  it("AC-LP-13 System fails when an analytics or tracking package is added without the privacy policy changing", () => {
    // The privacy policy (section 6 Cookies, section 7 sub-processors) promises
    // strictly necessary cookies and no analytics. Adding any of these packages
    // makes that false: update the policy, then this list (gate review M2).
    const TRACKING = [
      "@vercel/analytics",
      "@vercel/speed-insights",
      "posthog-js",
      "posthog-node",
      "react-ga4",
      "react-gtm-module",
      "@next/third-parties",
      "@segment/analytics-next",
      "mixpanel-browser",
      "@amplitude/analytics-browser",
      "@hotjar/browser",
      "@microsoft/clarity",
      "@fullstory/browser",
    ];
    const pkg = JSON.parse(realReadFileSync(path.join(process.cwd(), "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const installed = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const found = TRACKING.filter((name) => installed.includes(name));

    expect(found, "Update privacy policy sections 6 and 7 before adding a tracking package").toEqual([]);
  });
});

describe("contact page and support address", () => {
  it("AC-LP-07 Visitor sees support@showup.dev and the reply time on /contact", async () => {
    const { default: ContactPage } = await import("@/app/contact/page");

    render(ContactPage());

    const link = screen.getByRole("link", { name: "support@showup.dev" });
    expect(link).toHaveAttribute("href", "mailto:support@showup.dev");
    expect(screen.getByText(/We aim to reply within two working days\./)).toBeVisible();
  });

  it("AC-LP-08 Merchant sees a support link to support@showup.dev when payment confirmation is slow", async () => {
    vi.useFakeTimers();
    mocks.getSubscriptionStatus.mockResolvedValue("trialing");
    const { default: ProcessingPage } = await import("@/app/app/billing/processing/page");

    render(<ProcessingPage />);
    // Seven polls two seconds apart switch the page to its fallback state.
    for (let i = 0; i < 8; i += 1) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_000);
      });
    }

    const link = screen.getByRole("link", { name: "Contact support" });
    expect(link).toHaveAttribute("href", "mailto:support@showup.dev");
  });

  it("AC-LP-12 Visitor following the contact page's privacy-rights link lands on that section's heading", async () => {
    const { PRIVACY_RIGHTS_HREF } = await import("@/lib/legal-slug");
    const { parseLegalFile, fillTokens } = await import("@/lib/legal-documents");
    const { LegalDocument } = await import("@/components/legal/legal-document");
    // The real privacy file, whatever its status: the anchor must exist in the text that will publish.
    const raw = realReadFileSync(path.join(process.cwd(), "src", "content", "legal", "privacy.md"), "utf8");

    const { container } = render(<LegalDocument markdown={fillTokens(parseLegalFile(raw).body)} />);

    const id = PRIVACY_RIGHTS_HREF.split("#")[1] ?? "";
    const target = container.querySelector(`[id="${id}"]`);
    expect(target?.tagName).toBe("H2");
    expect(target).toHaveTextContent("11. Your rights");
  });
});

describe("consent points", () => {
  it("AC-LP-10 Merchant sees links to the terms and privacy policy under the create-account button", async () => {
    const { SignUpForm } = await import("@/components/auth/sign-up-form");

    render(<SignUpForm />);

    const line = screen.getByText(/By creating an account you agree to the/);
    expect(within(line).getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms");
    expect(within(line).getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy");
    const button = screen.getByRole("button", { name: "Create account" });
    expect(button.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("AC-LP-11 Customer sees the shop named as the booking party, with privacy and terms links, before submitting", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ slots: [] }), { status: 200 }))
    );
    const { BookingForm } = await import("@/components/booking/booking-form");

    render(
      <BookingForm
        shopSlug="trimz"
        shopName="Trimz Barbers"
        timezone="UTC"
        slotMinutes={60}
        defaultDate="2027-01-04"
        paymentsEnabled={false}
      />
    );

    const notice = screen.getByText(/Your booking is with Trimz Barbers\. ShowUp handles your details for them/);
    expect(within(notice).getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(within(notice).getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    const submit = screen.getByRole("button", { name: "Confirm booking" });
    expect(notice.compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
