import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobLeases } from "@/lib/schema";

/**
 * A background job's lease (UC-2 BR-7 to BR-10, #236).
 *
 * Replaces `pg_try_advisory_lock` / `pg_advisory_unlock`. Those are session-scoped, and
 * each `db.execute` may run on a different pooled connection, or behind PgBouncer on a
 * different server connection. The unlock then reached a connection that held nothing,
 * and the lock stuck on an idle one, so every later run skipped as "locked".
 *
 * A lease is a row. Claiming it is one statement, so it is atomic on any connection.
 * Freeing it is one statement too, and it matches the holder, so a run never frees a
 * lease another run holds. A run that crashes leaves its row; the row expires, and the
 * next claim takes it over.
 */

/**
 * 15 minutes (decision D2). No job route sets `maxDuration`, so every run is bounded by
 * the platform's default function limit, which is shorter. A live run never outlives
 * its lease.
 */
export const JOB_LEASE_TTL_MS = 15 * 60_000;

/** Claims the job's lease. Returns the holder id when claimed, or null when another run holds it. */
export async function claimJobLease(
  job: string,
  ttlMs: number = JOB_LEASE_TTL_MS
): Promise<string | null> {
  const holder = randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  const rows = await db
    .insert(jobLeases)
    .values({ job, holder, acquiredAt: now, expiresAt })
    .onConflictDoUpdate({
      target: jobLeases.job,
      set: { holder, acquiredAt: now, expiresAt },
      // Take the row over only when its lease has expired (UC-2 flow 3b).
      setWhere: sql`${jobLeases.expiresAt} < now()`,
    })
    .returning({ holder: jobLeases.holder });

  return rows[0]?.holder === holder ? holder : null;
}

/** Frees the job's lease, but only if this holder still holds it (UC-2 BR-10). */
export async function freeJobLease(job: string, holder: string): Promise<void> {
  await db
    .delete(jobLeases)
    .where(and(eq(jobLeases.job, job), eq(jobLeases.holder, holder)));
}
