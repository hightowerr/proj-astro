import { defineCronRoute } from "@/lib/cron-route";
import { STALE_PAYMENT_AGE_MS, sweepStalePayments } from "@/lib/payment-sync";

export const runtime = "nodejs";

const BATCH_SIZE = 100;

/**
 * Daily sweep of payments whose webhook never arrived (UC-8 flow 6a, #241). Vercel
 * Hobby runs cron once a day; the Merchant's dashboard sweeps its own shop between
 * runs. `repaired` above zero means the webhook failed to deliver those payments.
 */
async function run() {
  const result = await sweepStalePayments({
    olderThanMs: STALE_PAYMENT_AGE_MS,
    limit: BATCH_SIZE,
  });

  if (result.repaired > 0) {
    console.warn(
      "[sync-stale-payments] repaired payments the webhook did not deliver — check the Stripe webhook endpoints",
      { repaired: result.repaired, checked: result.checked }
    );
  }

  return Response.json(result);
}

const route = defineCronRoute(run, { lease: "sync-stale-payments" });
export const GET = route.GET;
export const POST = route.POST;
