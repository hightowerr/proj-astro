import {
  findAppointmentsNeedingConfirmation,
  sendConfirmationRequest,
} from "@/lib/confirmation";
import { defineCronRoute } from "@/lib/cron-route";

export const runtime = "nodejs";

const BATCH_SIZE = 25;

async function run(_req: Request) {
  const appointments = await findAppointmentsNeedingConfirmation(BATCH_SIZE);
  let sent = 0;
  const errors: Array<{ appointmentId: string; error: string }> = [];

  for (const appointment of appointments) {
    try {
      await sendConfirmationRequest(appointment.appointmentId);
      sent += 1;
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
    failed: errors.length,
    errorDetails: errors.slice(0, 10),
  });
}

const route = defineCronRoute(run, { lease: "send-confirmations" });
export const GET = route.GET;
export const POST = route.POST;
