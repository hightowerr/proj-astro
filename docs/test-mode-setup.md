# Test Mode Setup — Stripe & Polar

Instructions for switching production (showup.dev) to test/sandbox mode for manual E2E testing.

Related: [Launch readiness map](https://github.com/hightowerr/proj-astro/issues/39)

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
...(process.env.NODE_ENV !== "production" ? { server: "sandbox" } : {})
```

In production (`NODE_ENV=production`), this always uses the live Polar API. Locally (`NODE_ENV=development`), it uses sandbox automatically.

### Enabling sandbox in production

**Code change required** — add a `POLAR_SANDBOX` env var override to `src/lib/polar.ts`:

```typescript
export const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  ...(process.env.POLAR_SANDBOX === "true" || process.env.NODE_ENV !== "production"
    ? { server: "sandbox" } : {}),
})
```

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

### Alternative: skip the code change

If you don't want to modify `polar.ts`, you can test the real Polar flow and cancel within the 14-day trial window — no charge.

### Switching back to live

Remove `POLAR_SANDBOX` env var (or set to `false`). Restore live Polar credentials. Redeploy.

---

## Recommended sequence

1. Swap Stripe to test keys in Vercel + create test webhook endpoints
2. Make the 1-line `POLAR_SANDBOX` code change + set up Polar sandbox
3. Redeploy
4. Start [#40 — Merchant sign-up & onboarding](https://github.com/hightowerr/proj-astro/issues/40)
5. After all testing: swap everything back to live keys and redeploy

---

## Notes

- Local `.env` already has test/sandbox credentials for both Stripe and Polar
- Twilio has its own test mode (`TWILIO_TEST_MODE=true`) — SMS won't actually send
- Resend emails will send for real regardless of mode — use a test email address
