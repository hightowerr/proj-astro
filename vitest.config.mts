import path from "path";
import { config as loadDotenv } from "dotenv";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  for (const envPath of [`.env.${mode}.local`, `.env.${mode}`, ".env.local", ".env"]) {
    loadDotenv({ path: envPath, quiet: true });
  }

  return {
    test: {
      // Redirects POSTGRES_URL to TEST_POSTGRES_URL before any module imports
      // src/lib/db.ts. See src/test/setup-db-env.ts.
      setupFiles: ["./src/test/setup-db-env.ts"],
      fileParallelism: false,
      globals: true,
      environment: "node",
      include: [
        "src/**/*.{test,spec}.{js,ts,tsx}",
        "tests/anchored/**/*.test.{ts,tsx}",
      ],
      exclude: [
        "node_modules/**",
        "dist/**",
        // Exclude Playwright specs and recorder folders, but not tests/anchored.
        "tests/#*/**",
        "tests/e2e/**",
        "tests/helpers/**",
        "tests/screens/**",
        "tests/*.spec.ts",
        "**/test-results/**",
        "drizzle/**",
      ],
      coverage: {
        provider: "v8",
        reporter: ["text", "json", "html"],
        exclude: [
          "node_modules/**",
          "dist/**",
          "**/*.config.*",
          "**/*.d.ts",
          "**/test-results/**",
          "drizzle/**",
          "tests/**",
        ],
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
