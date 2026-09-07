import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { sendBookingConfirmationEmail } from "@/lib/messages";
import { messageDedup, messageLog } from "@/lib/schema";

export const runtime = "nodejs";

const INTERNAL_SECRET_HEADER = "x-internal-secret";

type ResendBody = {
  appointmentId: string;
};

const parseBody = async (req: Request): Promise<ResendBody | null> => {
  try {
    const body = (await req.json()) as unknown;
    if (
      typeof body !== "object" ||
      body === null ||
      typeof (body as { appointmentId?: unknown }).appointmentId !== "string" ||
      (body as { appointmentId: string }).appointmentId.trim() === ""
    ) {
      return null;
    }
    return { appointmentId: (body as { appointmentId: string }).appointmentId };
  } catch {
    return null;
  }
};

const authorize = (req: Request): Response | null => {
  const internalSecret = process.env.INTERNAL_SECRET;
  if (!internalSecret) {
    return Response.json(
      { error: "INTERNAL_SECRET not configured" },
      { status: 500 }
    );
  }
  const provided = req.headers.get(INTERNAL_SECRET_HEADER);
  if (!provided || provided !== internalSecret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
};

const inspect = async (appointmentId: string) => {
  const dedupKey = `booking_confirmation:email:${appointmentId}`;
  const [dedupRows, emailLogRows] = await Promise.all([
    db.select().from(messageDedup).where(eq(messageDedup.dedupKey, dedupKey)),
    db
      .select({
        id: messageLog.id,
        status: messageLog.status,
        providerMessageId: messageLog.providerMessageId,
        createdAt: messageLog.createdAt,
        sentAt: messageLog.sentAt,
      })
      .from(messageLog)
      .where(
        and(
          eq(messageLog.appointmentId, appointmentId),
          eq(messageLog.purpose, "booking_confirmation"),
          eq(messageLog.channel, "email")
        )
      ),
  ]);
  return { appointmentId, dedupKey, dedupRows: dedupRows.length, emailLogRows };
};

/**
 * Staging verification helper (GH #81 / TC5).
 *
 * GET  ?appointmentId=... — inspect dedup + message_log state, no send.
 * POST { appointmentId }  — re-run the booking confirmation email path for an
 *                            existing appointment, then return before/after state.
 *
 * Authentication: x-internal-secret header.
 */
export async function GET(req: Request) {
  const denied = authorize(req);
  if (denied) return denied;

  const appointmentId = new URL(req.url).searchParams.get("appointmentId");
  if (!appointmentId) {
    return Response.json({ error: "appointmentId required" }, { status: 400 });
  }

  return Response.json(await inspect(appointmentId));
}

export async function POST(req: Request) {
  const denied = authorize(req);
  if (denied) return denied;

  const body = await parseBody(req);
  if (!body) {
    return Response.json({ error: "appointmentId required" }, { status: 400 });
  }

  const before = await inspect(body.appointmentId);
  await sendBookingConfirmationEmail(body.appointmentId);
  const after = await inspect(body.appointmentId);

  return Response.json({
    appointmentId: body.appointmentId,
    dedupKey: after.dedupKey,
    dedupRows: after.dedupRows,
    emailLogRows: after.emailLogRows,
    emailSentByThisCall: after.emailLogRows.length > before.emailLogRows.length,
    dedupBlocked:
      before.dedupRows === 1 && after.emailLogRows.length === before.emailLogRows.length,
  });
}
