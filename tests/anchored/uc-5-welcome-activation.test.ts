// Anchored test for UC-5 (merchant welcome and activation), AC-33 to AC-38.
//
// AC-33/34 assert the sign-up email's content and the demotion of verification; they
// need no database. AC-35 to AC-38 drive processOnboardingDrips against seeded users
// and shops. @/lib/email is mocked throughout, so no test here can send real mail.
import { randomUUID } from "node:crypto";
import { eq, like } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requirePostgresUrl } from "@/test/db-test-guard";

const { sendEmailMock } = vi.hoisted(() => ({
  sendEmailMock: vi.fn(
    async (_params: {
      to?: string;
      subject?: string;
      html?: string;
      text?: string;
    }) => ({ success: true as const })
  ),
}));
vi.mock("@/lib/email", () => ({ sendEmail: sendEmailMock }));

const hasPostgresUrl = Boolean(
  requirePostgresUrl("tests/anchored/uc-5-welcome-activation.test.ts")
);

const [{ db }, { createShop }, schema, drips, authEmails] = await Promise.all([
  import("@/lib/db"),
  import("@/lib/queries/shops"),
  import("@/lib/schema"),
  import("@/lib/onboarding-drips"),
  import("@/lib/auth-emails"),
]);

const { messageDedup, shops, user } = schema;
const { processOnboardingDrips } = drips;
const { sendVerificationEmail } = authEmails;

const describeIf = hasPostgresUrl ? describe : describe.skip;

const APP_URL = "https://app.test";
const VERIFY_URL = "https://app.test/api/auth/verify-email?token=tok123";
const DAY = 24 * 60 * 60 * 1000;

const utcMidnight = () => {
  const n = new Date();
  return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
};

const sentTo = (email: string) =>
  sendEmailMock.mock.calls
    .map((c) => c[0])
    .filter((p) => p?.to === email);

const seedUser = async (daysAgo: number) => {
  const id = randomUUID();
  await db.insert(user).values({
    id,
    name: "Nia Blake",
    email: `uc5_${id}@example.com`,
    emailVerified: false,
    createdAt: new Date(utcMidnight() - daysAgo * DAY),
  });
  return { userId: id, email: `uc5_${id}@example.com` };
};

const cleanup = async (userId: string) => {
  const owned = await db
    .select({ id: shops.id })
    .from(shops)
    .where(eq(shops.ownerUserId, userId));
  // Leave no dedup rows behind: they outlive the seeded rows otherwise.
  for (const s of owned) {
    await db
      .delete(messageDedup)
      .where(like(messageDedup.dedupKey, `onboarding-drip:%:${s.id}`));
  }
  await db
    .delete(messageDedup)
    .where(like(messageDedup.dedupKey, `activation-drip:%:${userId}`));
  await db.delete(shops).where(eq(shops.ownerUserId, userId));
  await db.delete(user).where(eq(user.id, userId));
};

describeIf("UC-5 welcome and activation", () => {
  beforeEach(() => {
    sendEmailMock.mockClear();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", APP_URL);
    // Floor well back so seeded users and shops are in range.
    vi.stubEnv(
      "JOBS_HISTORY_FLOOR",
      new Date(utcMidnight() - 30 * DAY).toISOString()
    );
  });

  it("AC-33 sends a sign-up email whose subject and body state the account is ready", async () => {
    await sendVerificationEmail({
      user: { email: "merchant@example.com", name: "Mia Stone" },
      url: VERIFY_URL,
    });

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    const call = sendEmailMock.mock.calls[0]?.[0];
    expect(call?.to).toBe("merchant@example.com");
    expect(call?.subject).toContain("your account is ready");
    expect(call?.html).toContain("Welcome to ShowUp");
    expect(call?.html).toContain("Your account is ready");
    expect(call?.text).toContain("Your account is ready");
  });

  it("AC-34 renders email verification as a secondary link, with the dashboard as the primary action", async () => {
    await sendVerificationEmail({
      user: { email: "merchant@example.com", name: "Mia Stone" },
      url: VERIFY_URL,
    });

    const call = sendEmailMock.mock.calls[0]?.[0];
    const html = call?.html ?? "";

    // The primary CTA anchor's href is the dashboard — and is not the verify URL.
    expect(html).toContain(`href="${APP_URL}/app/dashboard" class="em-cta"`);
    expect(html).not.toContain(`href="${VERIFY_URL}" class="em-cta"`);
    expect(html).toContain("Open your dashboard");

    // The verify URL is still delivered, as the secondary action.
    expect(html).toContain("Please also confirm your email address");
    expect(html).toContain(VERIFY_URL);
    expect(call?.text).toContain(VERIFY_URL);
  });

  it("AC-35 emails an activation nudge to a merchant who has no shop", async () => {
    const m = await seedUser(1); // one day since sign-up, no shop
    try {
      await processOnboardingDrips();

      const mine = sentTo(m.email);
      expect(mine).toHaveLength(1);
      expect(mine[0]?.subject).toBe("Finish setting up your ShowUp shop");
    } finally {
      await cleanup(m.userId);
    }
  });

  it("AC-36 emails no activation nudge to a merchant who has a shop", async () => {
    const m = await seedUser(1);
    const shop = await createShop({
      ownerUserId: m.userId,
      name: "Has A Shop",
      slug: `uc5-${m.userId.slice(0, 8)}`,
    });
    // Shop is one day old too, so the day-1 trial drip is the one that applies.
    await db
      .update(shops)
      .set({ createdAt: new Date(utcMidnight() - 1 * DAY) })
      .where(eq(shops.id, shop.id));

    try {
      await processOnboardingDrips();

      const subjects = sentTo(m.email).map((p) => p?.subject);
      expect(subjects).not.toContain("Finish setting up your ShowUp shop");
      expect(subjects).not.toContain("Your ShowUp account is waiting");
    } finally {
      await cleanup(m.userId);
    }
  });

  it("AC-37 emails each activation nudge once", async () => {
    const m = await seedUser(1);
    try {
      await processOnboardingDrips();
      await processOnboardingDrips();

      expect(sentTo(m.email)).toHaveLength(1);
    } finally {
      await cleanup(m.userId);
    }
  });

  it("AC-38 sends no second welcome in the day-1 trial drip", async () => {
    const m = await seedUser(1);
    const shop = await createShop({
      ownerUserId: m.userId,
      name: "Trial Drip Shop",
      slug: `uc5d-${m.userId.slice(0, 8)}`,
    });
    await db
      .update(shops)
      .set({ createdAt: new Date(utcMidnight() - 1 * DAY) })
      .where(eq(shops.id, shop.id));

    try {
      await processOnboardingDrips();

      const mine = sentTo(m.email);
      expect(mine).toHaveLength(1);
      const dayOne = mine[0];
      expect(dayOne?.subject).toBe("Here's how to get started with ShowUp");
      expect(dayOne?.subject).not.toContain("Welcome");
      expect(dayOne?.text).not.toContain("Welcome to ShowUp");
    } finally {
      await cleanup(m.userId);
    }
  });
});
