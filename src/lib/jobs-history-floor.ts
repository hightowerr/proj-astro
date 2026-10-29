/**
 * History floor for backlog-sensitive background jobs (UC-2 BR-5, #128).
 *
 * `resolve-outcomes` and `expire-confirmations` select appointments with no lower bound.
 * Scheduling them unbounded would process the whole historical backlog on the first run —
 * retroactive no-show marks and retroactive refunds. The floor bounds both so they never act
 * on an appointment dated before the configured go-live cutoff.
 *
 * Fail-closed: a job that cannot read a valid floor must refuse to run. `getJobsHistoryFloor`
 * returns `null` when `JOBS_HISTORY_FLOOR` is unset or unparseable, and the caller returns 500
 * without touching any data.
 *
 * `JOBS_HISTORY_FLOOR` is an ISO date, for example `2026-10-20` or `2026-10-20T00:00:00Z`.
 */
export function getJobsHistoryFloor(): Date | null {
  const raw = process.env.JOBS_HISTORY_FLOOR?.trim();
  if (!raw) {
    return null;
  }

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

export const JOBS_HISTORY_FLOOR_ERROR = {
  error: "JOBS_HISTORY_FLOOR not configured",
} as const;
