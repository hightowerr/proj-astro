import { defineCronRoute } from "@/lib/cron-route";
import { sendAppointmentReminderEmail } from "@/lib/messages";
import { findAppointmentsForEmailReminder } from "@/lib/queries/appointments";

export const runtime = "nodejs";


async function run(_req: Request) {
  const startTime = Date.now();

  const appointments = await findAppointmentsForEmailReminder();
  let sent = 0;
  let skipped = 0;
  const errors: Array<{ appointmentId: string; error: string }> = [];

  for (const appointment of appointments) {
    try {
      const result = await sendAppointmentReminderEmail({
        appointmentId: appointment.appointmentId,
        shopId: appointment.shopId,
        customerId: appointment.customerId,
        customerName: appointment.customerName,
        customerEmail: appointment.customerEmail,
        startsAt: appointment.startsAt,
        endsAt: appointment.endsAt,
        bookingUrl: appointment.bookingUrl,
        shopName: appointment.shopName,
        shopTimezone: appointment.shopTimezone,
        reminderInterval: appointment.reminderInterval,
        isVirtual: appointment.isVirtual,
        meetLink: appointment.meetLink,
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
    durationMs: Date.now() - startTime,
  });
}

const route = defineCronRoute(run, { lease: "send-email-reminders" });
export const GET = route.GET;
export const POST = route.POST;
