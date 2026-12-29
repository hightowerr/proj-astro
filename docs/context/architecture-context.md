# Architecture Context

## 1. One-Line Summary

A multi-tenant appointment booking and no-show risk management system for service businesses, built on Next.js 16 with PostgreSQL, Stripe payments, Twilio SMS, and automated slot recovery via cron jobs.

## 2. Stack

| Layer | Technology | Role |
|-------|-----------|------|
| Framework | Next.js 16.1.6 (App Router, Turbopack) | Server/client rendering, API routes, cron endpoints |
| Runtime | React 19.2.4 | UI with Server Components by default |
| Language | TypeScript 5.9.3 (strict mode) | All source code |
| ORM | Drizzle 0.44.7 + postgres.js 3.4.8 | Schema, queries, migrations |
| Database | PostgreSQL 18 (pgvector image) | Primary data store; `job_leases` rows for job concurrency (#236) |
| Auth | Better Auth 1.4.18 | Email/password, session management, rate limiting |
| Payments | Stripe 16.12.0 (API v2024-06-20) | Payment intents, refunds, webhook processing, Connect **direct charges** with Stripe-managed risk and a full dashboard (UC-8, #151) |
| Billing | Stripe Billing on the platform account (Stripe 16.12.0) | ShowUp Pro subscription: hosted Checkout, Billing portal, `customer.subscription.*` on the platform webhook (UC-10, #167; Polar removed, ADR-0003) |
| SMS | Twilio (REST API, no SDK) | Reminders, confirmations, slot recovery offers, inbound handling |
| Email | Resend 6.4.1 | Transactional email delivery |
| Cache/Locks | Upstash Redis 1.36.1 | Session caching, distributed locks, offer cooldowns |
| Calendar | Google Calendar API | OAuth sync, conflict detection, event caching |
| Storage | Vercel Blob 2.0.1 | File uploads (optional) |
| AI | OpenRouter via Vercel AI SDK 5.x | Chat assistant (optional) |
| Styling | Tailwind CSS 4.1.18 + CSS custom properties | Atelier Light design system tokens |
| Components | shadcn/ui (New York style) + Radix primitives | UI component library |
| Testing | Vitest 4.0.18 + Playwright 1.58.2 | Unit + E2E |
| No CMS | — | Content is developer-managed in code |

## 3. System Boundary

```
┌─────────────────────────────────────────────────────────────────────┐
│                         VERCEL (Production)                        │
│                                                                     │
│  ┌──────────────┐   ┌──────────────────┐   ┌────────────────────┐  │
│  │  Public Pages │   │  Dashboard (Auth) │   │  Cron Jobs (/jobs) │  │
│  │  /book/[slug] │   │  /app/*           │   │  x-cron-secret     │  │
│  │  /manage/[tk] │   │  requireShopAuth()│   │  job leases        │  │
│  └──────┬───────┘   └────────┬──────────┘   └─────────┬──────────┘  │
│         │                    │                         │             │
│         └────────────┬───────┴─────────────────────────┘             │
│                      ▼                                               │
│            ┌──────────────────┐                                      │
│            │  API Routes      │                                      │
│            │  /api/*          │                                      │
│            └────────┬─────────┘                                      │
│                     │                                                │
└─────────────────────┼────────────────────────────────────────────────┘
                      │
        ┌─────────────┼──────────────┬──────────────┬──────────────┐
        ▼             ▼              ▼              ▼              ▼
  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
  │PostgreSQL│  │  Stripe   │  │  Twilio   │  │  Resend   │  │  Redis   │
  │ (Drizzle)│  │ Payments  │  │   SMS     │  │  Email    │  │ Upstash  │
  └──────────┘  │ Webhooks  │  │ Inbound   │  └──────────┘  │ Locks    │
                └──────────┘  └──────────┘                  └──────────┘
                                        ┌──────────┐  ┌──────────┐
                                        │  Stripe   │  │  Google   │
                                        │ Billing   │  │ Calendar  │
                                        │ (platform)│
                                                      └──────────┘
```

**Static/cached:** Landing page (`/`), public booking pages.
**Dynamic/server-side:** All `/api/*` routes, dashboard, manage links, cron jobs.
**Webhooks (inbound):** Stripe platform (`/api/stripe/webhook`: subscription events since #167), Stripe Connect (`/api/stripe/connect-webhook`: deposits), Twilio (`/api/twilio/inbound`).
**Billing pages:** `/app/billing/subscribe` (paywall), `/app/billing/processing` (checkout interstitial).

## 4. Non-Obvious Routes

| Route | Behavior | Why it's non-obvious | Source |
|-------|----------|---------------------|--------|
| `src/proxy.ts` | Redirects to `/login` if no session cookie | Not `middleware.ts` — uses custom proxy pattern per CLAUDE.md | `src/proxy.ts` |
| `/api/auth/sign-out-orphan` | Clears session when user row deleted from DB | Handles stale sessions where DB user is gone | `src/app/api/auth/sign-out-orphan/route.ts` |
| `/api/jobs/offer-loop` | Uses `x-internal-secret` (not `x-cron-secret`) | Called internally by other jobs, not by Vercel Cron | `src/app/api/jobs/offer-loop/route.ts` |
| `/manage/[token]/*` | Token-based auth, no session required | Customer self-service via hashed manage token | `src/app/api/manage/[token]/cancel/route.ts` |
| `/api/stripe/webhook` | Stripe signature validation, dedup via `processedStripeEvents` | **Platform account only — payments taken before the #151 cutover.** `payment_intent.*` handling moved to the shared `payment-intent-events.ts` module (UC-8). Idempotent; triggers calendar sync + SMS + offer loop on payment success | `src/app/api/stripe/webhook/route.ts` |
| `/api/stripe/connect-webhook` | Connect-specific webhook, separate signing secret (`STRIPE_CONNECT_WEBHOOK_SECRET`) | **Direct-charge payment events now arrive here.** Handles `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled` (via the shared `payment-intent-events.ts` module), `charge.refunded` (external refund, UC-8 BR-8), `account.updated`, `transfer.created`, `transfer.reversed`, `transfer.updated`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed` | `src/app/api/stripe/connect-webhook/route.ts` |
| `/api/settings/stripe-connect/*` | Connect account lifecycle (create, status, dashboard, refresh) | Direct-charge account creation under a managed-risk `controller` (no legacy `type`), `account_onboarding` link generation, status polling. `dashboard` returns `STRIPE_DASHBOARD_URL` — `createLoginLink` fails on a full dashboard (UC-8 A1, A2) | `src/app/api/settings/stripe-connect/*/route.ts` |
| `/api/twilio/inbound` | HMAC-SHA1 signature validation, returns TwiML XML | "YES" accepts slot offer; "STOP" opts out of SMS | `src/app/api/twilio/inbound/route.ts` |
| `/api/connect-prompt-event` | Logs `shown`/`clicked` events for deferred Connect card. Dedup: only one `shown` per shop. | Fire-and-forget from client components — logging failure must not block page render | `src/app/api/connect-prompt-event/route.ts` |
| `/app/app/page.tsx` | Shows `OnboardingFlow` if shop is null, else `AtelierDashboard` | Conditional rendering based on shop existence | `src/app/app/page.tsx` |
| All `/api/jobs/*` | A `job_leases` row per job prevents concurrent execution | Lease name = route name; overlap = skip; a crashed run's lease expires after 15 min | `src/lib/cron-route.ts`, `src/lib/job-lease.ts` |
| `/terms`, `/privacy` | Render `src/content/legal/{terms,privacy}.md` at **build** (`export const dynamic = "force-static"`) via `loadLegalDocument`. A file starting `status: draft` returns `notFound()` (404); a `status: published` file must pass `assertPublishable` (no `[...]` placeholder that isn't a Markdown link, no `REVIEW`/`DRAFT`, no unreplaced `{{token}}`) or the **build fails**. `{{support_email}}`/`{{support_reply_time}}` are filled from `src/lib/support.ts`. Both files ship `status: draft` until the owner's review (#175 D1, I3→#174) | `src/lib/legal-documents.ts`, `src/app/{terms,privacy}/page.tsx`, `src/content/legal/` |
| `/sitemap.xml` | Lists `/contact` always, but `/terms` and `/privacy` **only when their file is published** (`isLegalPublished`), so search engines never index a 404 | `src/app/sitemap.ts` |

### Cron Schedule

**Transport.** Vercel Cron requests a job path with `GET` and presents `CRON_SECRET` as
`Authorization: Bearer <secret>`. An operator runs the same job with `POST` and `x-cron-secret`. Both
transports carry equal authority through `defineCronRoute` in `src/lib/cron-route.ts` (UC-2, #118).

**Scheduled (12).** Each reaches no row older than its configured bound, and runs only under its `job_leases` row (invariant 44); the lease name is the job name. Vercel **Hobby** allows each cron at most once a day.

| Job | Schedule | Lease | Purpose |
|-----|----------|-------|---------|
| `sync-stale-payments` | Daily 01:30 UTC | `sync-stale-payments` | Check payments pending > 10 min with Stripe and apply them through `syncPaymentIntent` (#241, invariant 45); logs a warning when it repairs any, which means the webhook did not deliver them |
| `recompute-scores` | Daily 02:00 UTC | `recompute-scores` | Recalculate customer tier scores |
| `recompute-no-show-stats` | Daily 02:00 UTC | `recompute-no-show-stats` | Update no-show frequency stats |
| `send-email-reminders` | Daily 02:00 UTC | `send-email-reminders` | Send email reminders via Resend |
| `send-reminders` | Daily 03:00 UTC | `send-reminders` | Send SMS reminders for high-risk appointments |
| `send-confirmations` | Daily 03:05 UTC | `send-confirmations` | Send confirmation request SMS/email |
| `scan-calendar-conflicts` | Daily 04:00 UTC | `scan-calendar-conflicts` | Google Calendar overlap detection |
| `expire-offers` | Daily 04:10 UTC | `expire-offers` | Expire lapsed offers, then offer the next customer. Past-slot guard (#120, invariant 34); 25 per run. Daily at launch (plan limit); `*/15` post-launch |
| `expire-pending-recoveries` | Daily 04:20 UTC | `expire-pending-recoveries` | Expire recoveries abandoned past the 2 h TTL, reopen the slot, offer the next customer. Same guard; 25 per run. Daily at launch; `*/15` post-launch |
| `resolve-outcomes` | Daily 04:30 UTC | `resolve-outcomes` | Resolve financial outcomes for ended appointments. Bounded by `JOBS_HISTORY_FLOOR` (#128, invariant 35) |
| `expire-confirmations` | Daily 04:40 UTC | `expire-confirmations` | Cancel + refund past-deadline pending confirmations. Bounded by `JOBS_HISTORY_FLOOR` (#128); 25 per run. Daily at launch; hourly post-launch |
| `connect-reengagement` | Daily 05:00 UTC | `connect-reengagement` | One reminder email to a merchant who began Stripe onboarding 24–48 h ago. Window-bounded + deduped |

**Held (0).** Every background job now carries a schedule.

`offer-loop` is not scheduled by design: `slot-recovery.ts` and `sooner-swap.ts` call it in process behind
`x-internal-secret`. `resend-booking-confirmation` is a verification helper.

## 5. Content Model

| Content type | Source of truth | Rendering | Editable without code change |
|-------------|----------------|-----------|------------------------------|
| Appointments | `appointments` table | Server Components + API | Yes (DB mutations via API) |
| Customers | `customers` + `customerScores` + `customerNoShowStats` tables | Dashboard Server Components | Yes (scores recomputed by cron) |
| Policies | `shopPolicies` + `policyVersions` tables | Applied at booking time | Yes (owner edits via settings UI) |
| Event types | `eventTypes` table | Booking page + settings | Yes (owner CRUD via dashboard). `durationMinutes` is decoupled from `slotMinutes` — arbitrary values 5–480, not grid multiples. DB CHECK constraint enforces upper bound. `isVirtual` boolean toggles Google Meet delivery mode. |
| Shop config | `shops` + `bookingSettings` + `shopHours` tables | Booking page availability | Yes (owner settings) |
| Message templates | `messageTemplates` table | Rendered at send time | Yes (DB-managed templates) |
| Landing page | Hardcoded JSX in `src/app/page.tsx` | Static RSC | No — intentionally locked to code |
| Design tokens | CSS custom properties in `globals.css` | Tailwind utilities | No — design system is code-managed |
| Sooner Alerts | `soonerAlerts` table | Dashboard + Manage page | Yes (customer self-service + system-driven matching) |
| Connect Prompt Events | `connectPromptEvents` table | Not rendered — analytics only | Yes (logged by client components, queried manually via SQL) |

## 6. State Machines & Lifecycles

### Appointment Status

```
pending ──→ booked ──→ ended
  │            │
  │            ▼
  └────→ cancelled
```

| Transition | Trigger | Side Effects |
|-----------|---------|-------------|
| `pending → booked` | A payment success reaching `syncPaymentIntent` — the webhook, the booking page's return check, the daily sweep or the dashboard sweep — or no payment required | SMS and email confirmation sent once, calendar event synced (#241) |
| `pending → cancelled` | Customer cancellation before payment | Payment intent cancelled if exists |
| `booked → cancelled` | Customer self-service via `/manage/[token]/cancel` | Refund check (before/after cutoff), slot opening created, calendar event deleted |
| `booked → ended` | Cron `resolve-outcomes` after `endsAt + graceMinutes` | `financialOutcome` resolved, no-show recorded if voided |

### Financial Outcome

```
unresolved ──→ settled    (payment captured, appointment kept)
           ──→ voided     (no-show or no payment)
           ──→ refunded   (cancelled before cutoff with refund)
```

| Outcome | Condition | Recorded in |
|---------|-----------|------------|
| `settled` | `paymentRequired && paymentStatus == "succeeded"` | `appointments.financialOutcome` |
| `voided` | `!paymentRequired` or `paymentStatus != "succeeded"` | `appointments.financialOutcome` + `customerNoShowStats` |
| `refunded` | `refundedAmountCents > 0` or `stripeRefundId` exists | `appointments.financialOutcome` + `payments` |

### Slot Recovery

```
SlotOpening:  open ──→ filled (offer accepted)
                   ──→ expired (no eligible customers or all offers expired)

SlotOffer:    sent ──→ accepted (customer replies YES or books)
                   ──→ expired  (TTL ran out)
                   ──→ declined (customer opts out)
```

### Subscription Status

Stripe Billing on ShowUp's own Stripe account drives every transition except the trial (UC-10, #167).
`syncShopSubscription` writes Stripe's **current** state for the subscription an event or a checkout names,
never the event's copy, so delivery order cannot leave a paid shop locked (BR-5).

```
trialing ──→ active    (Stripe Checkout; recorded on return from Checkout, or by the webhook)
         ──→ [expired] (dynamic: now > trialEndsAt, no DB state change — "Trial Expired")

active   ──→ past_due  (customer.subscription.updated, renewal payment failed)
         ──→ canceled  (customer.subscription.deleted, merchant cancel at period end)

past_due ──→ active    (customer.subscription.updated, a retry or a card update succeeded)
         ──→ canceled  (Stripe cancels after its two-week retry window, BR-12)

canceled ──→ active    (a new Checkout on the same Billing Customer — Reactivation)
```

| Transition | Trigger | Side Effects |
|-----------|---------|-------------|
| `trialing → active` | `confirmCheckoutSession` on `/app/billing/processing`, or the platform webhook | Store `stripe_customer_id` and `stripe_subscription_id`; "You're live" screen |
| `trialing → [expired]` | `now > trialEndsAt` (dynamic check in `requireShopAuth()`) | Redirect to paywall, booking page soft lock |
| `active → past_due` | `customer.subscription.updated` | "Payment failed" email naming the pause date |
| `past_due → active` | `customer.subscription.updated` | "Payment recovered" email |
| `active/past_due → canceled` | `customer.subscription.deleted` or a canceled status | "Subscription ended" email, booking page soft lock |

Status mapping (BR-3): `active`, `trialing` → `active`; `past_due` → `past_due`; `canceled`, `unpaid`,
`incomplete_expired`, `paused` → `canceled`; `incomplete` → no change.

### Confirmation Status

```
none ──→ pending (request sent) ──→ confirmed (customer responds)
                                ──→ expired   (cron: expire-confirmations)
```

### Sooner Alert Lifecycle

```
active ──→ matched  (cancellation creates matching opening)
       ──→ expired  (original appointment passes without match)
       ──→ cancelled (customer cancels alert)

matched ──→ accepted (customer replies YES — triggers Sooner Swap)
        ──→ expired  (30-min priority window lapses)
```

## 7. Key Flows

### Booking Creation

1. Customer submits form → `POST /api/bookings/create` (public, no auth)
2. Validate shop slug, slot time, customer phone (libphonenumber)
3. Upsert customer by (shopId, phone), load or compute tier score
4. Apply tier pricing override → determine `paymentRequired` + `amountCents`
4b. Clamp deposit to platform floor (£1) if sub-minimum after tier/event-type overrides
5. Create Stripe payment intent (if payment required) **on the shop's connected account** (direct charge, 50p `application_fee_amount`, no `transfer_data`/`on_behalf_of`; fee waived at or under 50p) → store in `payments` with `stripe_account_id` (UC-8 A4). A shop with no complete Connect account charges on the platform, with no fee.
6. Insert `appointments` (status: pending) + `appointmentEvents` (type: created) in transaction
7. Generate manage token (SHA256 hash stored, raw returned once)
8. Return `clientSecret` + `manageToken` to frontend
9. Frontend captures payment via Stripe Elements
10. Stripe fires `payment_intent.succeeded` → **for a direct charge this arrives at `/api/stripe/connect-webhook`** (a pre-cutover platform payment arrives at `/api/stripe/webhook`); both routes run the shared `payment-intent-events.ts`, which updates status to `booked`, sends SMS, syncs calendar (UC-8 BR-6)
11. **The webhook is not the only path (#241).** After paying, the page calls `POST /api/bookings/[bookingId]/payment-status`, which checks Stripe and applies the result through `syncPaymentIntent`; the page waits up to 10 s and says "confirmed, deposit paid" only on `booked`, otherwise "Payment processing." or "We've received your payment…" (`src/components/booking/payment-confirmation.tsx`). A booking whose webhook never arrives is repaired by the daily `sync-stale-payments` job or when the Merchant opens the dashboard or appointments page

### Cancellation (Self-Service)

1. Customer clicks manage link → `POST /api/manage/[token]/cancel`
2. Hash token, look up `bookingManageTokens` → get `appointmentId`
3. Load appointment + payment + policy snapshot
4. **Before cutoff:** issue Stripe refund (idempotent), mark `financialOutcome: refunded`
5. **After cutoff:** retain deposit, mark `financialOutcome: settled`
6. Delete calendar event, create `slotOpenings` record → trigger offer loop

### Slot Recovery Loop

1. Cancellation creates `slotOpenings` (status: open) → calls `/api/jobs/offer-loop`
2. Query eligible customers: `smsOptIn=true`, no overlapping bookings, not in Redis cooldown, respecting tier exclusion policy
3. Order by tier priority (top→neutral→risk), then score DESC
4. Send SMS offer to first eligible customer, create `slotOffers` (status: sent)
5. Customer replies "YES" via SMS → `POST /api/twilio/inbound` → accept offer, create appointment
5b. Derive `paymentsEnabled` from `shop.stripeOnboardingStatus === "complete"`. If Connect incomplete, booking is created as free (no PaymentIntent).
5c. Recovery SMS branches on `paymentRequired`: paid bookings get payment link, free bookings get confirmation-only text.
6. If no response → cron `expire-offers` marks sent→expired → loops to next customer.
   `expire-offers` is scheduled (every 15 min). The offer loop refuses a slot whose start time has
   passed (#120, invariant 34), so BR-6 is cleared and an unanswered offer expires automatically.

### Outcome Resolution

`resolve-outcomes` is scheduled (daily 04:30 UTC), bounded by `JOBS_HISTORY_FLOOR` (#128, invariant 35):
it resolves no appointment dated before the floor, so no pre-floor backlog is resolved in one run (UC-2 BR-5).

1. Cron `resolve-outcomes` runs under its job lease
2. Query appointments: `financialOutcome=unresolved`, `status=booked`, `endsAt <= now - graceMinutes`
3. Determine outcome: settled (payment captured) or voided (no-show)
4. If voided: increment `customerNoShowStats.noShowCount`
5. Backfill orphaned cancelled appointments with correct outcome

### Tier Scoring

1. Cron `recompute-scores` processes customers in batches of 50
2. Aggregate appointment history in 180-day recency buckets (30d, 31-90d, 90d+). Every count reads through
   `src/lib/scoring-evidence.ts` (invariant 43): a settled visit counts when its status is `booked` or `ended`,
   and a void counts unless its reason is `no_payment_required`
3. Score formula: `base(50) + settled*10*multiplier - voided*20*multiplier - lateCancels*10*multiplier`
4. Assign tier: `≥80 + 0 recent voids = top`, `≤39 or ≥2 recent voids = risk`, else `neutral`
5. Tier affects pricing (risk pays more, top may be waived) and slot recovery eligibility

### Dispute Handling

1. Customer's card issuer opens dispute → Stripe fires `charge.dispute.created`
2. Connect webhook looks up payment via `stripePaymentIntentId`
3. Sets `financialOutcome: "disputed"`, inserts `"dispute_opened"` event
4. Sends notification email to shop owner (after DB commit) with the Stripe dashboard address (`STRIPE_DASHBOARD_URL`; UC-8 A9)
5. `charge.dispute.updated` → `console.warn` with status changes
6. `charge.dispute.closed` → if won, revert to `financialOutcome: "settled"`; if lost, remains `"disputed"`

### Virtual Booking

1. Merchant creates a service with `isVirtual = true` (requires active Calendar OAuth)
2. Customer selects virtual service on booking page (shown with "Virtual" indicator)
3. Booking flow calls `createCalendarEvent()` with `conferenceData` — this is TRANSACTIONAL for virtual (booking fails if calendar call fails; physical keeps fire-and-forget)
4. Calendar API returns Meet link in `conferenceData.entryPoints[0].uri`
5. Meet link stored on appointment row as `meetLink`
6. End-customer added as calendar event attendee → Google sends invite with Meet link
7. Confirmation SMS includes Meet link (replacing location)
8. Manage page shows "Join call" link (always visible)
9. Reminders (SMS + email) include Meet link

**Calendar disconnection:** When Calendar OAuth disconnects, virtual services are hidden from the booking page, the settings toggle is disabled, and slot recovery skips virtual openings. Existing virtual appointments are unaffected (Meet links are denormalized on the appointment row).

### Sooner Alert + Sooner Swap

1. Top-tier customer registers alert from manage page (same event type, future booking)
2. When any cancellation creates a slot opening matching the alert's event type:
   a. System sets 30-minute priority window on the opening
   b. Sends priority SMS to alert holder
3. Alert holder replies YES → new appointment created (source: sooner_swap)
4. Original appointment auto-cancelled (sooner_swap_vacated — no score impact)
5. Refund on original deposit, new charge for earlier slot
6. Vacated slot enters general recovery (with customer exclusion guard)

### Auth Emails (Password Reset + Verification)

1. `better-auth` calls `sendResetPassword` (on `/request-password-reset`) or `sendVerificationEmail` (on sign-up, `sendOnSignUp: true`).
2. `src/lib/auth.ts` delegates to `sendPasswordResetEmail()` / `sendVerificationEmail()` in `src/lib/auth-emails.ts`.
3. `renderAuthEmail()` builds the HTML from the design prototypes (`docs/shaping/resend-emails/design/`); `sendEmail()` (Resend) sends from `EMAIL_FROM_ADDRESS`.
4. Both sends are best-effort: a failed send logs `[auth-email] … send failed` and returns. **Invariant:** neither handler throws — better-auth wraps them in `runInBackgroundOrAwait`, which swallows rejections and returns 200 regardless, so a throw can never reach the user and only duplicates the log line. Surfacing a reset-send failure to the user would need a custom endpoint and would reintroduce an enumeration side channel; not done (spec 05 "Failure semantics"). Verification is **not gated** (`docs/shaping/resend-emails/09-no-verification-gate.md`); unverified users reach the dashboard.
5. Sends run **after the response**: `advanced.backgroundTasks.handler` in `auth.ts` is `runAfterResponse` (`src/lib/background-tasks.ts`), which hands the promise to Next's `after()` so the Vercel function stays alive until Resend answers. **Invariant:** `/request-password-reset` must return at the same latency whether or not the account exists — without this handler better-auth awaits the send only on the existing-account path (timing side channel, PR #107 review). Applies to every better-auth email send (reset, verification, change-email, delete-account). Outside a request scope `after()` throws and the promise floats.
6. `PLAYWRIGHT=true` (non-production) prints the URL banner to the console instead of sending; E2E tests rely on this.
7. Link TTLs are explicit: `RESET_LINK_TTL_SECONDS` and `VERIFICATION_LINK_TTL_SECONDS` (both 3600) in `auth-emails.ts` feed better-auth's `resetPasswordTokenExpiresIn` / `emailVerification.expiresIn` **and** the emails' "This link expires in …" copy via `expiryNote()`. **Invariant:** change the TTL there, never inline in `auth.ts`, or the copy lies. `revokeSessionsOnPasswordReset: true`; rate limits `/request-password-reset` and `/reset-password` at 5/60 s.
8. The Playwright guard is `isPlaywrightE2E` from `src/lib/e2e.ts` — the single source for `auth.ts` and `auth-emails.ts`. (`twilio.ts` / `stripe.ts` keep their own broader guards that also fire under `NODE_ENV=test`.)

## 8. Authorization Model

| Operation | Who | Enforcement | Location |
|-----------|-----|------------|----------|
| Create booking | Public (anyone) | None — shop identified by slug | `src/app/api/bookings/create/route.ts` |
| Cancel booking | Customer | Hashed manage token validated against `bookingManageTokens` | `src/app/api/manage/[token]/cancel/route.ts` |
| Update preferences | Customer | Same manage token | `src/app/api/manage/[token]/update-preferences/route.ts` |
| Dashboard read/write | Owner | `requireShopAuth()` → session + shop + subscription status gate. Redirects `canceled`/expired-trial to `/app/billing/subscribe`. `requireAuth()` kept for billing pages only. | `src/lib/session.ts`, `src/app/app/layout.tsx` |
| Cron jobs | System | `Authorization: Bearer <CRON_SECRET>` (the platform's scheduled GET) or `x-cron-secret` (an operator's POST), compared timing-safely. Equal authority. | `src/lib/cron-route.ts`, used by each `src/app/api/jobs/*/route.ts` |
| Offer loop | Internal | `x-internal-secret` header vs `INTERNAL_SECRET` env var | `src/app/api/jobs/offer-loop/route.ts` |
| Stripe webhook | Stripe | `stripe-signature` header (HMAC-SHA256) | `src/app/api/stripe/webhook/route.ts` |
| Twilio inbound | Twilio | `X-Twilio-Signature` header (HMAC-SHA1) | `src/app/api/twilio/inbound/route.ts` |
| Search | Owner | `requireAuth()` + shop ownership | `src/app/api/search/route.ts` |
| Calendar connect | Owner | `requireAuth()` + shop check | `src/app/api/settings/calendar/connect/route.ts` |

## 9. Environment & Config

> Full variable list and setup instructions: see `docs/context/env-setup.md`.

| Variable | Purpose | Build/Runtime |
|----------|---------|--------------|
| `POSTGRES_URL` | Database connection | Both (build runs migrations) |
| `BETTER_AUTH_SECRET` | Session signing (32+ chars) | Runtime |
| `CRON_SECRET` | Cron job authentication | Runtime |
| `INTERNAL_SECRET` | Internal job-to-job auth | Runtime |
| `STRIPE_SECRET_KEY` | Stripe API access | Runtime |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Client-side Stripe | Build + Runtime |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature validation | Runtime |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | Connect webhook signature validation (optional) | Runtime |
| `STRIPE_PRICE_ID_MONTHLY` / `STRIPE_PRICE_ID_ANNUAL` | The ShowUp Pro Prices that Checkout charges and every displayed price reads (required in production; warns elsewhere) | Runtime |
| `TWILIO_ACCOUNT_SID` / `AUTH_TOKEN` / `PHONE_NUMBER` | SMS sending | Runtime |
| `RESEND_API_KEY` / `EMAIL_FROM_ADDRESS` / `EMAIL_FROM_NAME` (optional, default `ShowUp`) | Email sending — booking, reminders, disputes, re-engagement, drips, billing, **auth (reset + verification)**. `EMAIL_FROM_ADDRESS` must be a bare address (zod `.email()`); Production and Preview use `noreply@showup.dev` | Runtime |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Redis cache + locks | Runtime |
| `GOOGLE_CLIENT_ID` / `SECRET` / `REDIRECT_URI` | Calendar OAuth | Runtime |
| `CALENDAR_ENCRYPTION_KEY` | Token encryption (base64 32-byte) | Runtime |
| `NEXT_PUBLIC_APP_URL` | Public URL for links | Build + Runtime |
| `BLOB_READ_WRITE_TOKEN` | File storage (optional) | Runtime |
| `MANAGE_TOKEN_SECRET` | HMAC key behind every customer manage link | Runtime |

**Validation:** All env vars validated via Zod schema in `src/lib/env.ts`. Server vars are strict; client vars prefixed `NEXT_PUBLIC_`. **Invariant (#99):** hot paths never call `getServerEnv()` — they use a per-feature slice (`getEmailEnv`, `getTwilioEnv`, `getStripeConnectEnv`, `getGoogleCalendarOAuthEnv`, `getCalendarEncryptionKey`) so a missing key degrades only the feature that reads it. Slice failures log `[<feature>] Invalid environment variables:` with the field errors. `getServerEnv()` remains for whole-schema checks only. **Boot (#109):** `src/instrumentation.ts` `register()` calls `checkEnv()` once per server start (Node runtime only; dynamic import keeps zod out of the edge bundle). A missing hard-required key fails the cold start with the variable name in the log, so a bad Vercel env surfaces at deploy rather than on the first request. Optional-key warnings are logged `[env]`-prefixed in every `NODE_ENV` except `test`. Note `NODE_ENV=production` on Vercel Preview as well, so the production-only key `STRIPE_CONNECT_WEBHOOK_SECRET` is required on staging too. `MANAGE_TOKEN_SECRET` and the two `STRIPE_PRICE_ID_*` keys are the exceptions: their guards use `isProductionRuntime()`, so Preview boots without them. Without `MANAGE_TOKEN_SECRET`, Preview falls back to `BETTER_AUTH_SECRET`; without the Prices, it hides prices and checkout fails. Set it on Preview anyway while Preview shares a database with production, because a link derived under a different key overwrites a real booking's stored hash. Rotating the key invalidates every delivered manage link until each booking's next message reissues one (#164). For "is this really production?" use `isProductionRuntime()` (`VERCEL_ENV === "production"`, falling back to `NODE_ENV` off Vercel), never `NODE_ENV` alone — see invariant 30.

## 10. Invariants

1. **Outcome resolver filters by `status='booked'`** — prevents overwriting cancelled appointments. `src/app/api/jobs/resolve-outcomes/route.ts`
2. **Check `stripeRefundId` before issuing refund** — idempotency guard against double refunds. `src/lib/stripe-refund.ts`
3. **All cron jobs require `x-cron-secret` header** — unauthenticated cron calls return 401. Each `src/app/api/jobs/*/route.ts`
4. **Each cron job runs under its `job_leases` row** — concurrent runs skip rather than duplicate work; see invariant 44.
5. **Policy snapshots (`policyVersions`) used at booking time** — never join to current `shopPolicies` for refund/pricing decisions. `src/lib/schema.ts`
6. **Phone numbers parsed via `libphonenumber-js`** — raw string phones are never stored. `src/lib/phone.ts`
7. **Manage tokens are hashed (SHA256)** — raw token shown only once at booking confirmation. `src/lib/manage-tokens.ts`
8. **Appointment uniqueness: `(shopId, startsAt)` where status IN (pending, booked)** — prevents double-booking. `src/lib/schema.ts`
8b. **Every `drizzle/*.sql` file must have a `_journal.json` entry** — `drizzle-kit migrate` (run at build: `pnpm run db:migrate && next build`) applies journal entries only; an unjournaled file is applied nowhere except a `db:push`ed dev DB. Append new entries at the end with a fresh `when` — drizzle skips entries older than the last applied migration. Hand-written migrations should be idempotent (`IF NOT EXISTS`, `DROP CONSTRAINT IF EXISTS`). Broke the Appointments page on staging/production for five weeks (#59). `drizzle/`, `drizzle/meta/_journal.json`
9. **Message dedup key claimed before send, released on failure** — `messageDedup` prevents duplicate *successful* SMS/email sends. The key is inserted before the provider call (`onConflictDoNothing`; a conflict means "already claimed, return"). Every failure branch (`!result.success`, `catch`, reminder throw) calls `releaseDedupKey()` so the next attempt can retry; the `failed` `messageLog` row stays for audit (#92). A `consent_missing` SMS is not a send attempt and keeps its key. Known trade-off: a provider timeout after a real delivery can retry into a duplicate — accepted over permanently un-notifiable bookings. `src/lib/messages.ts`
10. **Stripe webhook events deduped via `processedStripeEvents`** — prevents reprocessing. `src/app/api/stripe/webhook/route.ts`
11. **No `src/middleware.ts`** — route protection uses `src/proxy.ts` pattern. `CLAUDE.md`
12. **No `dynamic` with `ssr: false` in page/layout files.** `CLAUDE.md`
13. **`smsOptIn: true` required for test bookings.** `CLAUDE.md`
14. **Set `TWILIO_TEST_MODE=true` for E2E** — prevents real SMS charges. `src/lib/twilio.ts`
15. **MCC derived from `shop.businessType` via lookup table** — never hardcode MCC values. `src/lib/mcc-mapping.ts` exports `getMccForBusinessType()`. Every `businessTypeSchema` value must have a corresponding entry — enforced by build-time test (`src/lib/mcc-mapping.test.ts`). When adding a new business vertical, update both `businessTypes` in `business-type-step.tsx` and `MCC_BY_BUSINESS_TYPE` in `mcc-mapping.ts`.
16. **`paymentsEnabled` must be derived from Connect status** — every caller of `createAppointment()` must set `paymentsEnabled: shop.stripeOnboardingStatus === "complete"`. Never hardcode `true`. The function's default (`?? true`) is a safety net, not a correct value. Tripwire comment at `src/lib/queries/appointments.ts:828`. `src/lib/slot-recovery.ts` (acceptOffer).
17. **Platform minimum deposit floor** — deposits between 1p and 99p are clamped to 100p (£1). Enforced at two points: `finalDepositCents` in `createAppointment()` (before policy snapshot) and `derivePaymentRequirement()` in `tier-pricing.ts` (belt-and-suspenders). Zero-amount deposits (from `topDepositWaived`) bypass the floor. Constant: `PLATFORM_MINIMUM_DEPOSIT_CENTS` exported from `src/lib/tier-pricing.ts`. Tripwire: review when multi-currency ships (JPY has no subunit) or if platform fee changes from flat 50p to percentage-based.
18. **No DB persistence for volatile Stripe account flags** — `payouts_enabled` is fetched live via `stripe.accounts.retrieve()` on the settings page, not stored in the `shops` table. Stripe account flags that change without merchant action (e.g., `payouts_enabled`, `capabilities`) must be fetched live. Only `stripeOnboardingStatus` (a lifecycle stage set by webhook) is persisted. `src/app/app/settings/stripe-connect/page.tsx`.
19. **Dispute email sent after DB commit** — `sendEmail()` for dispute notifications runs outside the DB transaction (same pattern as suspension sweep PI cancellation). Email failure does not roll back dispute state persistence. `src/app/api/stripe/connect-webhook/route.ts`.
20. **Subscription events dedup through `processed_stripe_events` and record Stripe's current state** — the platform webhook inserts the event id in the same transaction, then `syncShopSubscription` retrieves the subscription and writes its mapped status, never the event's copy (UC-10 BR-4, BR-5). `src/lib/stripe-subscription-events.ts`.
21. **`requireShopAuth()` is the primary dashboard auth function** — replaces `requireAuth()` on all `/app/*` routes except billing pages (`/app/billing/*`). Returns `{ session, shop, isPastDue }`. Fails open on DB error (lets merchant in). Redirects canceled/expired-trial to `/app/billing/subscribe`. `src/lib/session.ts`.
22. **Booking page fails closed on canceled subscription** — `book/[slug]/page.tsx` shows "temporarily unavailable" when `subscriptionStatus === 'canceled'`. No mention of billing to end-customers. `src/app/book/[slug]/page.tsx`.
23. **Billing emails sent after DB commit** — `sendSubscriptionTransitionEmail()` runs after the webhook transaction commits; a rollback returns 500 before it. Dedup via `messageDedup`, keyed on shop, subscription and period (UC-10 BR-8). `src/lib/billing-emails.ts`.
24. **The paywall never sells a second subscription** — an `active` or `past_due` shop is redirected to the dashboard; a shop with a stored subscription is healed from Stripe first; `startSubscriptionCheckout` opens the Billing portal when the Billing Customer already holds a live subscription; the webhook ignores a second subscription while the stored one is live (UC-10 BR-11).
25. **Virtual bookings require Calendar OAuth at three entry points** — service settings toggle, booking page query, and slot recovery offer loop all check for active calendar connection before allowing virtual service creation/display/offering. `src/lib/google-calendar.ts`, `src/lib/queries/event-types.ts`, `src/lib/slot-recovery.ts`.
26. **Calendar call is transactional for virtual, best-effort for physical** — when `isVirtual = true`, calendar event creation failure rolls back the booking. `src/lib/queries/appointments.ts`.
27. **Sooner Swap cancellations are score-neutral** — `sooner_swap_vacated` appointment events are excluded from the reliability scoring pipeline. A system-initiated cancellation must not penalise the customer. `src/lib/scoring.ts`.
30. **Mock switches are inert in production** — `stripeIsMocked()`, `smsIsMocked()` and `smsUsesTwilioTestApi()` return false when `isProductionRuntime()`, and `checkEnv()` refuses to boot production when `STRIPE_MOCKED`, `PLAYWRIGHT` or `TWILIO_TEST_MODE` is `true` (JSM audit B3). Use `isProductionRuntime()` (`VERCEL_ENV === "production"`, falling back to `NODE_ENV` off Vercel) for any "is this really production?" test — **never `NODE_ENV === "production"` alone**, because Vercel Preview/staging runs with `NODE_ENV=production` and legitimately sets `TWILIO_TEST_MODE`. `src/lib/env.ts`, `src/lib/stripe.ts`, `src/lib/twilio.ts`
29. **`checkEnv()` runs at boot** — `src/instrumentation.ts` calls it once per server start; add any new hard-required key to `checkEnv()` in `src/lib/env.ts` or the deploy will not catch its absence. Conversely, a key must not be added to the throw list until `vercel env ls production` and `vercel env ls preview` both show it, or the next deploy 500s on every request. `src/instrumentation.ts`, `src/lib/env.ts`
28. **Vacancy guard excludes swap originator** — when a Sooner Swap vacates a slot, `excludeCustomerId` on the slot opening prevents offering the vacated slot back to the customer who just swapped out. `src/lib/slot-recovery.ts`.
31. **Shared client-safe validation lives in `src/lib/`** — when a form needs fast in-page feedback and the server must still decide validity, write one validation function in `src/lib/` and import it from both the client component and the Server Action. The function imports only client-safe deps (no `db`, no server-only modules) so the same rule runs in both places; the server stays authoritative (the page check is fast feedback only). Example: `validateDayHours()` in `src/lib/availability-hours.ts`, used by `availability-settings-form.tsx` and `settings/availability/actions.ts` (UC-1 BR-5).
32. **A background job route is defined through `defineCronRoute`, never a bare method export** — Vercel Cron requests a cron path with `GET` and presents `CRON_SECRET` as a bearer token, so a route that exports `POST` alone is never invoked and answers 405. `defineCronRoute` in `src/lib/cron-route.ts` returns `{ GET, POST }` behind one authorization check, which accepts the platform's bearer token and an operator's `x-cron-secret` with equal authority. A job added without it cannot be reached by the scheduler. `tests/anchored/uc-2-cron-execution.test.ts` AC-22 asserts both methods on every job endpoint (UC-2 BR-2, #118).
33. **A job that reaches rows older than today stays off the schedule** — a job whose selection has no lower bound processes its whole backlog on its first run. Where that writes money or sends a message, the job keeps its route and its manual transport but carries no `vercel.json` entry until an operator clears the backlog. `docs/production/background-jobs.md` records each held job and its clearing condition (UC-2 BR-5 and BR-6).
34. **The offer loop never offers a slot whose start time has passed** — `slotHasPassed(startsAt, now)` in `src/lib/slot-recovery.ts` is the single predicate (inclusive boundary). The `offer-loop` route checks it after the status and priority-window checks: a passed slot is set to `expired` and the route returns `reason: slot_passed`, so it is never re-selected. `getEligibleCustomers` repeats the check as defence in depth for any direct caller. Every trigger reaches the guard through the one route, so no path can send a stale "your slot is available" offer. `tests/anchored/uc-3-offer-loop-past-slot.test.ts` AC-25 to AC-28 (UC-3 BR-1 to BR-5, #120).
35. **Backlog-sensitive jobs are bounded by `JOBS_HISTORY_FLOOR`** — `resolve-outcomes` and `expire-confirmations` select appointments with no natural lower bound, so scheduling them unbounded would process the whole historical backlog on the first run (retroactive no-show marks, retroactive refunds). `getJobsHistoryFloor()` in `src/lib/jobs-history-floor.ts` reads env `JOBS_HISTORY_FLOOR` (ISO date); each job floors its selection on its own date field (`endsAt`, `confirmationDeadline`) and **fails closed** — returns 500 and does no work, before acquiring its lock — when the floor is absent or invalid. `tests/anchored/uc-4-jobs-history-floor.test.ts` AC-29 to AC-31 (UC-4 BR-1 to BR-5, #128).
36. **A message shown to a user is derived from the condition it describes, never stored independently of it** — a stored message is correct only while every site that invalidates the condition remembers to clear it, and a site that forgets leaves the user reading an instruction they have already followed. #84 is the canonical case: "Please select a time slot before confirming." was stored state, so selecting a slot left it on screen beside the slot the user had just selected. Derive it instead — `error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null)` in `src/components/booking/booking-form.tsx` — and the contradiction stops being an expressible state. Where the derivation needs a flag of its own, clearing the condition and resetting the flag must be **one function**, not two calls a future author has to remember: `clearSlotSelection` is called at every site that clears the selection. Guidance beneath a message travels with the message (`BookingErrorState.hint`), never hard-coded into the component that renders it, or every error inherits advice written for one of them. `tests/anchored/uc-6-booking-error-banner.test.tsx` AC-39 to AC-46 (UC-6 BR-1 to BR-7, #84).

37. **Public booking-create routes pass through `checkBookingRateLimit` before any side effect, and the limiter is fail-open** — `POST /api/bookings/create` and `POST /api/appointments` both create a booking (and the no-payment path sends SMS/email synchronously), so each calls `checkBookingRateLimit(req, phone)` (`src/lib/rate-limit.ts`) after validation and the shop lookup and before `createAppointment`. The limiter reuses the house fixed-window pattern (`INCR`+`EXPIRE` on `getRedisClient()`) and **fails open** on any Redis error — a limiter fault never blocks a paying customer. It keys by IP (`x-forwarded-for` first hop) and by the normalized phone, and runs in `log` mode (the default when `RATE_LIMIT_MODE` is unset) or `enforce`. A new public route that creates a booking must call the guard, or it is an unlimited twin. `tests/anchored/uc-7-rate-limit-booking.test.ts` AC-47 to AC-53 (UC-7 BR-1 to BR-7, #140).

38. **Unhandled server and client errors route to Sentry through DSN-guarded, fail-open capture, and no event leaves with customer personal data** — `register()` in `src/instrumentation.ts` calls `checkEnv()` (fail-closed, invariant 29) and then `initSentry()`, which returns early when neither `SENTRY_DSN` nor `NEXT_PUBLIC_SENTRY_DSN` is set, so a missing key never crashes the boot. `onRequestError = Sentry.captureRequestError` captures server request errors; `src/instrumentation-client.ts` initializes the browser SDK and `src/app/error.tsx` / `src/app/global-error.tsx` report through `Sentry.captureException`. Every `Sentry.init` wires `beforeSend` to `scrubEvent` (`src/lib/error-scrub.ts`), which redacts phone and email across the message, each exception value, `request` query and data, and every breadcrumb message and `data`; `deepRedact` recurses nested breadcrumb `data` and object request bodies, because Sentry's console-breadcrumb integration keeps a logged `Error` under `breadcrumbs[].data.arguments`. A new `Sentry.init` must wire the same `beforeSend`, or client PII leaks with no gate to catch it (verify flag F2, carried). `global-error.tsx` styles inline with Atelier Light so it renders without app CSS. `tests/anchored/error-tracking.test.ts` (R5 fail-open boot, R6 scrub + deep scrub, #145).

39. **Every Stripe call for a payment passes through `paymentStripeOptions(payment)`** — a direct charge lives on the shop's connected account, so each `paymentIntents.create`/`.retrieve`/`.cancel` and `refunds.create` for a payment must name that account. `paymentStripeOptions` in `src/lib/payment-stripe-options.ts` returns `{ stripeAccount }` for a payment with a `stripe_account_id`, or `{}` for a null account (a platform payment, or one taken before the #151 cutover — BR-4). Spread it into the call's request options. A new payment call that skips it charges or refunds on the wrong account and fails with `resource_missing`. A direct refund sets `refund_application_fee: true` and no `reverse_transfer`; a null-account refund keeps the pre-wave `reverse_transfer` plus fallback logic unchanged. The one option-less `charges.retrieve` in `stripe-utils.ts` is legacy `transfer.*` handling, whose source charge sits on the platform. `tests/anchored/uc-8-connect-payments.test.ts` AC-59, AC-66, AC-68 (UC-8 BR-3, BR-4, #151).

40. **A customer-facing manage link is derived from the appointment id, and nothing raw is stored** — three of the four surfaces that offer "Manage" run where no raw token has ever existed: the Stripe webhook that confirms a paid booking, and both reminder crons. So the token cannot be handed to the sender; it is derived. `deriveManageToken(appointmentId)` in `src/lib/manage-tokens.ts` is an HMAC-SHA256 of the appointment id under `MANAGE_TOKEN_SECRET`, and `ensureManageToken` upserts the **hash** on the `appointment_id` conflict target with `expiresAt = endsAt`, so one appointment has one link, every sender reproduces it, and the link dies with the booking it manages. Build the URL with `buildManageUrl` (`src/lib/booking-url.ts`); never point a "Manage" line at `/book/<slug>`, which carries no cancel control (#164). Two rules travel with it. **Build the link before any dedup claim**, because BR-9 requires a failed token write to leave no claim behind, or the retry is suppressed. And **redact the stored copy**: every sender files its rendered body in `message_log`, a manage link is a bearer credential, so each of the four log chokepoints writes `redactManageTokens(body)` while `bodyHash` still hashes the body that was sent. `MANAGE_TOKEN_SECRET` is guarded by `isProductionRuntime()`, not `NODE_ENV` — see invariant 30 and §9. `tests/anchored/uc-9-manage-link.test.ts` AC-73 to AC-88 (UC-9 BR-1 to BR-9, #164).
41. **Every ShowUp Pro price a Merchant reads comes from the Stripe Prices Checkout charges** — `getProPrices()` (cached one hour; errors are not cached) feeds the subscribe card and the landing page; no price is hard-coded (UC-10 BR-13). `src/lib/stripe-prices.ts`.
42. **The Billing Customer and the Connected Account are unrelated** — `shops.stripe_customer_id` is the merchant's customer on ShowUp's own Stripe account (subscription); `shops.stripe_account_id` is the merchant's own Stripe account (deposits). Never use one for the other. See CONTEXT.md.
43. **What counts as evidence of customer behaviour lives in `src/lib/scoring-evidence.ts`, and every reader goes through it** — a free appointment (no payment required) resolves as `voided`, but ShowUp cannot see attendance without a payment, so it is no evidence: `isEvidentialVoid` excludes reason `no_payment_required`. A no-show is a kept appointment (status `booked` or `ended`) with an evidential void: `isNoShow` in code, `noShowWhere()` in queries, pinned together by `src/lib/__tests__/scoring-evidence-agreement.test.ts`. A completed visit is kept and settled (`isCompletedVisit`). **`resolve-outcomes` moves a resolved appointment to status `ended`**, so a predicate on `status === "booked"` alone never sees a resolved row — that hid every settled credit and every resolved no-show from February to #230. Readers: the scoring aggregate, `resolve-outcomes`, the no-show stats aggregate, `countShopNoShows` (both Connect prompts) and the customer history label. A new reader that compares `financialOutcome` with `"voided"` inline brings the defect back (#233 adds the guard). `tests/anchored/uc-11-free-booking-scoring.test.tsx` AC-113 to AC-124 (UC-11 BR-1 to BR-11, #230).
44. **A background job runs only while it holds its `job_leases` row** — `defineCronRoute(run, { lease })` in `src/lib/cron-route.ts` claims the lease after authorization and frees it in `finally`; `lease` is required, so a job route cannot be written without one. `claimJobLease` (`src/lib/job-lease.ts`) is one statement: insert the row, or take it over only when `expires_at < now()`; `freeJobLease` deletes only the caller's own holder. A lease lasts 15 minutes (`JOB_LEASE_TTL_MS`), longer than any run, so a crashed run's lease expires and the next run takes it over. **Never use `pg_try_advisory_lock` for a job**: it is session-scoped, the lock and unlock ran on different pooled connections (and behind PgBouncer on different server connections), and a lock stuck on an idle connection made every later run skip as `locked` (#236, seen on staging 2026-12-23). `tests/anchored/uc-2-job-leases.test.ts` AC-125 to AC-131 (UC-2 BR-7 to BR-10).
45. **A payment's state reaches ShowUp only through `syncPaymentIntent`** (`src/lib/payment-sync.ts`) — which runs the webhook's own `applyPaymentIntentEvent` and `runPaymentIntentSideEffects` on the PaymentIntent as Stripe reports it now. Its callers: the two webhook routes, the booking page's return check, the daily sweep, the dashboard and appointments page sweep (`sweepShopOnPageLoad`, at most 10 payments and 3 s, never throws) and the Reconcile route. The `pending → booked` update is guarded on `pending`, so whichever path learns of a success first books it and sends the one confirmation; later paths change nothing. A success on a booking cancelled before capture is refunded (`paymentToRefund`). The status poll has its own rate-limit counter (`checkPaymentStatusRateLimit`), never the booking-create budget. **Never let the page say "paid" on Stripe's browser answer alone**, and never add a payment path that bypasses the module. `tests/anchored/uc-8-payment-sync.test.ts` AC-132 to AC-136 and AC-140; `uc-8-payment-page.test.tsx` AC-137 to AC-139 (UC-8 BR-12 to BR-15, #241).

## 11. Codebase Quality Assessment

| Dimension | Score | Evidence |
|-----------|-------|----------|
| Separation of concerns | 4 | Clean split: `lib/` (business logic), `queries/` (data access), `api/` (thin handlers), `components/` (UI). Route handlers delegate to shared modules. |
| Dependency hygiene | 4 | 34 production deps, all justified. Twilio uses raw REST instead of SDK (lighter). No unused deps visible. Zod 4.x, React 19, Next 16 — current versions. |
| Error handling | 4 | API routes return structured error responses with status codes. Stripe refund handles already-refunded, disputed, rate-limited cases explicitly. Cron jobs log per-record errors and continue. |
| Security posture | 4 | Webhook signature validation (Stripe HMAC-SHA256, Twilio HMAC-SHA1), rate limiting on auth, hashed manage tokens, encrypted calendar tokens, security headers in `next.config.ts`. Advisory locks prevent race conditions. |
| Testability | 3 | 35+ unit tests, 10+ E2E suites with Playwright. Stripe/Twilio have mock modes. Better Auth email verification skipped in E2E. Some business logic (scoring, cancellation eligibility) is pure and testable. Coverage tooling present but unclear target. |
| Naming & readability | 4 | Files named by responsibility (`stripe-refund.ts`, `slot-recovery.ts`, `tier-pricing.ts`). Enums are explicit. Query files mirror domain concepts. New contributor can navigate by filename. |
| Configuration | 4 | Centralized in `src/lib/env.ts` with Zod validation. No magic strings — lock IDs, cooldown durations, and thresholds are constants or env vars. `drizzle.config.ts`, `next.config.ts`, `components.json` are standard. |
| Build & deploy | 4 | `build` script runs migrations then Next.js build. `build:ci` skips migrations. Docker Compose for local dev. Vercel Cron for scheduling. No manual steps documented beyond env setup. |

**Scoring anchors:** 1 = actively broken, 3 = functional with gaps, 5 = production-hardened.

### Top 3 Risks

1. **Better Auth email verification and password reset log to console** — not wired to Resend. Password reset emails don't actually reach users in production. `src/lib/auth.ts`
2. **No request-level rate limiting on public booking endpoint** — `POST /api/bookings/create` is unauthenticated with no rate limit, vulnerable to abuse. Auth routes are rate-limited but booking is not.
3. **Stripe API version pinned to `2024-06-20`** — over a year old. Webhook event shapes may drift from current Stripe behavior. `src/lib/stripe.ts`

### Top 3 Strengths

1. **Idempotent, lease-protected cron jobs** — job leases + event dedup tables make the entire background job system safe for concurrent deployment and retries.
2. **Tier-driven dynamic pricing** — the scoring → tier → payment override pipeline is cleanly separated across `scoring.ts`, `tier-pricing.ts`, and `cancellation.ts`, making policy changes safe.
3. **Comprehensive slot recovery loop** — SMS-based offer system with cooldowns, priority ordering, expiry handling, and acceptance flow is fully automated end-to-end.
