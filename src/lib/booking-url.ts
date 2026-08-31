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
