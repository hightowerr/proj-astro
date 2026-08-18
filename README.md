# ShowUp — Booking & Appointment Management System

"Stop losing money to no-shows." A B2B SaaS platform that protects service businesses from revenue loss caused by no-shows and late cancellations. Scores customers on reliability, enforces tier-based deposit policies, and automatically re-sells cancelled slots via SMS offers.

Built with Next.js 16, React 19, TypeScript, Drizzle ORM, PostgreSQL, Upstash Redis, Stripe, Twilio, Polar, and Resend.

## Features

- **Authentication** — Better Auth with Google OAuth
- **Stripe Connect** — Express accounts with destination charges, onboarding flow, payout visibility, dispute webhook handlers, and re-engagement emails
- **Payments & Refunds** — Stripe with idempotent refunds, policy-driven deposit retention, and platform minimum deposit floor (£1)
- **Subscriptions** — Polar-powered billing with 14-day free trial, webhook lifecycle, paywall gating, checkout interstitial, past-due banner, and 8-email onboarding drip
- **SMS & Email Notifications** — Twilio for SMS (confirmations, reminders, slot recovery); Resend for transactional emails
- **Policy Engine** — Versioned policy snapshots ensuring historical accuracy per appointment
- **Tier & Scoring** — Customer reliability scoring (0-100) with dynamic tiering (`top`, `neutral`, `risk`)
- **Slot Recovery** — Automated offer loop that fills cancelled slots, prioritizing high-tier customers. Sooner Alerts for top-tier priority rebooking
- **Virtual Services** — Google Meet integration for virtual appointments with automatic conference link generation, virtual-aware SMS/email templates, and join-call UI on the manage page
- **Calendar Integration** — Google Calendar conflict detection, event caching, and virtual meeting creation
- **No-Show Prediction** — Risk levels based on historical attendance patterns
- **Dispute Visibility** — Stripe dispute webhook handlers with merchant notification emails and payment card dispute indicators
- **Owner Dashboard** — Protected dashboard with appointment tables, summary cards, customer analytics, and tier distribution charts
- **AI Chat** — OpenRouter-powered assistant for shop owners
- **Self-Service** — Token-based manage booking page (no customer accounts required) with cancellation, refund status, and email preferences

## Prerequisites

- Node.js 20.x+
- pnpm
- PostgreSQL (local via Docker or hosted)
- Upstash Redis
- Stripe account (Connect + platform webhook)
- Polar account (subscription billing)

## Quick Setup

**1. Clone and install**

```bash
git clone <repository-url>
cd proj-astro
pnpm install
```

**2. Environment**

```bash
cp env.example .env
```

See [docs/context/env-setup.md](./docs/context/env-setup.md) for the full variable reference. Key ones:

| Variable | Purpose |
|---|---|
| `POSTGRES_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Session signing secret |
| `STRIPE_SECRET_KEY` | Stripe API secret |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | Connect webhook signing secret |
| `POLAR_ACCESS_TOKEN` | Polar API access token |
| `POLAR_WEBHOOK_SECRET` | Polar webhook signing secret |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | Twilio credentials |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Redis for locks and slot recovery |
| `CRON_SECRET` | Authenticates background jobs |
| `RESEND_API_KEY` | Email delivery |

**3. Database**

```bash
# Option A: Local PostgreSQL via Docker
sudo docker compose up -d

# Option B: Use a hosted Postgres URL in .env

# Then run migrations
pnpm db:migrate
```

**4. Start dev server**

```bash
pnpm dev
```

## Architecture

### Booking Lifecycle

1. **Book** — Customer selects a slot, deposit captured via Stripe Connect (destination charges), SMS confirmation sent, manage link generated. Virtual bookings auto-create a Google Meet link.
2. **Cancel** — Before cutoff: full refund (with reverse transfer). After cutoff: deposit retained per policy snapshot.
3. **Recover** — Cancelled paid slots trigger automated SMS offers to other customers in tier priority order (top → neutral → risk).
4. **Resolve** — The `resolve-outcomes` job auto-determines the final outcome (`settled`, `voided`, `refunded`).

### Key Abstractions

- **Policy Snapshots** — Every appointment captures the active `policyVersion` at booking time. Refund logic always uses the snapshot, never the current policy.
- **Stripe Connect** — Express accounts with destination charges. Application fee of 50p per booking (waived for deposits ≤ 50p). Separate Connect webhook for account and transfer events.
- **Slot Recovery** — Cancellations create a `slotOpening` that triggers an automated SMS offer loop, prioritizing `top` tier customers first.
- **Advisory Locks** — Background jobs use `pg_try_advisory_lock`; slot recovery uses Upstash Redis locks to prevent duplicate offers.
- **Subscription Gating** — Dashboard routes require active subscription via `requireShopAuth()`. Booking page shows "temporarily unavailable" when subscription is cancelled.

## Background Jobs

All jobs are API routes requiring the `x-cron-secret` header.

| Route | Purpose |
|---|---|
| `/api/jobs/resolve-outcomes` | Finalize financial outcomes after appointments end + trigger onboarding drip emails |
| `/api/jobs/offer-loop` | Process slot recovery offers |
| `/api/jobs/expire-offers` | Expire unclaimed slot offers |
| `/api/jobs/expire-pending-recoveries` | Clean up stale pending recoveries |
| `/api/jobs/expire-confirmations` | Expire unconfirmed bookings |
| `/api/jobs/recompute-scores` | Recalculate customer reliability scores |
| `/api/jobs/recompute-no-show-stats` | Update no-show prediction statistics |
| `/api/jobs/send-reminders` | Send SMS appointment reminders |
| `/api/jobs/send-email-reminders` | Send email appointment reminders |
| `/api/jobs/send-confirmations` | Send booking confirmation messages |
| `/api/jobs/scan-calendar-conflicts` | Sync Google Calendar and flag overlaps |
| `/api/jobs/connect-reengagement` | Re-engagement emails for incomplete Stripe Connect onboarding |

## Testing

```bash
pnpm test          # Unit tests (Vitest)
pnpm test:e2e      # E2E tests (Playwright)
```

Set `TWILIO_TEST_MODE=true` for E2E to use Twilio magic numbers and avoid real charges.

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Start dev server (Turbopack) |
| `pnpm build` | Build for production (runs migrations first) |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript check |
| `pnpm check` | Lint + typecheck |
| `pnpm format` | Prettier format |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply migrations |
| `pnpm db:studio` | Open Drizzle Studio GUI |
| `pnpm seed:payments` | Seed payment scenario test data (8 scenarios) |
| `pnpm seed:verify` | Seed verification data |
| `pnpm verify:sms` | Verify Twilio SMS configuration |

## Documentation

- [Project Overview](./docs/context/project-overview.md) — Product definition, goals, features, and scope
- [Architecture](./docs/context/architecture-context.md) — System structure, boundaries, storage model, and invariants
- [Product & Business Rules](./docs/context/product-rules.md) — Booking lifecycle, tiers, slot recovery, refund logic
- [Backend Architecture](./docs/context/backend-architecture.md) — Database conventions, cron jobs, identity, calendar
- [Environment Setup](./docs/context/env-setup.md) — All required and optional environment variables
- [Code Standards](./docs/context/code-standards.md) — Implementation rules and conventions
- [Design System](./docs/design-system/design-system.md) — UI component guidelines and Atelier Light tokens
- [Brand Guidelines](./docs/design-system/DESIGN.md) — Visual identity and design direction
- 
