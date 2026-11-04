# Test Mode Setup — Stripe & Polar

Instructions for running the manual E2E sweep in Stripe test mode and Polar sandbox. Per the decision below
(2026-11-03), scope the test credentials to the `staging` preview — do **not** switch production.

Related: [Launch readiness map](https://github.com/hightowerr/proj-astro/issues/39)

---

## Decision (2026-11-03): scope test mode to the `staging` preview, not production

Run the money-path sweep (#41, #42, #47) in **test mode on the `staging` preview**, and leave production on
live keys, untouched. The `staging` preview already reads its own isolated database (Neon `astro/test`, #144),
so test bookings and subscriptions never reach production.

**Why not switch production** (the original "swap and swap back" sequence this doc first described): flipping
production to test keys and back is a second production config change right before launch, and this project
has a history of environment-misconfiguration incidents. Scoping the test credentials to the Preview
environment removes that risk.

**What the owner sets up (dashboard work):**

- Set the Stripe test keys and the Polar sandbox vars on the **Preview** environment, scoped to the `staging`
  branch (the same way the Preview `POSTGRES_URL` is scoped — #144). Do **not** overwrite the Production
  values.
- Point the test-mode Stripe webhook endpoints, and the Polar sandbox webhook, at the **staging preview URL**
  (`https://proj-astro-git-staging-…vercel.app/...`), not `showup.dev`.
- Redeploy only the `staging` preview. Production is never redeployed and never swapped back.
- The `POLAR_SANDBOX` code toggle this doc used to call for **already exists** in `src/lib/polar.ts` (since
  `6e82f254`, 2026-08-13), so no code change is needed — just set `POLAR_SANDBOX=true` on the Preview
  environment.

**Two things test mode cannot cover — handled separately:**

1. **Real Connect KYC onboarding (#40).** Test mode uses synthetic verification, so it never exercises the
   real onboarding path. Do one deliberate **live** run on production: onboard yourself as a single real
   merchant, take one real deposit, then refund it (the platform absorbs the ~34p processing fee).
2. **Email and SMS deliverability (#45, bugs #88/#89).** Resend sends for real in any mode, and the
   spam-folder bugs only reproduce with real delivery, so run #45 against a real inbox regardless of mode.

The step-by-step sections below still apply; read "production (showup.dev)" as "the `staging` preview" and
scope every env var to **Preview**, not Production.

---

## Stripe — test mode

Stripe's mode is purely determined by which API keys you use. The app already handles this correctly via environment variables.

### 1. Swap env vars in Vercel

In **Vercel Dashboard → proj-astro → Settings → Environment Variables**, update these 4 values:

| Variable | Live value | Test value |
|---|---|---|
| `STRIPE_SECRET_KEY` | `sk_live_...` | `sk_test_...` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_live_...` | `pk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | (live signing secret) | (new test webhook signing secret) |
| `STRIPE_CONNECT_WEBHOOK_SECRET` | (live signing secret) | (new test webhook signing secret) |

Get test keys from: **Stripe Dashboard → Developers → API Keys** (toggle "Test mode" ON).

### 2. Create test-mode webhook endpoints

Stripe test and live webhooks are separate. With "Test mode" toggled ON in the Stripe Dashboard:

**Platform webhook:**
- URL: `https://showup.dev/api/stripe/webhook`
- Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `payment_intent.canceled`

**Connect webhook:**
- URL: `https://showup.dev/api/stripe/connect-webhook`
- Events: `account.updated`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`, `transfer.created`, `transfer.reversed`, `transfer.updated`

Copy each endpoint's signing secret into the corresponding Vercel env var.

### 3. Redeploy

Redeploy the production deployment after changing env vars.

### Test mode behaviour

- Use card `4242 4242 4242 4242` for successful payments
- Use card `4000 0000 0000 3220` for 3D Secure testing
- Connect Express uses synthetic verification (instant, no real KYC)
- No real money moves
- Dashboard links auto-detect test mode via `sk_test_` prefix

### Switching back to live

Replace all 4 env vars with live keys and signing secrets. Redeploy.

---

## Polar — sandbox mode

Polar has a separate sandbox environment at `sandbox.polar.sh`.

### Current behaviour

```typescript
// src/lib/polar.ts
...(process.env.POLAR_SANDBOX === "true" || process.env.NODE_ENV !== "production"
  ? { server: "sandbox" } : {})
```

The client uses the Polar sandbox when `POLAR_SANDBOX=true` **or** when not running in production. So production (`NODE_ENV=production`, flag unset) uses the live API, local dev uses sandbox automatically, and a deployed Preview opts into sandbox by setting `POLAR_SANDBOX=true`.

### Enabling sandbox in a deployed environment

**No code change needed** — the `POLAR_SANDBOX` override already lives in `src/lib/polar.ts` (since `6e82f254`, 2026-08-13):

```typescript
export const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  ...(process.env.POLAR_SANDBOX === "true" || process.env.NODE_ENV !== "production"
    ? { server: "sandbox" } : {}),
})
```

Set `POLAR_SANDBOX=true` on the target environment (the `staging` Preview, per the decision above). Production leaves the flag unset and stays live.

### Polar sandbox setup steps

1. Go to **sandbox.polar.sh** and log in (separate account from production)
2. Create an organization
3. Create two products (monthly $49 + annual)
4. Generate a sandbox access token: **Settings → Developers**
5. Create a webhook:
   - URL: `https://showup.dev/api/auth/polar/webhook`
   - Copy the webhook secret

### Vercel env vars for sandbox

| Variable | Value |
|---|---|
| `POLAR_SANDBOX` | `true` |
| `POLAR_ACCESS_TOKEN` | (sandbox token from sandbox.polar.sh) |
| `POLAR_WEBHOOK_SECRET` | (sandbox webhook secret) |
| `POLAR_PRODUCT_ID_MONTHLY` | (sandbox monthly product ID) |
| `POLAR_PRODUCT_ID_ANNUAL` | (sandbox annual product ID) |

### Alternative: skip the sandbox entirely

If you would rather not set up the Polar sandbox at all, test the real Polar flow and cancel within the 14-day trial window — no charge. (No code change is involved either way; the `POLAR_SANDBOX` toggle already exists.)

### Switching back to live

Remove `POLAR_SANDBOX` env var (or set to `false`). Restore live Polar credentials. Redeploy.

---

## Recommended sequence (staging-scoped, decided 2026-11-03)

1. On the **Preview** environment, scoped to the `staging` branch, set the Stripe test keys and the Polar sandbox vars (`POLAR_SANDBOX=true` + sandbox token, webhook secret, product IDs). Leave Production on live keys.
2. Create **test-mode** Stripe webhook endpoints and a Polar sandbox webhook, all pointing at the **staging preview URL** rather than `showup.dev`.
3. Redeploy the `staging` preview only. The `POLAR_SANDBOX` toggle already exists, so no code change ships.
4. Run the money-path flows on the `staging` preview: [#41](https://github.com/hightowerr/proj-astro/issues/41) booking + deposit, [#42](https://github.com/hightowerr/proj-astro/issues/42) cancel + refund, [#47](https://github.com/hightowerr/proj-astro/issues/47) subscription lifecycle — plus the non-money flows #43, #44, #46.
5. Separately, independent of test mode: one deliberate **live** run for real Connect KYC ([#40](https://github.com/hightowerr/proj-astro/issues/40)), and email/SMS deliverability ([#45](https://github.com/hightowerr/proj-astro/issues/45)) against a real inbox.
6. When finished, remove the test vars from Preview. Production was never touched, so there is no live swap-back.

---

## Notes

- Local `.env` already has test/sandbox credentials for both Stripe and Polar
- Twilio has its own test mode (`TWILIO_TEST_MODE=true`) — SMS won't actually send
- Resend emails will send for real regardless of mode — use a test email address
