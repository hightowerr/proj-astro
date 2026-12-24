import { timingSafeEqual } from "node:crypto";
import { claimJobLease, freeJobLease } from "@/lib/job-lease";

export type CronHandler = (req: Request) => Promise<Response>;

const BEARER_PREFIX = "Bearer ";
const CRON_HEADER = "x-cron-secret";

const secretMatches = (provided: string, expected: string): boolean => {
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length) {
    return false;
  }
  return timingSafeEqual(providedBuffer, expectedBuffer);
};

/**
 * Authorizes a background job request. Returns the response to send, or null when the
 * caller holds the cron secret.
 *
 * Two transports carry the same authority (UC-2 BR-1):
 * - `Authorization: Bearer <CRON_SECRET>` — what Vercel Cron sends on its scheduled GET.
 * - `x-cron-secret: <CRON_SECRET>` — what an operator sends by hand, and what the
 *   Bruno collections and docs/MANUAL-TEST-SCRIPT.md already use.
 *
 * The error bodies match the ones each route used before this helper existed, so the
 * existing route tests and the manual runbook keep their expectations.
 */
export function authorizeCronRequest(req: Request): Response | null {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return Response.json(
      { error: "CRON_SECRET not configured" },
      { status: 500 }
    );
  }

  const authorization = req.headers.get("authorization");
  if (
    authorization?.startsWith(BEARER_PREFIX) &&
    secretMatches(authorization.slice(BEARER_PREFIX.length), cronSecret)
  ) {
    return null;
  }

  const provided = req.headers.get(CRON_HEADER);
  if (provided && secretMatches(provided, cronSecret)) {
    return null;
  }

  return Response.json({ error: "Unauthorized" }, { status: 401 });
}

export type CronRouteOptions = {
  /**
   * The job's lease name, its route name (decision D4). Every job runs only while it
   * holds this lease (UC-2 BR-7), so two runs of one job never work at the same time.
   */
  lease: string;
  /**
   * The answer when another run holds the lease (UC-2 flow 3a). Defaults to
   * `{ skipped: true, reason: "locked" }`; a route whose skipped answer carried more
   * fields before #236 passes its own, so the answer does not change (R5).
   */
  onSkipped?: (req: Request) => Response;
};

const skippedResponse = (): Response => Response.json({ skipped: true, reason: "locked" });

/**
 * Wraps a job body so that both the scheduler's GET and an operator's POST reach it
 * (UC-2 BR-2), and so that the body runs only under the job's lease (UC-2 BR-7 to
 * BR-10, #236). Vercel Cron requests a cron path with GET, so a route that exports POST
 * alone is never invoked and answers 405 (#118).
 *
 * A route built through this factory cannot expose one method without the other, and
 * cannot run without a lease: the lease is claimed here, after authorization and before
 * the body, and freed in `finally`, whether the body returns or throws.
 */
export function defineCronRoute(
  handler: CronHandler,
  options: CronRouteOptions
): {
  GET: CronHandler;
  POST: CronHandler;
} {
  const guarded: CronHandler = async (req) => {
    const refusal = authorizeCronRequest(req);
    if (refusal) {
      return refusal;
    }

    const holder = await claimJobLease(options.lease);
    if (!holder) {
      return options.onSkipped ? options.onSkipped(req) : skippedResponse();
    }

    try {
      return await handler(req);
    } finally {
      await freeJobLease(options.lease, holder);
    }
  };

  return { GET: guarded, POST: guarded };
}
