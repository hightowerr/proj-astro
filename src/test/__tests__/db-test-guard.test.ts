import { afterEach, describe, expect, it, vi } from "vitest";
import { requirePostgresUrl } from "@/test/db-test-guard";

/**
 * The guard exists because the anchored suites were found running against the
 * production database on 2026-10-22: `.env.local` supplies the production
 * `POSTGRES_URL` for `next dev`, and vitest loads that file too. These tests pin
 * the two properties that keep it from happening again.
 */
describe("requirePostgresUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns TEST_POSTGRES_URL when it is set", () => {
    vi.stubEnv("TEST_POSTGRES_URL", "postgresql://u:p@test.example/db");

    expect(requirePostgresUrl("suite")).toBe("postgresql://u:p@test.example/db");
  });

  it("throws when TEST_POSTGRES_URL is absent, and never falls back to POSTGRES_URL", () => {
    vi.stubEnv("TEST_POSTGRES_URL", "");
    vi.stubEnv("POSTGRES_URL", "postgresql://u:p@production.example/db");

    expect(() => requirePostgresUrl("suite")).toThrow(/requires TEST_POSTGRES_URL/);
    // The production value must not leak into the message or the return value.
    expect(() => requirePostgresUrl("suite")).not.toThrow(/production\.example/);
  });

  it("rejects the placeholder connection string", () => {
    vi.stubEnv(
      "TEST_POSTGRES_URL",
      "postgresql://placeholder:placeholder@127.0.0.1:5432/placeholder"
    );

    expect(() => requirePostgresUrl("suite")).toThrow(/requires TEST_POSTGRES_URL/);
  });
});
