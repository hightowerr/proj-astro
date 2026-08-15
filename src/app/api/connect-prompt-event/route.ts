import { isRedirectError } from "next/dist/client/components/redirect-error";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getShopByOwnerId } from "@/lib/queries/shops";
import { connectPromptEvents } from "@/lib/schema";
import { requireAuth } from "@/lib/session";

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth();
    const shop = await getShopByOwnerId(session.user.id);

    if (!shop) {
      return NextResponse.json({ error: "No shop" }, { status: 404 });
    }

    const body = await request.json();
    const { eventType, triggerType } = body as {
      eventType: "shown" | "clicked";
      triggerType: "no_show" | "day_7_fallback";
    };

    if (!eventType || !triggerType) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // Dedup: for "shown", only insert if no prior "shown" for this shop
    if (eventType === "shown") {
      const existing = await db.query.connectPromptEvents.findFirst({
        where: (t, { and, eq }) =>
          and(eq(t.shopId, shop.id), eq(t.eventType, "shown")),
        columns: { id: true },
      });

      if (existing) {
        return NextResponse.json({ ok: true, deduped: true });
      }
    }

    await db.insert(connectPromptEvents).values({
      shopId: shop.id,
      eventType,
      triggerType,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    if (isRedirectError(error)) throw error;
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
