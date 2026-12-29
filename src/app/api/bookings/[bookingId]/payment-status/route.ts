import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { paymentStripeOptions } from "@/lib/payment-stripe-options";
import { syncPaymentIntent } from "@/lib/payment-sync";
import { checkPaymentStatusRateLimit } from "@/lib/rate-limit";
import { appointments, payments } from "@/lib/schema";
import { getStripeClient, stripeIsMocked } from "@/lib/stripe";

const paramsSchema = z.object({ bookingId: z.string().uuid() });

export type BookingPaymentState = "booked" | "processing" | "pending";

const readState = async (bookingId: string) => {
  const [row] = await db
    .select({
      status: appointments.status,
      paymentRequired: appointments.paymentRequired,
      paymentStatus: payments.status,
      paymentIntentId: payments.stripePaymentIntentId,
      stripeAccountId: payments.stripeAccountId,
    })
    .from(appointments)
    .leftJoin(payments, eq(payments.appointmentId, appointments.id))
    .where(eq(appointments.id, bookingId))
    .limit(1);
  return row ?? null;
};

/**
 * The booking page's return check (UC-8 step 6, BR-12 and BR-13, #241). After the
 * Customer pays, the page asks here instead of assuming: ShowUp checks the payment with
 * Stripe and applies it through the payment-sync module, so the booking is booked and
 * confirmed even if the webhook never arrives. The page says "paid" only on `booked`.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ bookingId: string }> }
) {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) {
    return Response.json({ error: "Invalid booking id" }, { status: 400 });
  }

  // Its own counter (VERIFY F1): the poll must not spend the booking-create budget.
  const limited = await checkPaymentStatusRateLimit(req);
  if (!limited.ok) {
    return Response.json(
      { error: "Too many requests" },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } }
    );
  }

  const bookingId = parsed.data.bookingId;
  let row = await readState(bookingId);
  if (!row) {
    return Response.json({ error: "Booking not found" }, { status: 404 });
  }

  if (row.status !== "booked" && row.paymentRequired && row.paymentIntentId && !stripeIsMocked()) {
    try {
      const intent = await getStripeClient().paymentIntents.retrieve(
        row.paymentIntentId,
        {},
        paymentStripeOptions({ stripeAccountId: row.stripeAccountId })
      );
      await syncPaymentIntent(intent, { accountId: row.stripeAccountId });
      row = (await readState(bookingId)) ?? row;
    } catch (error) {
      // Never an error for the Customer: the page falls back to "received" (BR-13).
      console.error("[payment-status] Stripe check failed", { bookingId, error });
    }
  }

  const state: BookingPaymentState =
    row.status === "booked"
      ? "booked"
      : row.paymentStatus === "processing"
        ? "processing"
        : "pending";
  return Response.json({ state });
}
