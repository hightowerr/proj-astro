import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { validateToken } from "@/lib/manage-tokens";
import {
  createSoonerAlert,
  cancelSoonerAlert,
  getActiveSoonerAlert,
  getCustomerTier,
} from "@/lib/queries/sooner-alerts";
import { appointments } from "@/lib/schema";

export const runtime = "nodejs";

interface RouteParams {
  params: Promise<{ token: string }>;
}

export async function POST(_request: Request, { params }: RouteParams) {
  const { token } = await params;

  try {
    const appointmentId = await validateToken(token);

    if (!appointmentId) {
      return Response.json(
        { error: "Invalid or expired token" },
        { status: 404 }
      );
    }

    const [row] = await db
      .select()
      .from(appointments)
      .where(eq(appointments.id, appointmentId))
      .limit(1);

    if (!row) {
      return Response.json(
        { error: "Appointment not found" },
        { status: 404 }
      );
    }

    if (row.status !== "booked" || row.startsAt <= new Date()) {
      return Response.json(
        { error: "Cannot register alert for this appointment" },
        { status: 400 }
      );
    }

    const tier = await getCustomerTier(row.customerId, row.shopId);

    if (tier !== "top") {
      return Response.json(
        { error: "Not eligible for Sooner Alerts" },
        { status: 403 }
      );
    }

    const existing = await getActiveSoonerAlert(appointmentId);

    if (existing) {
      return Response.json(
        { error: "Active alert already exists" },
        { status: 409 }
      );
    }

    if (!row.eventTypeId) {
      return Response.json(
        { error: "Appointment has no event type" },
        { status: 400 }
      );
    }

    const alert = await createSoonerAlert({
      shopId: row.shopId,
      appointmentId: row.id,
      eventTypeId: row.eventTypeId,
      customerId: row.customerId,
    });

    return Response.json(
      { id: alert!.id, status: alert!.status },
      { status: 201 }
    );
  } catch (error) {
    console.error("[sooner-alert] POST error:", error);
    return Response.json(
      { error: "Failed to register alert" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { token } = await params;

  try {
    const appointmentId = await validateToken(token);

    if (!appointmentId) {
      return Response.json(
        { error: "Invalid or expired token" },
        { status: 404 }
      );
    }

    const alert = await cancelSoonerAlert(appointmentId);

    if (!alert) {
      return Response.json(
        { error: "No active alert found" },
        { status: 404 }
      );
    }

    return Response.json({ status: "cancelled" });
  } catch (error) {
    console.error("[sooner-alert] DELETE error:", error);
    return Response.json(
      { error: "Failed to cancel alert" },
      { status: 500 }
    );
  }
}
