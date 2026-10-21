# Environment Variables & Setup

Copy `env.example` to `.env` and populate the following values.

## Core Database & Auth
* `POSTGRES_URL`: PostgreSQL connection string (e.g., `postgresql://dev_user:dev_password@localhost:5432/postgres_dev`).
* `BETTER_AUTH_SECRET`: Secret for securing user sessions.
* `CRON_SECRET`: Authenticates automated background job requests. You generate this value yourself (Vercel does not create it) with `openssl rand -base64 32`, then store it as a Vercel environment variable. The running app and every caller must share the exact same value. When a `CRON_SECRET` variable exists, Vercel Cron automatically sends `Authorization: Bearer <CRON_SECRET>` on each scheduled GET; an operator sends the same value as an `x-cron-secret` header. To run jobs locally or against production, retrieve the value with `vercel env pull` rather than minting a new one. See `src/lib/cron-route.ts`.
* `NEXT_PUBLIC_APP_URL`: Public app URL for generating links and redirects.
* `JOBS_HISTORY_FLOOR`: ISO date (for example `2026-10-20`). The lower bound for the backlog-sensitive jobs `resolve-outcomes` and `expire-confirmations` — neither acts on an appointment dated before it. **Required in production before those jobs are scheduled**: each run fails closed with a 500 when it is unset (UC-4, #128). Set it to the scheduler's go-live date.

## Third-Party Integrations
* **Stripe:** * `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`
* **Twilio:** * `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
  * *Note:* Set `TWILIO_TEST_MODE=true` for E2E tests (uses magic numbers to avoid charges).
* **Resend (Email):** * `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`
* **Upstash Redis:** * `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

## Optional Features
* **Storage:** `BLOB_READ_WRITE_TOKEN` (Falls back to local storage if unset).
* **Google Calendar:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `CALENDAR_ENCRYPTION_KEY`.

## Boot validation

`src/instrumentation.ts` calls `checkEnv()` (`src/lib/env.ts`) once per server start on the Node runtime. A missing hard-required key throws before any request is served, so a misconfigured Vercel environment fails the deploy with the variable name in the function log (`An error occurred while loading instrumentation hook: RESEND_API_KEY is required`) instead of surfacing as a 500 on the first request that needs the key (#97, #109). Optional keys log `[env]`-prefixed warnings in every `NODE_ENV` except `test`.

Hard-required at boot: `POSTGRES_URL`, `BETTER_AUTH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` (unless `TWILIO_TEST_MODE=true`), `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `POLAR_ACCESS_TOKEN`; plus `STRIPE_CONNECT_WEBHOOK_SECRET` and `POLAR_WEBHOOK_SECRET` when `NODE_ENV=production` — which includes Vercel **Preview** deploys, since `next build`/`next start` set `NODE_ENV=production` there too. Add any new hard-required key to `checkEnv()` or the deploy will not catch its absence.

Boot also **fails in production** when `STRIPE_MOCKED`, `PLAYWRIGHT` or `TWILIO_TEST_MODE` is `true` — those flags disable real payments or SMS (JSM audit B3). "Production" here means `isProductionRuntime()`: `VERCEL_ENV === "production"`, falling back to `NODE_ENV` off Vercel. Vercel **Preview/staging is not production** by this test, which is why it can keep `TWILIO_TEST_MODE=true`. A local `next start` has no `VERCEL_ENV`, so it counts as production — run local production-mode smoke tests with `TWILIO_TEST_MODE= pnpm start` if your `.env` sets it.
