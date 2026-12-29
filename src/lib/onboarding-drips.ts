import { and, eq, gte, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/html";
import { getJobsHistoryFloor } from "@/lib/jobs-history-floor";
import { messageDedup, shops, user, eventTypes, shopPolicies, appointments } from "@/lib/schema";

/**
 * Onboarding drip email definitions.
 *
 * Each drip fires on a specific trial day. Some are always sent;
 * others are skipped when the user has already completed that step.
 */

type DripKey =
  | "welcome"
  | "value-check-in"
  | "create-services"
  | "set-policies"
  | "share-link"
  | "trial-warning-2d"
  | "trial-warning-1d"
  | "trial-expired";

interface DripDefinition {
  day: number;
  key: DripKey;
  /** Previous key for this drip slot — checked during dedup to prevent re-send after rename. */
  legacyKey?: string;
  subject: string;
  /** Return true to SKIP this drip (condition already met). */
  skipIf?: (ctx: ShopContext) => Promise<boolean>;
  body: (ctx: ShopContext) => string;
  ctaUrl: (appUrl: string) => string;
  ctaLabel: string;
}

interface ShopContext {
  shopId: string;
  shopName: string;
  firstName: string;
  email: string;
  stripeOnboardingStatus: string;
  slug: string;
}

const DRIP_SCHEDULE: DripDefinition[] = [
  {
    day: 1,
    key: "welcome",
    subject: "Here's how to get started with ShowUp",
    ctaLabel: "Open your dashboard",
    ctaUrl: (appUrl) => `${appUrl}/app/dashboard`,
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nYou're on a 14-day free trial. Here's the quick path to start protecting your bookings:\n\n1. Connect Stripe so you can collect deposits\n2. Create your services (event types)\n3. Set your cancellation and deposit policies\n4. Share your booking link with clients\n\nYou can do all of this from your dashboard.\n\n-- ShowUp`,
  },
  {
    day: 3,
    key: "value-check-in",
    // Renamed from "connect-stripe" — legacy key checked during dedup to prevent re-send
    legacyKey: "connect-stripe",
    subject: "How's your first week with ShowUp?",
    ctaLabel: "View your dashboard",
    ctaUrl: (appUrl) => `${appUrl}/app/dashboard`,
    skipIf: async (ctx) => ctx.stripeOnboardingStatus === "complete",
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nYou've been on ShowUp for a few days. Your booking page is live and customers can book directly.\n\nCheck your dashboard to see your bookings, customer profiles, and reliability scores.\n\n-- ShowUp`,
  },
  {
    day: 5,
    key: "create-services",
    subject: "Create your first service to start taking bookings",
    ctaLabel: "Create a service",
    ctaUrl: (appUrl) => `${appUrl}/app/settings/services`,
    skipIf: async (ctx) => {
      const result = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(eventTypes)
        .where(eq(eventTypes.shopId, ctx.shopId));
      return (result[0]?.count ?? 0) > 0;
    },
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nYou haven't created any services yet. Services define what you offer -- name, duration, and deposit amount. Once you have at least one, your booking page goes live.\n\n-- ShowUp`,
  },
  {
    day: 7,
    key: "set-policies",
    subject: "Set your cancellation and deposit policies",
    ctaLabel: "Set policies",
    ctaUrl: (appUrl) => `${appUrl}/app/settings/payment-policy`,
    skipIf: async (ctx) => {
      const result = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(shopPolicies)
        .where(eq(shopPolicies.shopId, ctx.shopId));
      return (result[0]?.count ?? 0) > 0;
    },
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nPolicies control how deposits and cancellations work for your shop. Set them up so clients know the rules before they book.\n\n-- ShowUp`,
  },
  {
    day: 10,
    key: "share-link",
    subject: "Share your booking link and get your first booking",
    ctaLabel: "View your booking page",
    ctaUrl: (appUrl) => `${appUrl}/app/dashboard`,
    skipIf: async (ctx) => {
      const result = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(appointments)
        .where(eq(appointments.shopId, ctx.shopId));
      return (result[0]?.count ?? 0) > 0;
    },
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nYour booking page is live at your unique link. Share it on social media, in your email signature, or send it directly to clients. The sooner you get bookings flowing, the sooner ShowUp starts protecting your revenue.\n\n-- ShowUp`,
  },
  {
    day: 12,
    key: "trial-warning-2d",
    subject: "Your ShowUp trial ends in 2 days",
    ctaLabel: "Subscribe now",
    ctaUrl: (appUrl) => `${appUrl}/app/billing/subscribe`,
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nYour 14-day ShowUp trial ends in 2 days. Subscribe now to keep your booking page live and continue collecting deposits.\n\nIf you don't subscribe, your shop will be paused and clients won't be able to book.\n\n-- ShowUp`,
  },
  {
    day: 13,
    key: "trial-warning-1d",
    subject: "Last day of your ShowUp trial -- subscribe to keep going",
    ctaLabel: "Subscribe now",
    ctaUrl: (appUrl) => `${appUrl}/app/billing/subscribe`,
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nThis is your last day on the ShowUp free trial. Subscribe today to keep your booking page, deposits, and no-show protection active.\n\n-- ShowUp`,
  },
  {
    day: 14,
    key: "trial-expired",
    subject: "Your ShowUp trial has ended",
    ctaLabel: "Reactivate now",
    ctaUrl: (appUrl) => `${appUrl}/app/billing/subscribe`,
    body: (ctx) =>
      `Hi ${ctx.firstName},\n\nYour ShowUp trial has ended and your shop has been paused. Reactivate any time by subscribing -- your data is still here and nothing has been deleted.\n\n-- ShowUp`,
  },
];

/**
 * Process onboarding drip emails for all trialing shops.
 *
 * Called from the resolve-outcomes cron after outcome resolution, inside that job's
 * lease (#236 decision D3). Failures here never block outcome resolution.
 */
/**
 * User-keyed activation track (UC-5 BR-4, #101).
 *
 * The trial sequence above is keyed to `shop.createdAt`, so a merchant who
 * registers and never creates a shop drops out of every nurture. This short
 * track is keyed to `user.createdAt` and fires only while the user has no shop.
 * It stops as soon as a shop exists, and the trial sequence takes over.
 */
type ActivationDefinition = {
  day: number;
  key: string;
  subject: string;
  ctaLabel: string;
  body: (firstName: string) => string;
};

const ACTIVATION_TRACK: ActivationDefinition[] = [
  {
    day: 1,
    key: "activation-finish-setup",
    subject: "Finish setting up your ShowUp shop",
    ctaLabel: "Finish setup",
    body: (firstName) =>
      `Hi ${firstName},\n\nYou created a ShowUp account but have not set up your shop yet, so you cannot take bookings.\n\nIt takes a few minutes:\n\n1. Add your business details\n2. Create your first service\n3. Connect Stripe so you can collect deposits\n\n-- ShowUp`,
  },
  {
    day: 3,
    key: "activation-still-waiting",
    subject: "Your ShowUp account is waiting",
    ctaLabel: "Finish setup",
    body: (firstName) =>
      `Hi ${firstName},\n\nYour ShowUp account is still waiting for a shop. Once it is set up you get deposits held against no-shows, automatic reminders, and a reliability score for every customer.\n\nYou can finish in a few minutes from your dashboard.\n\n-- ShowUp`,
  },
];

/**
 * Render a drip email. Shared by the shop-keyed trial sequence and the
 * user-keyed activation track so the two cannot drift apart.
 */
function renderDripEmail(input: {
  bodyText: string;
  ctaLabel: string;
  ctaUrl: string;
}): { html: string; text: string } {
  const { bodyText, ctaLabel, ctaUrl } = input;
  const text = `${bodyText}\n\n${ctaLabel}: ${ctaUrl}`;
  // Attribute-escape the href like renderAuthEmail does. The value is
  // app-constructed today, but the two renderers should not differ.
  const ctaUrlHtml = escapeHtml(ctaUrl);
  const html = `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:16px 0;background-color:#ffffff;font-family:system-ui,sans-serif">
  <div style="max-width:600px;margin:0 auto;padding:44px 56px">
    <div style="margin-bottom:36px">
      <span style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#001e40">ShowUp</span>
    </div>
    ${escapeHtml(bodyText)
      .split("\n\n")
      .map((p) => `<p style="font-size:15.5px;line-height:1.65;color:#111827">${p.replace(/\n/g, "<br>")}</p>`)
      .join("\n    ")}
    <div style="text-align:center;margin:32px 0">
      <a href="${ctaUrlHtml}" style="display:inline-block;padding:14px 36px;background:#001e40;color:#fff;text-decoration:none;border-radius:12px;font-size:15.5px;font-weight:700">${ctaLabel} &rarr;</a>
    </div>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:32px 0">
    <p style="font-size:11.5px;color:#737780;line-height:1.6">You're receiving this because you signed up for ShowUp. This is a transactional onboarding message.</p>
    <p style="font-size:11.5px;color:#737780;margin:0;padding:16px 0 0"><span style="font-weight:800;letter-spacing:.14em;text-transform:uppercase">SHOWUP</span><span style="padding:0 7px">&middot;</span>Stop losing money to no-shows.</p>
  </div>
</body>
</html>`;
  return { html, text };
}

export async function processOnboardingDrips(): Promise<{
  processed: number;
  sent: number;
  activationSent: number;
  skipped: number;
  errors: Array<{ shopId: string; error: string }>;
}> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  // History floor (UC-4 BR-6, #101): the drip selection has no natural lower bound, so a
  // first run would email every trialing shop created in the last 14 days — including
  // pre-launch and test shops. Fail closed: with no floor configured, send nothing.
  const floor = getJobsHistoryFloor();
  if (!floor) {
    console.warn(
      "[onboarding-drips] JOBS_HISTORY_FLOOR not configured; sending nothing"
    );
    return { processed: 0, sent: 0, activationSent: 0, skipped: 0, errors: [] };
  }

  // Fetch trialing shops created on or after the floor, with their owner email
  const trialingShops = await db
    .select({
      shopId: shops.id,
      shopName: shops.name,
      shopSlug: shops.slug,
      ownerName: user.name,
      ownerEmail: user.email,
      createdAt: shops.createdAt,
      stripeOnboardingStatus: shops.stripeOnboardingStatus,
    })
    .from(shops)
    .innerJoin(user, eq(shops.ownerUserId, user.id))
    .where(
      and(eq(shops.subscriptionStatus, "trialing"), gte(shops.createdAt, floor))
    );

  let sent = 0;
  let skipped = 0;
  const errors: Array<{ shopId: string; error: string }> = [];

  for (const shop of trialingShops) {
    try {
      // Use UTC calendar days, not elapsed milliseconds, so the result
      // is independent of what time of day the shop was created or the
      // cron fires.
      const nowUTC = new Date();
      const todayUTC = Date.UTC(nowUTC.getUTCFullYear(), nowUTC.getUTCMonth(), nowUTC.getUTCDate());
      const createdUTC = Date.UTC(shop.createdAt.getUTCFullYear(), shop.createdAt.getUTCMonth(), shop.createdAt.getUTCDate());
      const trialDay = Math.round((todayUTC - createdUTC) / (24 * 60 * 60 * 1000));

      // Find the drip that matches this trial day
      const drip = DRIP_SCHEDULE.find((d) => d.day === trialDay);
      if (!drip) {
        continue; // No drip for this day
      }

      const ctx: ShopContext = {
        shopId: shop.shopId,
        shopName: shop.shopName,
        firstName: (shop.ownerName ?? "").split(" ")[0] || "there",
        email: shop.ownerEmail,
        stripeOnboardingStatus: shop.stripeOnboardingStatus,
        slug: shop.shopSlug,
      };

      // Check skip condition
      if (drip.skipIf) {
        const shouldSkip = await drip.skipIf(ctx);
        if (shouldSkip) {
          skipped += 1;
          continue;
        }
      }

      // Dedup: has this drip already been sent for this shop?
      // Check legacy key first to prevent re-send after key rename
      if (drip.legacyKey) {
        const legacyDedupKey = `onboarding-drip:${drip.legacyKey}:${shop.shopId}`;
        const legacyExists = await db.query.messageDedup.findFirst({
          where: (t, { eq }) => eq(t.dedupKey, legacyDedupKey),
          columns: { dedupKey: true },
        });
        if (legacyExists) {
          skipped += 1;
          continue;
        }
      }

      const dedupKey = `onboarding-drip:${drip.key}:${shop.shopId}`;
      const inserted = await db
        .insert(messageDedup)
        .values({ dedupKey })
        .onConflictDoNothing()
        .returning({ dedupKey: messageDedup.dedupKey });

      if (inserted.length === 0) {
        // Already sent
        skipped += 1;
        continue;
      }

      const { html, text } = renderDripEmail({
        bodyText: drip.body(ctx),
        ctaLabel: drip.ctaLabel,
        ctaUrl: drip.ctaUrl(appUrl),
      });

      const result = await sendEmail({
        to: shop.ownerEmail,
        subject: drip.subject,
        html,
        text,
      });

      if (result.success) {
        sent += 1;
        console.warn(
          `[onboarding-drips] sent ${drip.key} to shop ${shop.shopId}`
        );
      } else {
        errors.push({
          shopId: shop.shopId,
          error: result.error ?? "Unknown send failure",
        });
      }
    } catch (error) {
      errors.push({
        shopId: shop.shopId,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  // ---- Activation track: users past the floor who still have no shop -------
  let activationSent = 0;
  const stalledUsers = await db
    .select({
      userId: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    })
    .from(user)
    .leftJoin(shops, eq(shops.ownerUserId, user.id))
    .where(and(gte(user.createdAt, floor), isNull(shops.id)));

  for (const stalled of stalledUsers) {
    try {
      const nowUTC = new Date();
      const todayUTC = Date.UTC(
        nowUTC.getUTCFullYear(),
        nowUTC.getUTCMonth(),
        nowUTC.getUTCDate()
      );
      const createdUTC = Date.UTC(
        stalled.createdAt.getUTCFullYear(),
        stalled.createdAt.getUTCMonth(),
        stalled.createdAt.getUTCDate()
      );
      const signupDay = Math.round(
        (todayUTC - createdUTC) / (24 * 60 * 60 * 1000)
      );

      const step = ACTIVATION_TRACK.find((a) => a.day === signupDay);
      if (!step) {
        continue;
      }

      const dedupKey = `activation-drip:${step.key}:${stalled.userId}`;
      const inserted = await db
        .insert(messageDedup)
        .values({ dedupKey })
        .onConflictDoNothing()
        .returning({ dedupKey: messageDedup.dedupKey });

      if (inserted.length === 0) {
        skipped += 1;
        continue;
      }

      const firstName = (stalled.name ?? "").split(" ")[0] || "there";
      const { html, text } = renderDripEmail({
        bodyText: step.body(firstName),
        ctaLabel: step.ctaLabel,
        ctaUrl: `${appUrl}/app`,
      });

      const result = await sendEmail({
        to: stalled.email,
        subject: step.subject,
        html,
        text,
      });

      if (result.success) {
        activationSent += 1;
        console.warn(
          `[onboarding-drips] sent ${step.key} to user ${stalled.userId}`
        );
      } else {
        errors.push({
          shopId: `user:${stalled.userId}`,
          error: result.error ?? "Unknown send failure",
        });
      }
    } catch (error) {
      errors.push({
        shopId: `user:${stalled.userId}`,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {
    processed: trialingShops.length + stalledUsers.length,
    activationSent,
    sent,
    skipped,
    errors,
  };
}
