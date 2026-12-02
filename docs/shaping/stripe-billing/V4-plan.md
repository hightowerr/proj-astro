# V4 plan — remove Polar (#167)

**Implements:** UC-10 BR-10. **Shape:** A. **Depends on:** V1, V2, V3.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Decisions carried in

| # | Decision | Answer (owner, 2026-12-02) |
|---|----------|----------------------------|
| D3 | Polar | Remove the code now. Keep `polar_customer_id` and `processed_polar_events`; drop them after the first live renewal |

## Files to delete

| File | Reason |
|------|--------|
| `src/lib/polar.ts` | No caller after this slice |

## Files to modify

| File | Change |
|------|--------|
| `src/lib/auth.ts` | Remove the `polar(...)` plugin, `checkout`, `webhooks`, `getPolarWebhookSecret` and `resolveShopForWebhook` |
| `src/lib/auth-client.ts` | Remove `polarClient()` from the plugins |
| `src/lib/env.ts` | Remove the four Polar variables from the schema and their `checkEnv` guards |
| `src/lib/__tests__/env.test.ts`, `src/lib/__tests__/instrumentation.test.ts` | Remove Polar stubs and expectations |
| `src/app/app/billing/subscribe/page.tsx` | Heal: when `stripe_subscription_id` is set, retrieve the subscription, map its status, and write `active` when it maps to `active`. Pick the welcome-back variant by `stripe_customer_id` |
| `src/lib/schema.ts` | Comment on `polar_customer_id` and `processed_polar_events`: unused, drop after the first live renewal (D3) |
| `package.json`, `pnpm-lock.yaml` | Remove `@polar-sh/better-auth` and `@polar-sh/sdk` |
| `env.example` | Remove the Polar variables |
| `tests/anchored/uc-10-subscription.test.ts` | AC-105 |
| `docs/context/anchored-criteria.md` | AC-105 and AC-106 rows |

## Owner inputs after the deploy

- Remove the Polar variables from Vercel in all three environments.
- Add a tripwire to current-issues: drop the two Polar database objects after the first live renewal.
