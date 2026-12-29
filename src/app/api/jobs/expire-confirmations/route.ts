import {
  expirePendingConfirmation,
  findExpiredConfirmationAppointments,
} from "@/lib/confirmation";
import { defineCronRoute } from "@/lib/cron-route";
import {
  getJobsHistoryFloor,
  JOBS_HISTORY_FLOOR_ERROR,
} from "@/lib/jobs-history-floor";

export const runtime = "nodejs";

const BATCH_SIZE = 25;

async function run(_req: Request) {
  // History floor (UC-2 BR-5, #128): fail-closed before the lock, so an unbounded run that
  // cancels and refunds the whole historical backlog is impossible.
  const floor = getJobsHistoryFloor();
  if (!floor) {
    return Response.json(JOBS_HISTORY_FLOOR_ERROR, { status: 500 });
  }

  const appointments = await findExpiredConfirmationAppointments(
    BATCH_SIZE,
    floor
  );
  let cancelled = 0;
  let refunded = 0;
  let skipped = 0;
  const errors: Array<{ appointmentId: string; error: string }> = [];

  for (const appointment of appointments) {
    try {
      const result = await expirePendingConfirmation(appointment.appointmentId);

      if (!result.cancelled) {
        skipped += 1;
        continue;
      }

      cancelled += 1;
      if (result.refunded) {
        refunded += 1;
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
    cancelled,
    refunded,
    skipped,
    failed: errors.length,
    errorDetails: errors.slice(0, 10),
  });
}

const route = defineCronRoute(run, { lease: "expire-confirmations" });
export const GET = route.GET;
export const POST = route.POST;
