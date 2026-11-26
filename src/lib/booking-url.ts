import { ensureManageToken } from "@/lib/manage-tokens";

const normalizeOrigin = (origin: string) => origin.replace(/\/$/, "");

export const buildBookingBaseUrl = (req: Request, shopSlug: string) => {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return `${normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL)}/book/${shopSlug}`;
  }

  let origin = "http://localhost:3000";

  try {
    const url = new URL(req.url);
    const forwardedHost = req.headers.get("x-forwarded-host");
    if (forwardedHost) {
      const forwardedProto =
        req.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
      origin = `${forwardedProto}://${forwardedHost}`;
    } else if (url.origin) {
      origin = url.origin;
    }
  } catch {
    // keep default
  }

  return `${normalizeOrigin(origin)}/book/${shopSlug}`;
};

/**
 * Build the absolute manage link for an appointment (UC-9 BR-1).
 *
 * Every message that offers "Manage" uses this, so the customer reaches the
 * page that carries the cancel control. The booking page does not carry one,
 * which is #164. The senders run outside a web request, so the origin comes
 * from `NEXT_PUBLIC_APP_URL`.
 */
export const buildManageUrl = async (appointmentId: string) => {
  const token = await ensureManageToken(appointmentId);
  const origin = normalizeOrigin(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  );

  return `${origin}/manage/${token}`;
};
