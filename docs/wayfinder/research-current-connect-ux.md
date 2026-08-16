# Research: Current Stripe Connect Onboarding UX

> Ticket: #51 — Document current Connect onboarding UX and friction points
> Date: 2026-08-14

---

## Current flow (step-by-step merchant experience)

### 1. Entry point — Dashboard Connect card

The `ConnectCard` component (`src/components/dashboard/connect-card.tsx`) renders on the main dashboard page. It has a **visibility gate**: the card is hidden entirely until the merchant has created at least one service AND set availability. Once those prerequisites are met, the card displays in one of four tiers:

| Tier | Condition | Appearance |
|------|-----------|------------|
| Tier 1 (Pre-booking) | `not_started`, zero bookings | Neutral blue — "Your booking page is live -- but deposits aren't enabled yet." |
| Tier 2 (Post-booking) | `not_started`, bookings exist | Amber warning — "You've taken N bookings without deposit protection." |
| Tier 2b (Pending) | `pending` | Amber — "Your Stripe setup isn't complete yet. You have N bookings without deposit protection." with "Continue setup" CTA |
| Complete | `complete` | Brief green confirmation banner (session-scoped, dismissible) |
| Suspended | `suspended` | Blue informational — "Stripe is reviewing your account — deposits are temporarily paused." |

A notification dot also appears on the "Payments" link in the side nav (`AppNav`) when `stripeOnboardingStatus` is not `complete` or `suspended`, but only if `hasServices && hasAvailability` are both true.

### 2. Settings page — Stripe Connect card

The dedicated settings page at `/app/settings/stripe-connect` renders the `StripeConnectCard` component with richer state management. It shows one of six views derived from onboarding status: `start`, `redirect`, `pending`, `verifying`, `still-verifying`, `connected`, `suspended`.

### 3. Account creation (clicking "Connect with Stripe")

When the merchant clicks "Connect with Stripe" or "Continue setup":

1. UI transitions to a **redirect spinner** view ("Setting up your Stripe account...") with a minimum 1700ms display time.
2. Client POSTs to `/api/settings/stripe-connect/create-account`.
3. **If no Stripe account exists** — the API calls `stripe.accounts.create()` with prefilled data (see table below), saves the `stripeAccountId` to the shops table, and sets `stripeOnboardingStatus` to `pending`.
4. **If an account already exists with pending status** — skips account creation.
5. **If already complete** — returns a Stripe dashboard login link instead.
6. API generates a Stripe Account Link (`type: "account_onboarding"`) with refresh/return URLs and returns the URL.
7. Client redirects merchant to Stripe's hosted onboarding form.

### 4. Stripe hosted onboarding

The merchant completes Stripe's hosted form (identity verification, bank details, business info). ShowUp has no control over this step.

### 5. Return from Stripe

- **return_url**: `/app/settings/stripe-connect?status=complete` — the component detects `?status=complete` in the URL. If local status is still `pending`, it transitions to the **verifying** view.
- **refresh_url**: `/api/settings/stripe-connect/refresh` — hit when the Account Link expires. The endpoint generates a fresh Account Link and redirects the merchant back to Stripe's form.

### 6. Verification polling

When in the "verifying" view, the component polls `/api/settings/stripe-connect/status` every 5 seconds for up to 12 attempts (60 seconds total):

- The status endpoint calls `stripe.accounts.retrieve()` and checks `charges_enabled && details_submitted`.
- If both are true and local status is `pending`, it promotes to `complete` in the database.
- On poll success with `complete`: celebration animation plays, transitions to "connected" view.
- After 12 failed polls: transitions to "still-verifying" view with message "Stripe is still reviewing your details. This can take up to a few hours."

### 7. Webhook-driven status updates

The `account.updated` webhook handler (`src/app/api/stripe/connect-webhook/route.ts`) handles asynchronous status changes:

- `charges_enabled && details_submitted` → set status to `complete`.
- `!charges_enabled` on a previously `complete` account → set status to `suspended`.
- `!charges_enabled` on a `pending` account → stays `pending`.

---

## Fields prefilled today

| Field | Value passed | Question it removes |
|-------|-------------|---------------------|
| `type` | `"express"` | Account type selection |
| `country` | `"GB"` | Country of business |
| `default_currency` | `"gbp"` | Operating currency |
| `metadata.shopId` | Shop's internal UUID | N/A (internal tracking) |
| `metadata.shopSlug` | Shop's URL slug | N/A (internal tracking) |
| `capabilities.card_payments` | `{ requested: true }` | Which payment methods to enable |
| `capabilities.transfers` | `{ requested: true }` | Platform transfer capability |
| `business_profile.mcc` | Derived from `shop.businessType` via MCC mapping | Merchant category code |
| `business_profile.url` | `{appUrl}/book/{slug}` | Business website URL |

### MCC mapping

The MCC is derived from the business type selected during onboarding:

| Business type | MCC code | Category |
|---------------|----------|----------|
| beauty | 7230 | Beauty shops |
| hair | 7241 | Barber shops |
| spa-massage | 7297 | Massage parlours |
| health-clinic | 8099 | Health practitioners |
| personal-trainer | 7941 | Athletic fields/facilities |
| general-services | 7299 | Miscellaneous recreation (default) |

---

## Fields NOT prefilled (merchant must fill in manually on Stripe's hosted form)

| Field | Why it's not prefilled | Impact |
|-------|----------------------|--------|
| **Legal business name** | ShowUp only stores a display name | Merchant must type it |
| **Legal entity type** (sole trader, Ltd, etc.) | Not collected during ShowUp onboarding | Merchant must select |
| **Registered address** | Not collected | Full address entry required |
| **Date of birth** | Identity verification | Manual entry |
| **Last 4 of SSN/SIN or full ID number** | Identity verification (UK: likely not required for individuals) | May be required |
| **Bank account details** (sort code + account number) | Cannot be pre-collected for compliance | Manual entry |
| **Phone number** | Stripe requires separate verification | Manual entry |
| **Email** | Not passed to `stripe.accounts.create()` | Could potentially be prefilled from user account |
| **Identity document** (photo ID) | Stripe KYC requirement | Upload required |
| **Business description** | Optional but recommended | Manual if prompted |

---

## Features gated behind Connect

All features below check `stripeOnboardingStatus === "complete"`:

| Feature | Where checked | Behavior when NOT complete |
|---------|--------------|---------------------------|
| **Deposit collection on bookings** | `src/app/book/[slug]/page.tsx` line 80 | `paymentsEnabled` set to `false` — booking form uses `/api/appointments` (free booking endpoint) instead of `/api/bookings/create`. Customer sees "No payment required -- your slot is reserved as soon as you confirm." |
| **Deposit collection in slot recovery** | `src/lib/slot-recovery.ts` lines 734, 968 | `paymentsEnabled` derived from status — recovered slots also skip payment |
| **Payment card shows "Connect Stripe" link** | `src/components/appointments/payment-card.tsx` line 254 | When viewing an appointment booked without deposit, shows a "Connect Stripe" link if still not complete |
| **Dashboard Connect card** | `src/components/dashboard/connect-card.tsx` | Shows tier-appropriate nudge card (see entry point section above) |
| **Nav dot indicator** | `src/components/app/app-nav.tsx` line 41 | Orange dot appears on "Payments" settings link |
| **Appointments page banner** | `src/app/app/appointments/page.tsx` line 241 | Amber inline banner: "N bookings have no deposit. Connect Stripe" |
| **Unprotected booking count** | Dashboard + Appointments pages | Counts bookings with `depositSkipped = "connect_not_complete"` to show how many bookings lack deposit protection |
| **Booking `depositSkipped` field** | `src/lib/queries/appointments.ts` line 964 | When `paymentsEnabled` is false and status is not `complete`, appointment is recorded with `depositSkipped: "connect_not_complete"` |
| **Onboarding drip email (Day 3)** | `src/lib/onboarding-drips.ts` line 60 | "Connect Stripe to start collecting deposits" email is skipped if status is already `complete` |
| **Stripe Express Dashboard access** | `src/app/api/settings/stripe-connect/dashboard/route.ts` line 20 | Dashboard link generation requires `complete` or `suspended` status |

---

## Reengagement mechanism

### Cron job: `/api/jobs/connect-reengagement`

**Location**: `src/app/api/jobs/connect-reengagement/route.ts`

**Schedule**: NOT currently listed in `vercel.json` cron configuration. Must be triggered externally or manually.

**Targeting criteria** (all must be true):
- `stripeOnboardingStatus = "pending"` (started but didn't finish)
- `connectReengagementSentAt IS NULL` (not already sent)
- `stripeAccountCreatedAt` is between 24 and 48 hours ago
- Shop has at least one active service (event type)
- Shop has availability hours configured

**Email content**:
- **Subject**: "You're one step away from collecting deposits"
- **Headline**: "You began setting up deposits -- finish in under 5 minutes."
- **Body**: "Once set up, customer deposits will go directly to your bank account on every booking."
- **CTA**: "Complete setup" button linking to `/api/settings/stripe-connect/refresh` (generates a fresh Stripe Account Link and redirects)
- **Footer**: "You're receiving this because you began setting up deposit collection for your ShowUp account. This is a transactional account-setup message."
- **Sent at most once** per shop (sets `connectReengagementSentAt` timestamp on success)

**Safeguards**:
- Uses PostgreSQL advisory lock (ID 482181) to prevent concurrent execution
- Authenticated via `x-cron-secret` header
- Errors are collected and capped at 10 in the response

### Onboarding drip (Day 3)

Separately, the onboarding drip system (`src/lib/onboarding-drips.ts`) sends a "Connect Stripe to start collecting deposits" email on trial day 3, unless the merchant has already completed Connect. This is a separate mechanism from the reengagement cron.

---

## Friction points identified

### 1. No email prefill to Stripe

The merchant's email address (known from their ShowUp account) is not passed to `stripe.accounts.create()`. Stripe supports `email` on the Account object, which would prefill the email field on the hosted onboarding form — one less field for the merchant to type.

### 2. No individual/company details prefill

ShowUp knows the merchant's name from their user account but does not pass `individual.first_name`, `individual.last_name`, or `business_profile.name` to the Stripe account creation call. These could reduce the number of fields the merchant sees.

### 3. Hardcoded to GB only

`country: "GB"` is hardcoded. If ShowUp expands internationally, this will need parameterization.

### 4. Reengagement cron not in Vercel cron schedule

The connect-reengagement job exists at `/api/jobs/connect-reengagement` but is **not listed in `vercel.json` crons**. Unless it is triggered by an external scheduler, it may not be firing at all. This means merchants who start Connect but abandon Stripe's form may never receive the reengagement email.

### 5. Single reengagement email only

The reengagement system sends exactly one email, 24-48h after account creation. There is no second follow-up for merchants who still haven't completed after the first nudge. Combined with friction point #4 (cron possibly not running), there may be zero automated follow-up.

### 6. Dashboard Connect card visibility gate delays nudging

The Connect card on the dashboard is hidden until the merchant has both services AND availability configured. A merchant who signs up and immediately navigates to Connect settings can start the flow, but if they abandon it, the dashboard won't nudge them until they've also set up services and availability — which may never happen if they're stuck or distracted.

### 7. "Still verifying" is a dead end

When the 60-second poll window expires, the merchant sees "Stripe is still reviewing your details. This can take up to a few hours." with no action button. The merchant must navigate away and come back. There is no mechanism to notify them (e.g., email or push) when verification completes, beyond the webhook updating the database status.

### 8. No deep-link from reengagement email

The reengagement email CTA links to `/api/settings/stripe-connect/refresh`, which generates a fresh Account Link and redirects to Stripe. This is good (skips the ShowUp settings page), but the merchant must already be logged in. If their session has expired, they'll hit an auth wall before reaching Stripe.

### 9. `paymentsEnabled: true` hardcoded in appointment API

In `src/app/api/appointments/route.ts` line 88, `paymentsEnabled` is hardcoded to `true`, which means the free-booking endpoint doesn't actually check Connect status — it relies on the booking form choosing the correct endpoint. A direct API call could bypass this. (The `createAppointment` function has a TRIPWIRE comment noting this at line 852-854.)

### 10. No progress persistence across Stripe form steps

ShowUp cannot track how far into Stripe's hosted form the merchant got before abandoning. All abandoned sessions look identical (`pending` status), whether the merchant dropped off at the first screen or the last.
