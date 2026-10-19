import { sql } from "drizzle-orm";
import { defineCronRoute } from "@/lib/cron-route";
import { db } from "@/lib/db";
import { sendAppointmentReminderSMS } from "@/lib/messages";
import { findHighRiskAppointments } from "@/lib/queries/appointments";

export const runtime = "nodejs";

const LOCK_ID = 482178;

async function run(_req: Request) {
  const lockResult = await db.execute(sql`select pg_try_advisory_lock(${LOCK_ID}) as locked`);
  const locked = lockResult[0]?.locked === true;

  if (!locked) {
    return Response.json({ skipped: true, reason: "locked" });
  }

  try {
    const appointments = await findHighRiskAppointments();
    let sent = 0;
    let skipped = 0;
    const errors: Array<{ appointmentId: string; error: string }> = [];

    for (const appointment of appointments) {
      try {
        const result = await sendAppointmentReminderSMS({
          appointmentId: appointment.appointmentId,
          shopId: appointment.shopId,
          customerId: appointment.customerId,
          customerName: appointment.customerName,
          customerPhone: appointment.customerPhone,
          startsAt: appointment.startsAt,
          bookingUrl: appointment.bookingUrl,
          shopName: appointment.shopName,
          shopTimezone: appointment.shopTimezone,
          reminderInterval: appointment.reminderInterval,
          isVirtual: appointment.isVirtual,
          meetLink: appointment.meetLink,
          serviceName: appointment.serviceName,
        });

        if (result === "sent") {
          sent += 1;
        } else {
          skipped += 1;
        }
      } catch (error) {
        errors.push({
          appointmentId: appointment.appointmentId,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return Response.json({
      total: appointments.length,
      sent,
      skipped,
      errors: errors.length,
      errorDetails: errors.slice(0, 10),
    });
  } finally {
    await db.execute(sql`select pg_advisory_unlock(${LOCK_ID})`);
  }
}

const route = defineCronRoute(run);
export const GET = route.GET;
export const POST = route.POST;
