import { z } from "zod";

/**
 * Server-side environment variables schema.
 * These variables are only available on the server.
 */
const serverEnvSchema = z.object({
  // Database
  POSTGRES_URL: z.string().url("Invalid database URL"),
  // Optional guard: set on the Preview and Development scopes to the production
  // Neon endpoint id. `checkEnv` then refuses to boot a non-production runtime
  // whose POSTGRES_URL points at it, so a `vercel deploy` that lands in the
  // env-wide Preview scope cannot read or write live data (R9). Unset = no guard.
  PRODUCTION_DB_HOST: z.string().optional(),

  // Authentication
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),

  // OAuth
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().url().optional(),
  CALENDAR_ENCRYPTION_KEY: z.string().optional(),

  // Storage
  BLOB_READ_WRITE_TOKEN: z.string().optional(),

  // Stripe
  STRIPE_SECRET_KEY: z.string().min(1, "STRIPE_SECRET_KEY is required"),
  STRIPE_WEBHOOK_SECRET: z.string().min(1, "STRIPE_WEBHOOK_SECRET is required"),
  STRIPE_CONNECT_WEBHOOK_SECRET: z.string().min(1).optional(),
  // Stripe Billing: the two ShowUp Pro Prices (UC-10). Required in production by checkEnv.
  STRIPE_PRICE_ID_MONTHLY: z.string().min(1).optional(),
  STRIPE_PRICE_ID_ANNUAL: z.string().min(1).optional(),

  // Twilio
  TWILIO_ACCOUNT_SID: z.string().min(1).optional(),
  TWILIO_AUTH_TOKEN: z.string().min(1).optional(),
  TWILIO_PHONE_NUMBER: z.string().min(1).optional(),
  TWILIO_TEST_MODE: z.enum(["true", "false"]).optional(),
  TWILIO_TEST_FROM_NUMBER: z.string().min(1).optional(),
  TWILIO_TEST_TO_NUMBER_OVERRIDE: z.string().min(1).optional(),

  // Email
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required"),
  EMAIL_FROM_ADDRESS: z
    .string()
    .trim()
    .email("EMAIL_FROM_ADDRESS must be a valid email"),
  // Display name shown in inboxes: `ShowUp <noreply@showup.dev>`. Kept apart
  // from the address because the address is validated as a bare email.
  EMAIL_FROM_NAME: z.string().trim().min(1).default("ShowUp"),

  // Manage links
  // HMAC key behind every customer manage link. A token derives from the
  // appointment id, so any sender reproduces the link and nothing raw is
  // stored (invariant 40). Rotating the key invalidates links already
  // delivered, until each booking's next message reissues one.
  MANAGE_TOKEN_SECRET: z
    .string()
    .min(32, "MANAGE_TOKEN_SECRET must be at least 32 characters")
    .optional(),

  // App
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

/**
 * Client-side environment variables schema.
 * These variables are exposed to the browser via NEXT_PUBLIC_ prefix.
 */
const clientEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is required"),
});

/**
 * Per-feature slices of the server schema. Hot paths validate only the keys
 * they read, so a missing key degrades that one feature instead of every
 * caller of the shared validator (#99, #97).
 */
const emailEnvSchema = serverEnvSchema.pick({
  RESEND_API_KEY: true,
  EMAIL_FROM_ADDRESS: true,
  EMAIL_FROM_NAME: true,
});

const twilioEnvSchema = serverEnvSchema.pick({
  TWILIO_ACCOUNT_SID: true,
  TWILIO_AUTH_TOKEN: true,
  TWILIO_PHONE_NUMBER: true,
  TWILIO_TEST_MODE: true,
  TWILIO_TEST_FROM_NUMBER: true,
  TWILIO_TEST_TO_NUMBER_OVERRIDE: true,
});

const stripeConnectEnvSchema = serverEnvSchema.pick({
  STRIPE_CONNECT_WEBHOOK_SECRET: true,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;
export type ClientEnv = z.infer<typeof clientEnvSchema>;
export type EmailEnv = z.infer<typeof emailEnvSchema>;
export type TwilioEnv = z.infer<typeof twilioEnvSchema>;
export type StripeConnectEnv = z.infer<typeof stripeConnectEnvSchema>;
export type GoogleCalendarOAuthEnv = {
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_REDIRECT_URI: string;
};

/**
 * Validates and returns server-side environment variables.
 * Throws an error if validation fails.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error(
      "Invalid server environment variables:",
      parsed.error.flatten().fieldErrors
    );
    throw new Error("Invalid server environment variables");
  }

  return parsed.data;
}

function parseEnvSlice<T extends z.ZodTypeAny>(feature: string, schema: T): z.infer<T> {
  const parsed = schema.safeParse(process.env);

  if (!parsed.success) {
    console.error(
      `[${feature}] Invalid environment variables:`,
      parsed.error.flatten().fieldErrors
    );
    throw new Error(`[${feature}] Invalid environment variables`);
  }

  return parsed.data;
}

/** Resend keys only. Used by `sendEmail`. */
export function getEmailEnv(): EmailEnv {
  return parseEnvSlice("email", emailEnvSchema);
}

/** Twilio keys only. Used by `sendTwilioSms` and the inbound SMS webhook. */
export function getTwilioEnv(): TwilioEnv {
  return parseEnvSlice("twilio", twilioEnvSchema);
}

/** Stripe Connect webhook secret only. Used by the Connect webhook route. */
export function getStripeConnectEnv(): StripeConnectEnv {
  return parseEnvSlice("stripe-connect", stripeConnectEnvSchema);
}

/**
 * Validates and returns client-side environment variables.
 * Throws an error if validation fails.
 */
export function getClientEnv(): ClientEnv {
  const parsed = clientEnvSchema.safeParse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  });

  if (!parsed.success) {
    console.error(
      "Invalid client environment variables:",
      parsed.error.flatten().fieldErrors
    );
    throw new Error("Invalid client environment variables");
  }

  return parsed.data;
}

/**
 * Returns Google Calendar OAuth configuration when the feature is configured.
 */
export function getGoogleCalendarOAuthEnv(): GoogleCalendarOAuthEnv {
  const schema = z.object({
    GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),
    GOOGLE_CLIENT_SECRET: z.string().min(1, "GOOGLE_CLIENT_SECRET is required"),
    GOOGLE_REDIRECT_URI: z.string().url("GOOGLE_REDIRECT_URI must be a valid URL"),
  });

  const parsed = schema.safeParse({
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI,
  });

  if (!parsed.success) {
    throw new Error("Google Calendar OAuth is not configured");
  }

  return parsed.data;
}

export function getCalendarEncryptionKey(): string {
  const parsed = z
    .object({
      CALENDAR_ENCRYPTION_KEY: z
        .string()
        .min(1, "CALENDAR_ENCRYPTION_KEY is required"),
    })
    .safeParse({
      CALENDAR_ENCRYPTION_KEY: process.env.CALENDAR_ENCRYPTION_KEY,
    });

  if (!parsed.success) {
    throw new Error("Calendar encryption key is not configured");
  }

  return parsed.data.CALENDAR_ENCRYPTION_KEY;
}

/**
 * True on the real deployed production environment.
 *
 * `NODE_ENV` alone is not enough: Vercel Preview deploys also run with
 * `NODE_ENV=production` (they are `next build` + `next start`), and staging
 * legitimately sets `TWILIO_TEST_MODE`. `VERCEL_ENV` distinguishes
 * production from preview; off Vercel it is absent and `NODE_ENV` decides.
 */
export function isProductionRuntime(): boolean {
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === "production";
  return process.env.NODE_ENV === "production";
}

/**
 * Checks if required environment variables are set.
 * Logs warnings for missing optional variables.
 */
export function checkEnv(): void {
  const warnings: string[] = [];
  const twilioTestMode = process.env.TWILIO_TEST_MODE === "true";

  // Check required variables
  if (!process.env.POSTGRES_URL) {
    throw new Error("POSTGRES_URL is required");
  }

  if (!process.env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is required");
  }

  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is required");
  }

  if (!process.env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("STRIPE_WEBHOOK_SECRET is required");
  }

  if (!process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY) {
    throw new Error("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is required");
  }

  if (!process.env.TWILIO_ACCOUNT_SID) {
    throw new Error("TWILIO_ACCOUNT_SID is required");
  }

  if (!process.env.TWILIO_AUTH_TOKEN) {
    throw new Error("TWILIO_AUTH_TOKEN is required");
  }

  if (!twilioTestMode && !process.env.TWILIO_PHONE_NUMBER) {
    throw new Error("TWILIO_PHONE_NUMBER is required");
  }

  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is required");
  }

  if (!process.env.EMAIL_FROM_ADDRESS) {
    throw new Error("EMAIL_FROM_ADDRESS is required");
  }

  // Check optional variables and warn
  if (
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET ||
    !process.env.GOOGLE_REDIRECT_URI
  ) {
    warnings.push("Google OAuth is not fully configured. Social login/calendar OAuth will be disabled.");
  }

  if (!process.env.CALENDAR_ENCRYPTION_KEY) {
    warnings.push("CALENDAR_ENCRYPTION_KEY is not set. Google Calendar token storage will be disabled.");
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    warnings.push("BLOB_READ_WRITE_TOKEN is not set. Using local storage for file uploads.");
  }

  if (!process.env.STRIPE_CONNECT_WEBHOOK_SECRET) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("STRIPE_CONNECT_WEBHOOK_SECRET is required in production");
    }
    warnings.push("STRIPE_CONNECT_WEBHOOK_SECRET is not set. Stripe Connect webhook events will not be verified.");
  }

  // Mock/test switches must never be active in production: one mis-set Vercel
  // variable would silently mock every deposit or SMS while bookings proceed
  // (JSM audit B3). Preview/staging is not production — see isProductionRuntime.
  if (isProductionRuntime()) {
    for (const flag of ["STRIPE_MOCKED", "PLAYWRIGHT", "TWILIO_TEST_MODE"] as const) {
      if (process.env[flag] === "true") {
        throw new Error(`${flag} must not be set in production (it disables real payments or SMS)`);
      }
    }
  }

  // A non-production deployment must never connect to the production database.
  // CLI `vercel deploy` (branch="") resolves to the env-wide Preview scope,
  // whose POSTGRES_URL is production, so a preview/dev build could read and
  // write live customer data (R9, live-readiness A3). Set PRODUCTION_DB_HOST on
  // the Preview and Development scopes to the production Neon endpoint id; this
  // fails the cold start when POSTGRES_URL points at it. Placed after the
  // mock-switch guards so it cannot mask them. Safe-by-default: no hint, no guard.
  const prodDbHost = process.env.PRODUCTION_DB_HOST?.trim();
  if (
    prodDbHost &&
    !isProductionRuntime() &&
    process.env.POSTGRES_URL?.includes(prodDbHost)
  ) {
    throw new Error(
      `POSTGRES_URL points at the production database ("${prodDbHost}") from a ` +
        `non-production runtime (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}). ` +
        `Refusing to boot so a preview or dev deploy cannot touch live data. ` +
        `Deploy via the staging branch (branch-scoped env) or scope a test ` +
        `database to this environment.`
    );
  }

  // The HMAC key behind every manage link. Placed after the mock-switch guards
  // so it cannot mask them: a throw here would stop `checkEnv` before it ever
  // reached them (#164 VERIFY F5). `isProductionRuntime` decides, because
  // Vercel Preview also runs with NODE_ENV=production and keys its own data.
  if (!process.env.MANAGE_TOKEN_SECRET) {
    if (isProductionRuntime()) {
      throw new Error("MANAGE_TOKEN_SECRET is required in production");
    }
    warnings.push(
      "MANAGE_TOKEN_SECRET is not set. Manage links fall back to BETTER_AUTH_SECRET outside production."
    );
  }

  // UC-10: Checkout and every displayed price read these two Stripe Prices.
  // After the mock-switch guards, so a missing Price cannot mask them (#164 F5).
  for (const key of ["STRIPE_PRICE_ID_MONTHLY", "STRIPE_PRICE_ID_ANNUAL"] as const) {
    if (!process.env[key]) {
      if (isProductionRuntime()) {
        throw new Error(`${key} is required in production`);
      }
      warnings.push(`${key} is not set. ShowUp Pro checkout and prices will be unavailable.`);
    }
  }

  // Log warnings everywhere except tests, so "[env]" lines are grep-able
  // in Vercel function logs as well as the local terminal (#109).
  if (process.env.NODE_ENV !== "test" && warnings.length > 0) {
    console.warn("[env] ⚠️  Environment warnings:");
    warnings.forEach((w) => console.warn(`[env]    - ${w}`));
  }
}
