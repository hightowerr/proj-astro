import { isRedirectError } from "next/dist/client/components/redirect-error";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getShopByOwnerId } from "@/lib/queries/shops";
import { getRedisClient } from "@/lib/redis";
import { connectPromptEvents } from "@/lib/schema";
import { requireAuth } from "@/lib/session";

const bodySchema = z.object({
  eventType: z.enum(["shown", "clicked"]),
  triggerType: z.enum(["no_show", "day_7_fallback"]),
});

const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_SECONDS = 60;

async function isRateLimited(shopId: string): Promise<boolean> {
  try {
    const redis = getRedisClient();
    const key = `connect_prompt_rl:${shopId}`;
    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, RATE_LIMIT_WINDOW_SECONDS);
    }
    return count > RATE_LIMIT_MAX;
  } catch {
    // Redis failure should not block the endpoint — allow the request
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const shop = await getShopByOwnerId(session.user.id);

    if (!shop) {
      return NextResponse.json({ error: "No shop" }, { status: 404 });
    }

    const parsed = bodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const { eventType, triggerType } = parsed.data;

    if (await isRateLimited(shop.id)) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    // Dedup "shown" atomically via partial unique index (shop_id WHERE event_type = 'shown')
    const inserted = await db
      .insert(connectPromptEvents)
      .values({ shopId: shop.id, eventType, triggerType })
      .onConflictDoNothing()
      .returning({ id: connectPromptEvents.id });

    return NextResponse.json({ ok: true, deduped: inserted.length === 0 });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
