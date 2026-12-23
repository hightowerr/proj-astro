import { eq } from "drizzle-orm";
import { invalidateCacheKey } from "@/lib/cache";
import { defineCronRoute } from "@/lib/cron-route";
import { db } from "@/lib/db";
import { getTierDistributionCacheKey } from "@/lib/queries/dashboard";
import { aggregateAppointmentCounts, upsertCustomerScore } from "@/lib/queries/scoring";
import { customers, shops } from "@/lib/schema";
import { calculateScore, assignTier, flattenRecencyData } from "@/lib/scoring";

export const runtime = "nodejs";

const BATCH_SIZE = 50;


const parseShopId = (req: Request) => {
  const url = new URL(req.url);
  const shopId = url.searchParams.get("shopId");
  return shopId && shopId.trim().length > 0 ? shopId : null;
};

async function run(req: Request) {
  const shopIdFilter = parseShopId(req);
  let processed = 0;
  const errors: Array<{ customerId: string; shopId: string; error: string }> = [];

  const allShops = shopIdFilter
    ? [{ id: shopIdFilter }]
    : await db.select({ id: shops.id }).from(shops);

  for (const shop of allShops) {
    const shopCustomers = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.shopId, shop.id));

    for (let i = 0; i < shopCustomers.length; i += BATCH_SIZE) {
      const batch = shopCustomers.slice(i, i + BATCH_SIZE);

      for (const customer of batch) {
        try {
          await computeScoreAndTier(customer.id, shop.id);
          processed += 1;
        } catch (error) {
          errors.push({
            customerId: customer.id,
            shopId: shop.id,
            error: error instanceof Error ? error.message : String(error),
          });
        }
      }
    }

    await invalidateCacheKey(getTierDistributionCacheKey(shop.id));
  }

  return Response.json({
    processed,
    errors: errors.length,
    errorDetails: errors.slice(0, 25),
  });
}

export async function computeScoreAndTier(
  customerId: string,
  shopId: string
): Promise<void> {
  try {
    const { recencyData, lastActivityAt, voidedLast90Days } = await aggregateAppointmentCounts(
      customerId,
      shopId,
      180
    );
    const score = calculateScore(recencyData);

    if (!Number.isFinite(score) || score < 0 || score > 100) {
      throw new Error(`Invalid score computed: ${score}`);
    }

    const tier = assignTier(score, voidedLast90Days);
    const totals = flattenRecencyData(recencyData);

    await upsertCustomerScore({
      customerId,
      shopId,
      score,
      tier,
      windowDays: 180,
      stats: {
        ...totals,
        lastActivityAt: lastActivityAt ? lastActivityAt.toISOString() : null,
        voidedLast90Days,
      },
    });

  } catch (error) {
    console.error(`[recompute-scores] failed customer=${customerId} shop=${shopId}`, error);
    throw error;
  }
}

const route = defineCronRoute(run, {
  lease: "recompute-scores",
  // The skipped answer keeps its pre-#236 counts (R5).
  onSkipped: () =>
    Response.json({
      skipped: true,
      reason: "locked",
      processed: 0,
      errors: 0,
      errorDetails: [],
    }),
});
export const GET = route.GET;
export const POST = route.POST;
