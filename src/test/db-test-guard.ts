const PLACEHOLDER_POSTGRES_URL =
  "postgresql://placeholder:placeholder@127.0.0.1:5432/placeholder";

const SETUP_HINT = [
  "Set TEST_POSTGRES_URL to a disposable database (a Neon branch works well) in",
  ".env.test.local, which vitest loads before .env.local. Do not reuse",
  "POSTGRES_URL: .env.local holds the production connection string for `next dev`,",
  "and a DB-backed suite pointed at it reads and writes production.",
  "See docs/context/env-setup.md.",
].join(" ");

/**
 * Assert that a dedicated test database is configured, and return its URL.
 *
 * This deliberately does NOT fall back to `POSTGRES_URL`. Falling back is how the
 * anchored suites came to run against production (found 2026-10-22): `.env.local`
 * supplies the production URL for `next dev`, and vitest loads that file too.
 * `src/test/setup-db-env.ts` copies `TEST_POSTGRES_URL` over `POSTGRES_URL` before
 * any import of `src/lib/db.ts`, so the client and this guard agree.
 */
export function requirePostgresUrl(suiteName: string): string {
  const testUrl = process.env.TEST_POSTGRES_URL?.trim();

  if (!testUrl || testUrl === PLACEHOLDER_POSTGRES_URL) {
    throw new Error(`${suiteName} requires TEST_POSTGRES_URL. ${SETUP_HINT}`);
  }

  return testUrl;
}
