/**
 * Point every test at the dedicated test database, before any module loads.
 *
 * `src/lib/db.ts` builds its client from `POSTGRES_URL` at import time, and many
 * suites import it transitively (a job route pulls in `db` just by existing). So
 * redirecting has to happen before the first import, which is why this runs as a
 * vitest `setupFiles` entry rather than inside a test.
 *
 * Why a separate variable: `.env.local` holds the *production* `POSTGRES_URL` for
 * `next dev`, and vitest loads that file too. Before this guard, a DB-backed suite
 * silently read and wrote production (found 2026-10-22). Tests now require
 * `TEST_POSTGRES_URL` — see `docs/context/env-setup.md`.
 */
const testUrl = process.env.TEST_POSTGRES_URL?.trim();

if (testUrl) {
  process.env.POSTGRES_URL = testUrl;
}
