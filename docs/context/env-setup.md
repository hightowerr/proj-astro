# Environment Variables & Setup

Copy `env.example` to `.env` and populate the following values.

## Core Database & Auth
* `POSTGRES_URL`: PostgreSQL connection string (e.g., `postgresql://dev_user:dev_password@localhost:5432/postgres_dev`).
* `BETTER_AUTH_SECRET`: Secret for securing user sessions.
* `CRON_SECRET`: Authenticates automated background job requests. You generate this value yourself (Vercel does not create it) with `openssl rand -base64 32`, then store it as a Vercel environment variable. The running app and every caller must share the exact same value. When a `CRON_SECRET` variable exists, Vercel Cron automatically sends `Authorization: Bearer <CRON_SECRET>` on each scheduled GET; an operator sends the same value as an `x-cron-secret` header. To run jobs locally or against production, retrieve the value with `vercel env pull` rather than minting a new one. See `src/lib/cron-route.ts`.
* `NEXT_PUBLIC_APP_URL`: Public app URL for generating links and redirects.
* `JOBS_HISTORY_FLOOR`: ISO date (for example `2026-10-20`). The lower bound for the backlog-sensitive jobs `resolve-outcomes` and `expire-confirmations` — neither acts on an appointment dated before it. **Required in production before those jobs are scheduled**: each run fails closed with a 500 when it is unset (UC-4, #128). Set it to the scheduler's go-live date.

## Third-Party Integrations
* **Stripe:** * `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_WEBHOOK_SECRET`
  * **Platform per environment (UC-8, #151):** the keys must belong to the platform configured for **direct charges + Stripe-managed risk** (`controller.losses.payments: "stripe"`, `fees.payer: "account"`, full dashboard). The #151 platform is `acct_1Sy8cRBhS78eeISH` ("Astro", test mode). The local `.env` "Astro sandbox" is a **different** platform that still accepts the legacy `type: "express"` — do not treat a sandbox success as proof the configured platform works (`docs/signals/friction/local-stripe-key-is-a-different-platform.md`).
  * **Connect webhook event subscriptions (`/api/stripe/connect-webhook`):** subscribe the Connect endpoint, in both test and live mode, to `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`, `charge.refunded`, `account.updated`, `transfer.created`, `transfer.reversed`, `transfer.updated`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`. The first four are new at the cutover — a direct charge reports payment success here, not on `/api/stripe/webhook`. See `docs/shaping/connect-direct-charges/cutover-runbook.md`.
  * **Platform webhook event subscriptions (`/api/stripe/webhook`, UC-10, #167):** subscribe the platform endpoint, in both test and live mode, to `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`. Set `STRIPE_PRICE_ID_MONTHLY` (£49) and `STRIPE_PRICE_ID_ANNUAL` (£468), both tax-exclusive. Configure the Billing portal, Smart Retries (two weeks, then cancel) and receipts as the stripe-billing shape doc's Owner setup lists.
* **Twilio:** * `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
  * *Note:* Set `TWILIO_TEST_MODE=true` for E2E tests (uses magic numbers to avoid charges).
* **Resend (Email):** * `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`
* **Upstash Redis:** * `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`

## Rate limiting (public booking routes)

* **`RATE_LIMIT_MODE`** — `log` (default when unset) or `enforce`. In `log` the limiter records a would-block
  event and refuses nobody; in `enforce` it returns HTTP 429 to an over-cap caller. Ship a new deploy with it
  **unset**, watch the `[rate-limit] booking would-block` logs for a week, then set `enforce` and redeploy.
* The policy (per-IP and per-phone caps) lives in `RATE_LIMIT_POLICY` in `src/lib/rate-limit.ts`; it reuses
  the existing Upstash Redis credentials above. The limiter is fail-open, so a missing credential or a Redis
  outage allows bookings rather than blocking them (invariant 37).

## Error tracking (Sentry)

* **`NEXT_PUBLIC_SENTRY_DSN`** — the Sentry DSN. The client SDK reads it, and the server init reads
  `SENTRY_DSN ?? NEXT_PUBLIC_SENTRY_DSN`, so this one key wires both the server and client paths. Absence
  disables tracking and never breaks the boot (fail-open, invariant 38).
* **`SENTRY_DSN`** — optional server-only override; the server init prefers it over the public DSN.
* **`SENTRY_AUTH_TOKEN`** — optional; gates source-map upload in `withSentryConfig`. A build without it still
  succeeds.
* **`SENTRY_ORG`, `SENTRY_PROJECT`** — optional; spread into `withSentryConfig` only when set.
* All are optional: absence disables error tracking, never the boot. The Sentry Vercel Marketplace
  integration provisions these plus `SENTRY_PUBLIC_KEY`, `SENTRY_OTLP_TRACES_URL` and
  `SENTRY_VERCEL_LOG_DRAIN_URL` on Production, Preview and Development; those three are integration-managed.

## Optional Features
* **Storage:** `BLOB_READ_WRITE_TOKEN` (Falls back to local storage if unset).
* **Google Calendar:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `CALENDAR_ENCRYPTION_KEY`.

## Test database (required for DB-backed tests)

* `MANAGE_TOKEN_SECRET`: HMAC key behind every customer manage link (#164). Minimum 32 characters.
  Generate with `openssl rand -hex 32`.

  Required on real production, which `checkEnv` enforces through `isProductionRuntime()`. Vercel Preview
  boots without it and falls back to `BETTER_AUTH_SECRET`. Set it on Preview anyway while Preview shares a
  database with production: a link derived under a different key overwrites a real booking's stored hash,
  and the link already in that customer's inbox stops working.

  **Rotation invalidates every delivered manage link.** Each booking heals on its next message, because
  `ensureManageToken` upserts. Reminders send before the appointment, so most links repair in time. A
  booking with no further message keeps a dead link until it ends.

* `TEST_POSTGRES_URL`: connection string for a **disposable** database. DB-backed suites require it and **never** fall back to `POSTGRES_URL`.

**Why it is separate.** `.env.local` holds a real `POSTGRES_URL` so `next dev` works — today the `astro` project's `dev` branch (`ep-little-dream`); production is the `main` branch (`ep-jolly-sun`), and `test` (`ep-winter-bonus`) serves both the test suites and staging (#239). It once held production, and vitest loads `.env.local` too. Until 2026-10-22 the test guard read `POSTGRES_URL`, so every DB-backed suite silently read and wrote **production** — including suites that run the real `resolve-outcomes` job and insert `messageDedup` rows. `src/test/db-test-guard.ts` now demands `TEST_POSTGRES_URL`, and `src/test/setup-db-env.ts` copies it over `POSTGRES_URL` before any module imports `src/lib/db.ts`.

### Set it up with a Neon branch

1. Neon Console → your project → **Branches** → **Create branch**. Name it `test`, parent = production, current point in time. Leave any expiry or auto-delete option **off**: this branch is long-lived and `.env.test.local` points at it.
2. Copy the branch connection string. Use the **plain connection string**, not the `psql` snippet — the `psql '…'` form breaks `postgres()` with `TypeError: Invalid URL`.
3. Use the **direct** endpoint, not the pooled one. Remove `-pooler` from the host. This was required while jobs used session advisory locks, which transaction pooling breaks. Since #236 jobs use a `job_leases` row and the lease criteria pass on both hosts (#236 VERIFY adversarial check 1), so the direct host is a default, not a requirement.
4. Write it to `.env.test.local`, which vitest loads before `.env.local`:

```bash
printf 'TEST_POSTGRES_URL=%s\n' 'postgresql://...' > .env.test.local
```

5. Verify: `pnpm test:anchored` passes, and the host differs from production.

### Keeping the branch usable

A long-lived branch drifts from production's schema. After adding a Drizzle migration, run it against the branch:

```bash
POSTGRES_URL="$(grep ^TEST_POSTGRES_URL= .env.test.local | cut -d= -f2-)" pnpm db:migrate
```

Alternatively use Neon's **Reset from parent** to re-snapshot production, which also clears accumulated test rows. A branch starts as a copy of production data, so treat its contents as real customer data.

## Boot validation

`src/instrumentation.ts` calls `checkEnv()` (`src/lib/env.ts`) once per server start on the Node runtime. A missing hard-required key throws before any request is served, so a misconfigured Vercel environment fails the deploy with the variable name in the function log (`An error occurred while loading instrumentation hook: RESEND_API_KEY is required`) instead of surfacing as a 500 on the first request that needs the key (#97, #109). Optional keys log `[env]`-prefixed warnings in every `NODE_ENV` except `test`.

Hard-required at boot: `POSTGRES_URL`, `BETTER_AUTH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` (unless `TWILIO_TEST_MODE=true`), `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`; plus `STRIPE_CONNECT_WEBHOOK_SECRET` when `NODE_ENV=production`, and `STRIPE_PRICE_ID_MONTHLY` and `STRIPE_PRICE_ID_ANNUAL` when `isProductionRuntime()` (real production only; Preview warns) — which includes Vercel **Preview** deploys, since `next build`/`next start` set `NODE_ENV=production` there too. Add any new hard-required key to `checkEnv()` or the deploy will not catch its absence.

Boot also **fails in production** when `STRIPE_MOCKED`, `PLAYWRIGHT` or `TWILIO_TEST_MODE` is `true` — those flags disable real payments or SMS (JSM audit B3). "Production" here means `isProductionRuntime()`: `VERCEL_ENV === "production"`, falling back to `NODE_ENV` off Vercel. Vercel **Preview/staging is not production** by this test, which is why it can keep `TWILIO_TEST_MODE=true`. A local `next start` has no `VERCEL_ENV`, so it counts as production — run local production-mode smoke tests with `TWILIO_TEST_MODE= pnpm start` if your `.env` sets it.
