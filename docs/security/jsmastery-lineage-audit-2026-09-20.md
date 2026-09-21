# ShowUp audit — against the JavaScript Mastery lineage

**Date:** 2026-09-20 · **Scope:** trust boundaries, payment state, auth scope, secrets, data fetching, starter-kit residue, version pins · **Status:** advisory; no code edited.
**Comparison source:** the five JSM React Native courses ingested into the second-brain wiki 2026-09-19/20 (NFT 2021–22, JobIt 2023, Aura Apr 2024, Uber clone Aug 2024, Full Course 2026) plus the JSM engineering-process sources already mapped onto ShowUp on 2026-09-19 (nine-skill workflow, scaling ladder, deliberate staleness). The lineage's recurring mistakes: client writes payment state; client carries and server trusts the user id; secrets in the bundle; BaaS with open permissions; hand-rolled fetch hooks without cache/cancel; version drift mid-build; "deploy" over-promised; debug leftovers shipped; sponsor tools carried in the stack unused.

## Verdict

ShowUp's core boundaries are the ones the lineage never reaches: payment state is webhook-only, tenant scope is derived from the session, secrets stay server-side, Postgres sits behind one server. **Three findings are real and cheap to fix — two are unauthenticated email-sending routes reachable in production.** The rest are starter-kit residue and hardening.

## A. Where ShowUp already beats the lineage (confirmations)

| Lineage mistake | ShowUp rule | Evidence |
|---|---|---|
| Client writes `payment_status: 'paid'` after a PaymentSheet confirm (Uber clone) | `paid` is written only inside `api/stripe/webhook` and `connect-webhook`, after `constructEvent` signature verification and an `event.id` insert for dedup | `webhook/route.ts:184,201,215`; `connect-webhook/route.ts:32,55` |
| Amount trusted from the client | `bookings/create` derives `depositAmountCents` from the event type in the DB; the Zod request schema carries no amount | `bookings/create/route.ts:23,159` |
| Client-supplied user id trusted (Uber) | Every authenticated route resolves the shop from `session.user.id` (`requireShopAuth` → `shops.ownerUserId`); no route accepts `shopId` from the request; per-row reads add `eq(appointments.shopId, shop.id)` | `lib/session.ts:57`; `appointments/[id]/confirm/route.ts:28` |
| Client ↔ database with open permissions (Aura) | Drizzle + Postgres reachable only from server code; 18 server-component pages load data server-side | — |
| Secret in the bundle (JobIt) | Only four `NEXT_PUBLIC_*` names exist: app URL, Stripe publishable key, two Playwright flags. The Playwright flag on the client changes UI only; the server decides separately | `env.example`; `booking-form.tsx:82`; `lib/stripe.ts:5` |
| Session in a hand-rolled context that sign-in forgot to write (Aura) | Better Auth owns the session; `requireAuth` / `requireShopAuth` are the only readers; subscription state written by Polar webhooks with a secret | `lib/auth.ts:290–456` |
| Third-party auth on free tier + quickstart, no data ownership (Uber/2026) | Better Auth self-hosted on own Postgres — the option van Zyl's source argued for and the lineage never took | `package.json` |
| Payment SDK on a caret range (Tailwind 3.3.2 breakage, NativeWind v2→v4 mid-course) | `stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`, `date-fns` pinned exact | `package.json` |
| "Deploy" over-promised | Vercel staging → production with recorded verification per PR (#59, #92, #99 in `git log`) | — |
| Per-key env failure takes the whole app down | `env.ts` validates per-feature slices so a missing key degrades one feature (#99); production throws on missing webhook secrets | `lib/env.ts:143–160, 291–302` |

## B. Findings

### B1 — Unauthenticated email-sending routes reachable in production (fix now)

`GET /api/test-email?to=<any>` and `GET /api/test-template?to=<any>` send real Resend emails to any address with **no session check and no `NODE_ENV` guard** (`test-email/route.ts:9–66`, `test-template/route.ts:5–74`). `src/proxy.ts` matches only `/app`, `/profile`, `/dev`, `/chat`, so `/api/test-*` is open. This is an open relay from the production sender domain plus Resend quota/cost abuse — the lineage's "tutorial helper shipped to prod" class. Neither route is listed in `current-issues.md`.

**Fix (≤ 10 lines):** delete both routes, or gate with `requireAuth()` *and* `process.env.NODE_ENV !== "production"` (return 404 otherwise). Prefer delete — `bruno/TC6 Email failure` and `verify:sms` already cover the infrastructure check.

### B2 — `/api/diagnostics` discloses configuration to anyone

`GET /api/diagnostics` returns booleans for `POSTGRES_URL`, `BETTER_AUTH_SECRET`, `GOOGLE_CLIENT_SECRET`, `OPENROUTER_API_KEY`, blob storage, and probes `/api/auth/session` — with no auth (`diagnostics/route.ts:37–126`). Low severity (presence, not values), but it is a free reconnaissance map. `POST /api/diagnostic` (11 lines) is a no-op echo — dead.

**Fix:** gate behind `requireAuth()` + `INTERNAL_SECRET` header, or delete both; if kept for readiness, reduce to `{ ok: true }`.

### B3 — Stripe mock switch has no production guard

`stripeIsMocked()` returns true when `STRIPE_MOCKED=true` or `PLAYWRIGHT=true` **regardless of `NODE_ENV`** (`lib/stripe.ts:5–9`); `lib/e2e.ts:12` gets this right (`&& NODE_ENV !== "production"`) but `stripe.ts` keeps "its own guard" without it. One mis-set Vercel env var and every deposit is silently mocked while bookings proceed. `checkEnv()` does not reject these flags in production.

**Fix (3 lines):** add `process.env.NODE_ENV !== "production"` to `stripeIsMocked`; in `checkEnv`, throw in production if `STRIPE_MOCKED` or `PLAYWRIGHT` is set. Same for `twilio.ts`'s guard.

### B4 — Starter-kit residue contradicting the product docs

- `/chat` page + `POST /api/chat` (OpenRouter via `ai`, `@ai-sdk/react`, `@openrouter/ai-sdk-provider`, `react-markdown`) survive from `agentic-coding-starter-kit`. `project-overview.md` non-goal #6 says "In-app chat or messaging — SMS and email are the communication channels." The route is auth-gated, so the exposure is cost: any trialing shop can spend OpenRouter credit — exactly the token-pricing risk the Kicksnare stress test flagged. `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENAI_EMBEDDING_MODEL` exist in `env.example` for this alone.
- `components/ui/github-stars.tsx` — imported nowhere.
- `/dev` page (`DevHubPage`) — proxied to signed-in users; confirm it is intended in production or gate on `NODE_ENV`.

**Fix:** delete chat (page, route, three deps, three env vars, the `docs/context/env-setup.md` lines), delete `github-stars.tsx`. Lineage lesson: the sponsor's tool stack outlives the tutorial; in a starter kit it outlives the starter.

### B5 — Debug logging on the booking hot path

`bookings/create/route.ts:39–44` `console.warn("[booking-create] env debug", …)` prints env flags on **every** public booking create; `lib/stripe.ts:11–17` logs on every Stripe call under Playwright. Not a leak (no secret values) but it is the lineage's "left the console.log in" and it lands in production Vercel logs on the highest-volume public route.

**Fix:** delete the booking-create block; keep the Stripe one behind `isPlaywrightE2E`.

### B6 — Public write routes without rate limiting (hardening, not urgent)

`POST /api/bookings/create`, `/api/manage/[token]/*`, `/api/availability`, `/api/search` are unauthenticated by design. Rate limiting exists for `connect-prompt-event` and Better Auth, not for booking create — which triggers SMS (Twilio cost) and email per call. Tutorials never rate-limit public endpoints; a production booking page must. Upstash Redis is already a dependency.

**Fix:** a per-IP + per-phone limiter on `bookings/create` via `@upstash/ratelimit` (sliding window); log-only for one week before enforcing.

### B7 — Caret ranges on the auth and ORM layer

`better-auth ^1.4.18`, `@polar-sh/better-auth ^1.8.4`, `drizzle-orm ^0.44.7`, `next ^16.1.6` float; the payment SDKs are pinned. Better Auth 1.x and the Polar plugin both ship breaking minors; the lineage's NativeWind/Tailwind breakages came from exactly this shape. `pnpm-lock.yaml` protects until the next `pnpm update`.

**Fix:** pin `better-auth` and `@polar-sh/better-auth` exact, or add a one-line policy to `code-standards.md`: "auth, payments and ORM are pinned exact; everything else caret". No renovate-style tooling needed.

## C. Lineage items checked — nothing to do

- **Data fetching in client components:** seven `"use client"` components fetch in `useEffect` (`booking-form` 5 calls, `stripe-connect-card` 3, `manage-booking-view` 3). All are single-screen, user-driven flows with no shared cache need — the `useFetch` shape fits here as it did for Carlton V3. Not worth a query library; revisit only if two components start reading the same endpoint.
- **Auth gate placement:** `src/proxy.ts` matcher + `requireShopAuth` at the top of every protected page/route is the Next.js equivalent of the lineage's `(app)/_layout` gate — correct.
- **Immutable identifiers / deploy pipeline:** Vercel project linked, crons in `vercel.json`, staging verification recorded per PR.
- **Idempotency on webhooks:** `event.id` inserted before processing on both Stripe webhooks; `resolve-outcomes` job is re-runnable.
- **Mobile:** none. If ShowUp ever gets a mobile client, the Carlton V3 audit's B1–B4 apply and the Stripe PaymentSheet flow from the Uber clone is the client recipe *with* the webhook rule above.

## D. Suggested order

1. B1 (delete test routes) and B3 (production guard on the mock switch) — one PR, ~20 lines, no product change.
2. B4 chat removal — one PR; closes a non-goal and three env vars.
3. B2, B5 — fold into either PR.
4. B6 rate limiting — its own shaped slice (needs a limit policy and a Bruno case).
5. B7 — a line in `code-standards.md` and a `package.json` edit.
