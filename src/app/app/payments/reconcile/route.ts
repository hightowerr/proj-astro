import { sweepStalePayments } from "@/lib/payment-sync";
import { requireShopAuth } from "@/lib/session";

/**
 * Reconcile this shop's unsettled payments with Stripe, now and whatever their age.
 * It applies each through the one payment-sync module (UC-8 BR-12, #241), so it now
 * also sends the confirmation and holds a suspended shop's payout, as the webhook does.
 */
export async function POST() {
  const { shop } = await requireShopAuth();

  const result = await sweepStalePayments({ shopId: shop.id, olderThanMs: 0, limit: 500 });

  if (result.skipped) {
    return Response.json({ skipped: true, reason: result.skipped });
  }

  return Response.json({
    total: result.checked,
    updated: result.repaired,
    unchanged: result.checked - result.repaired - result.errors.length,
    errors: result.errors,
  });
}
