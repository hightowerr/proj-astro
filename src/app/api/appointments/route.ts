import { z } from "zod";
import { buildBookingBaseUrl } from "@/lib/booking-url";
import { ensureManageToken } from "@/lib/manage-tokens";
import { sendBookingConfirmationSMS, sendBookingConfirmationEmail } from "@/lib/messages";
import { normalizePhoneNumber } from "@/lib/phone";
import {
  createAppointment,
  InvalidSlotError,
  ShopClosedError,
  SlotTakenError,
} from "@/lib/queries/appointments";
import { getShopBySlug } from "@/lib/queries/shops";
import { checkBookingRateLimit } from "@/lib/rate-limit";

const createAppointmentSchema = z.object({
  shop: z.string().min(1),
  startsAt: z.string().datetime(),
  eventTypeId: z.string().uuid().optional(),
  customer: z.object({
    fullName: z.string().trim().min(1).max(120),
    phone: z.string().trim().min(1),
    email: z.string().trim().email(),
    smsOptIn: z.boolean().optional(),
    emailOptIn: z.boolean().optional().default(true),
  }),
});

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createAppointmentSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid request", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const startsAt = new Date(parsed.data.startsAt);
  if (Number.isNaN(startsAt.getTime())) {
    return Response.json({ error: "Invalid startsAt" }, { status: 400 });
  }

  const shop = await getShopBySlug(parsed.data.shop);
  if (!shop) {
    return Response.json({ error: "Shop not found" }, { status: 404 });
  }

  let phone: string;
  let email: string;
  try {
    phone = normalizePhoneNumber(parsed.data.customer.phone);
    email = normalizeEmail(parsed.data.customer.email);
  } catch (error) {
    return Response.json(
      { error: (error as Error).message ?? "Invalid customer details" },
      { status: 400 }
    );
  }

  const rateLimit_ = await checkBookingRateLimit(req, phone);
  if (!rateLimit_.ok) {
    return Response.json(
      { error: "Too many booking attempts. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rateLimit_.retryAfter) } }
    );
  }

  try {
    const bookingBaseUrl = buildBookingBaseUrl(req, shop.slug);
    const customerData: {
      fullName: string;
      phone: string;
      email: string;
      smsOptIn?: boolean;
      emailOptIn: boolean;
    } = {
      fullName: parsed.data.customer.fullName.trim(),
      phone,
      email,
      emailOptIn: parsed.data.customer.emailOptIn,
    };
    if (typeof parsed.data.customer.smsOptIn === "boolean") {
      customerData.smsOptIn = parsed.data.customer.smsOptIn;
    }
    const result = await createAppointment({
      shopId: shop.id,
      startsAt,
      customer: customerData,
      bookingBaseUrl,
      paymentsEnabled: shop.stripeOnboardingStatus === "complete",
      eventTypeId: parsed.data.eventTypeId ?? null,
    });
    // Send confirmation SMS + email for free bookings (paid bookings get notifications via payment webhook)
    const isFreeBooking =
      !result.paymentRequired && result.appointment.status === "booked";

    const smsPromise = isFreeBooking
      ? sendBookingConfirmationSMS(result.appointment.id).catch((error) => {
          console.error("Failed to send booking confirmation SMS", {
            appointmentId: result.appointment.id,
            error,
          });
        })
      : undefined;

    const emailPromise = isFreeBooking
      ? sendBookingConfirmationEmail(result.appointment.id).catch((error) => {
          console.error("Failed to send booking confirmation email", {
            appointmentId: result.appointment.id,
            error,
          });
        })
      : undefined;

    const [manageToken] = await Promise.all([
      ensureManageToken(result.appointment.id),
      smsPromise,
      emailPromise,
    ]);

    return Response.json({
      appointment: {
        id: result.appointment.id,
        shopId: result.appointment.shopId,
        startsAt: result.appointment.startsAt,
        endsAt: result.appointment.endsAt,
        status: result.appointment.status,
        paymentStatus: result.appointment.paymentStatus,
        paymentRequired: result.appointment.paymentRequired,
        createdAt: result.appointment.createdAt,
        bookingUrl: result.bookingUrl,
      },
      customer: {
        id: result.customer.id,
        fullName: result.customer.fullName,
        phone: result.customer.phone,
        email: result.customer.email,
      },
      payment: result.payment
        ? {
            id: result.payment.id,
            status: result.payment.status,
            amountCents: result.payment.amountCents,
            currency: result.payment.currency,
          }
        : null,
      amountCents: result.amountCents,
      currency: result.currency,
      paymentRequired: result.paymentRequired,
      clientSecret: result.clientSecret,
      stripeAccountId: result.stripeAccountId,
      bookingUrl: result.bookingUrl,
      manageToken,
    });
  } catch (error) {
    if (error instanceof SlotTakenError) {
      return Response.json({ error: "Slot taken" }, { status: 409 });
    }

    if (error instanceof InvalidSlotError) {
      return Response.json({ error: error.message }, { status: 400 });
    }

    if (error instanceof ShopClosedError) {
      return Response.json({ error: error.message }, { status: 400 });
    }

    return Response.json({ error: "Failed to create appointment" }, { status: 500 });
  }
}
