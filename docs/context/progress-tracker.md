# Progress Tracker

Update this file whenever the current phase, active feature, or implementation state changes.

---

## Current Phase

ShowUp Pro subscriptions on Stripe Billing (#167, UC-10) — **LOOP COMPLETE on the code 2026-12-03. Clear to merge.** Polar denied payment access on 2026-12-02 for the Connect deposit feature and rejected the appeal, which blocked launch. The wave moved the subscription to Stripe Billing on the existing platform account (ADR-0003): hosted Checkout with one Billing Customer per shop and no Stripe trial, a sync that records Stripe's current state on return from Checkout and on every webhook, "You're live" with the next charge date, payment-failed / recovered / ended emails, the Billing portal from the banner and settings, a trial Upgrade link, prices read from the two Stripe Prices (£49 / £468) on the subscribe card and the landing page, and Polar removed. AC-90 to AC-112 pass; VERIFY PASS WITH FLAGS, five flags fixed, RE-VERIFY PASS; DRIFT AUDIT 10 percent shortcuts; RETRO applied. **#167 stays OPEN until the owner sets up Stripe test mode and runs TC1 to TC5 on staging, then live mode and TC4 on production.** Report: `docs/shaping/stripe-billing/verify.md`.

## Previous Phase

Manage link (#164, UC-9) — **LOOP COMPLETE on the code 2026-11-25. Clear to merge.** VERIFY and an independent RE-VERIFY both returned PASS WITH FLAGS; DRIFT AUDIT and RETRO are applied. 16 criteria (AC-73 to AC-88) exit 0 and isolate. Four flags were raised and fixed: F4 (the raw token reached `message_log`, fixed by redacting the stored copy under owner decision Option 2), F1 (three stale route mocks), and F6/F7 (neither production guard was pinned, because an ambient secret had silenced the tests that detected the defect). F2 and F3 carry as coverage flags. Drift: 14 divergences, 1 shortcut, 7 percent. **Merged and live on `showup.dev`.** TC1 then found a defect that 107 passing tests could not: a free booking got no policy version, and the manage page 404s without one, so the manage link was dead for every no-deposit booking. Fixed in `41d07de` and pinned by AC-89. **TC1 and TC2 PASS as local rehearsals.** **Remaining: all three checks on staging, TC1's refund half, and TC3's reminder SMS.** Original state: IMPLEMENTED 2026-11-21. A customer who closed the confirmation page could not cancel, so could not claim a refund before the cutoff. The confirmation email and SMS linked to the booking page, which carries no cancel control. SHAPE's spike found the issue's framing too narrow: both fixes it proposed assume a sender holds a raw manage token, yet three of the four surfaces run where none has ever existed, because a paid booking confirms from the Stripe webhook and both reminders run from cron. Every "Manage:" line in the product pointed at the booking page, the confirmation request and both reminders included. Shape B derives the token from the appointment id under `MANAGE_TOKEN_SECRET`, so every sender reproduces the same link, and keeps the row for expiry and revocation, so `validateToken` and the table do not change. The token now expires when the appointment ends. Five message surfaces and the resume route were repointed. Gates green: `pnpm check` 0 errors with the two pre-existing warnings, `pnpm test:anchored` 105/105 across 13 files, blocklist pass. AC-73 to AC-87 are in the registry. No schema change and no migration. **The owner sets `MANAGE_TOKEN_SECRET` before the deploy.**

Booking error banner (#84, UC-6) — **LOOP COMPLETE, clear to merge 2026-10-24.** Issue #84 reported that selecting a slot after a date change did not register in form state. SHAPE disproved that: `booking-form.tsx` derives the slot highlight from the same value the submit guard reads, so the two cannot disagree. The real defect was a stale error banner — nothing cleared the error when the customer did what it asked — plus a hard-coded second line that gave slot advice for payment, resume and creation failures. The September reproduction attempts all passed because `handleSubmit` clears the error before checking the slot, making the bug visible but never blocking. Shape C: derive the banner from `error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null)`, move the second line into an optional `hint` set only at the 409 conflict, and clear a stored error on slot click and date change. **V1 FAILED VERIFY on coverage**: `submitAttempted` was set and reset nowhere, so the derived message survived a date change (flow 3a, R4) and opened a fresh book-again form (BR-7) — and the V1 plan had argued for that in writing, which is why every gate passed over it. V2 closed it with one `clearSlotSelection` chokepoint at all four sites that clear the selection, and fixed two `-t` commands that were running six tests each. **VERIFY PASS WITH FLAGS 2026-10-24** (independent fresh session): 8/8 criteria at exit 0 each isolated to one test, 4/4 gates, 7/7 adversarial checks, 4/4 browser checks including TC1 against the real form, 0 behaviour deviations, 4 non-blocking flags. DRIFT AUDITED (3 evolution / 2 shortcut, 40% — the highest recorded here) and RETRO applied: invariant 36, `code-standards.md` §User-Facing Messages, pattern `criterion-must-walk-the-defect-path`, two friction signals (one LOOP, copied to the vault). Branch `fix/84-booking-error-banner` pushed 2026-10-24 as **PR #137** against master; merge remains for the owner, and #84 closes with it.

## Current Goal

**2026-11-21 — connect-direct-charges (#151): PRODUCTION-COMPLETE, CLOSED.** Merged `56b31f9` and deployed 2026-11-19. Live webhooks fixed to `www`. TC6 PASS live on `kicksnare` (onboarding, webhooks 200, real deposit, refund, statement name). Launch blocker cleared. Next launch blocker: #164 (manage link).

**2026-11-05 — connect-direct-charges (#151, launch blocker):** IMPLEMENTED V1 to V3 on `feat/151-connect-direct-charges`, not pushed. Direct charges + managed risk (UC-8, AC-56 to AC-70). **VERIFY PASS WITH FLAGS (fresh session): four gates green, AC-56 to AC-70 exit 0 and isolate, six adversarial checks hold, four discrimination mutations fail the right criteria. DRIFT AUDIT (3 EVOLUTION, 0 SHORTCUT) + RETRO applied — the six queued architecture-context updates are in place.** Still owed: staging TC1 to TC5, the cutover runbook, and TC6 live; #151 stays OPEN. The #40/#41/#150 sweep stays blocked until staging runs this branch. Reports: `docs/shaping/connect-direct-charges/verify.md`, `docs/signals/drift/connect-direct-charges-wave-1.md`.

Add error tracking (#145, launch-readiness gate 01). SHAPE complete 2026-10-30: Shape A (Sentry free tier) selected,
lightweight rigor, **shape:approved** by the owner. Sentry via the Vercel Marketplace captures unhandled
server errors (`onRequestError`) and client errors (`global-error.tsx`, `instrumentation-client.ts`), with a
DSN-guarded fail-open init that keeps `checkEnv` as the only fail-closed boot check, and a `beforeSend` scrub
that strips phone and email before any event leaves. Free tier covers pre-launch (5k errors/mo, 30-day
retention, email alerts). **IMPLEMENTED 2026-10-30** on `feat/145-error-tracking` (`@sentry/nextjs@11.10.0`):
guarded fail-open init, `onRequestError`, client capture, `global-error.tsx`, and a `beforeSend` PII scrub,
with two anchored tests (R5 fail-open, R6 scrub). Gates green (`pnpm check` 0 errors, `pnpm test:anchored`
69/69, `pnpm blocklist` pass). **VERIFY owed in a fresh session**; the live TC1–TC3 need the owner to set the
DSN on Vercel (`vercel integration add sentry`), so #145 stays OPEN until then. Shaping:
`docs/shaping/error-tracking/error-tracking-shape.md`; plan: `docs/shaping/error-tracking/V1-plan.md` (see
"As built"); verify prompt: `docs/shaping/error-tracking/verify-prompt.md`.

## Previous Goal

Rate-limit the public booking-create routes (#140, UC-7). SHAPE complete 2026-10-25, Shape A selected,
`shape:approved` by the owner, V1 implemented 2026-10-26 (PR #141). **VERIFY 2026-10-26 (independent fresh
session): PASS WITH FLAGS** — AC-47 to AC-53 all exit 0 each isolated to one test, three gates green, six
adversarial checks hold, and the discrimination check behaved exactly as predicted (reverting both routes
while keeping `rate-limit.ts` fails AC-52 and AC-53, passes AC-47 to AC-51). Five flags, all coverage or
drift, no business rule unmet: BR-4's would-block-log half and BR-7 on `bookings/create` have no criterion,
and the unset-env default of `log` is unpinned — each gap proved by a mutation that leaves all seven ACs
green, and each behaviour proved correct by probe rather than inferred. TC1 and TC2 are BLOCKED (Upstash is
REST-only, no UC-7 Bruno case exists, and the production log-only week has not started), so **#140 stays
OPEN**. DRIFT AUDITED (3 evolution / 2 shortcut, 40%) and RETRO applied 2026-10-26: invariant 37, `env-setup.md`
`RATE_LIMIT_MODE`, pattern `diff-shipped-tests-against-plan-ac-table`, LOOP friction to the vault. **V2 (test-only) implemented 2026-10-26: AC-54 and AC-55 close F1–F3; both verifier mutations now fail a
test. Re-VERIFY of the two new criteria owed in a fresh session, then #141 merges. #140 stays OPEN for
TC1/TC2.** Reports: `docs/shaping/rate-limit-booking/verify.md`, `docs/signals/drift/rate-limit-booking-wave-1.md`.

---

## Infra note — staging DB isolated (2026-10-30)

#144 resolved. The `staging` preview now reads an isolated Neon branch (`astro/test`), not production
(`astro/main`, endpoint `ep-jolly-sun-ab0x2lpf`). Fix: a branch-scoped Preview `POSTGRES_URL` for the
`staging` git branch, plus a reset of `test` from `main` to clone the 7 production shops. Proven by a
`test`-only `trimz` unblock that showed on staging but not on `www.showup.dev`. Only `staging` is isolated;
other preview branches still read production via the env-wide Preview var. See `docs/context/current-issues.md`
and the 2026-10-30 work-log entry.

---

## Completed

- **Auth Emails (resend-emails, #100)** — 9 specs, 1 code wave, 2 slices. Password reset and email verification now send through Resend instead of logging to the console. Feature loop COMPLETE (2026-09-13): VERIFY 13/13 PASS WITH FLAGS (1 flag: unused renderer `text`), Preview smoke test PASS, drift 4 evolution / 1 shortcut (20%), 1 pattern extracted (planned-divergence-in-slice-plan), 5 friction signals. Production smoke test #106 pending deploy. Shaping: `docs/shaping/resend-emails/`.
  - **Slice auth-emails** (specs 02–06): new `src/lib/auth-emails.ts` — `renderAuthEmail` (layout from the design prototypes, `em-*` classes and dark-mode styles from the Polar billing email), `sendPasswordResetEmail` and `sendVerificationEmail` (both log and continue — reset was originally spec'd to throw, but better-auth swallows the throw; corrected 2026-09-14 during PR #107 review, see spec 05 "Failure semantics"; verification is best-effort per spec 09). Both keep the console banner when `PLAYWRIGHT=true`. `auth.ts` handlers delegate. 10 unit tests (2026-09-14: `ctaUrl` now escaped in `href` + link text; test added). 2026-09-14: `advanced.backgroundTasks.handler` = `runAfterResponse` (`src/lib/background-tasks.ts`, Next `after()`, 3 tests) so email sends run after the response and `/request-password-reset` latency no longer reveals whether an account exists. Finding 4: renderer returns HTML only (tech debt closed), `isPlaywrightE2E` shared via `src/lib/e2e.ts`, link TTL constants drive both better-auth config and email copy (`expiryNote()`, +2 tests → 12 in `auth-emails.test.ts`).
  - **Slice stale-copy** (spec 07): forgot-password subtitle and success copy no longer mention the terminal.
  - **New files (2)**: `src/lib/auth-emails.ts`, `src/lib/__tests__/auth-emails.test.ts`
  - **Modified files (3)**: `src/lib/auth.ts`, `src/app/(auth)/forgot-password/page.tsx`, `src/components/auth/forgot-password-form.tsx`
  - **Deviations (3, auth-emails)**: senders build spec-exact plain text themselves and use only `html` from the renderer; two named input interfaces added; all builder inputs escaped, not just name and paragraphs.
  - **Deferred to VERIFY / human**: spec 01 (Resend domain), spec 08 (Vercel prod `EMAIL_FROM_ADDRESS`, production smoke test).

- **Deferred Connect Onboarding** — 8 specs, 3 waves. Defer Connect card until trigger fires (first no-show OR trial day >= 7). Prefill 5 Stripe KYC fields. Data-driven copy with endowment→loss→near-miss structure. Appointments banner aligned with trigger. Prompt event logging (shown + clicked). Day 3 drip replaced with value check-in. Shaping: `shaping/deferred-connect/`. IMPLEMENT COMPLETE (2026-08-15). Awaiting VERIFY.
  - **Wave 1** (foundations): Spec 01 (prefill), spec 02 (trigger data queries), spec 06 (prompt events schema + migration 0047).
  - **Wave 2** (visibility gate): Specs 03+04 combined (trigger condition + data-driven copy in connect-card.tsx).
  - **Wave 3** (alignment): Spec 05 (appointments banner), spec 07 (prompt event logging — 2 client components + API route), spec 08 (drip alignment).
  - **New files (4)**: `connect-prompt-event/route.ts`, `connect-prompt-logger.tsx`, `connect-prompt-cta.tsx`, `drizzle/0047_connect_prompt_events.sql`
  - **Modified files (7)**: `create-account/route.ts`, `dashboard/page.tsx`, `connect-card.tsx`, `appointments/page.tsx`, `onboarding-drips.ts`, `schema.ts`, `eslint.config.mjs`

- **Virtual Services (Google Meet)** — 10 specs, 2 waves. Feature loop COMPLETE (2026-08-02). Post-merge fixes (2026-08-03): (1) XSS — virtual email reminder used raw `${}` interpolation into HTML without `escapeHtml()`, all 7 values now escaped via `src/lib/html.ts`. (2) Virtual guard bypass — direct link `/book/[slug]?service=<id>` skipped `excludeVirtualIfNoCalendar` check; added `hasActiveCalendarConnection()` helper to `event-types.ts` and guard to direct-link path in `book/[slug]/page.tsx`. (3) Missing server-side validation — `createEventType` and `updateEventType` in `actions.ts` accepted `isVirtual: true` without checking calendar connection; added `hasActiveCalendarConnection` guard to both actions, returns field error on `isVirtual`. (4) INNER JOIN on nullable `eventTypeId` — `findHighRiskAppointments` and `findAppointmentsForEmailReminder` used `innerJoin(eventTypes)`, silently dropping appointments with null `eventTypeId` from all reminders; changed to `leftJoin`, `isVirtual` defaults to `false`, `serviceName` defaults to `"your appointment"`. (5) Orphaned calendar events — `createCalendarEvent` inside `db.transaction()` left Google Calendar events when subsequent DB steps failed; added compensation pattern: `orphanableCalendarEventId` hoisted outside transaction, `deleteCalendarEvent` called in catch block. (6) Slot recovery SMS ignores virtual — `acceptOffer` inline SMS was always in-person styled; added `isVirtual` lookup and 3-way SMS: virtual+paid (deposit link + "join link follows"), virtual+unpaid (Meet link), in-person (unchanged). (7) Join Call renders for cancelled virtual — `manage-booking-view.tsx` virtual call section gated only on `isVirtual`; added `appointment.status !== "cancelled"` to hide section when cancelled (cancellation block already provides correct UI). (8) Reminder SMS "Join: ." when meetLink null — single template with static "Join: " text produced "Join: ." when meetLink absent; branched into two templates (with/without Meet link), matching the booking confirmation SMS pattern. (9) Silent null meetLink — `createCalendarEvent` could return successfully without `conferenceData`, leaving `meetLink = null` for virtual bookings; added post-creation check that throws when `isVirtual && !meetLink`, caught by existing virtual error handler + orphan cleanup. (10) SMS over 160 chars — virtual confirmation (~203 chars) and reminder (~220 chars) included both Meet link and manage URL; when meetLink present, dropped manage link and tightened copy (confirmation: 115 chars, reminder: 124 chars); no-meetLink variants keep manage link. (11) Hardcoded colors — stepper buttons `bg-[#e2f0ea]`/`hover:bg-[#d0e6dc]` → `bg-al-surface-high`/`hover:bg-al-surface-highest`; calendar disconnect banner Tailwind amber scale → inline `var(--al-status-caution-*)` tokens; virtual toggle warning `text-amber-600` → `var(--al-status-caution)`. Zero forbidden tokens remain in services/. (12) Virtual test coverage — 7 new tests: `messages.test.ts` +3 (virtual SMS with meetLink, without meetLink, 160-char limit), `actions.test.ts` +4 (create virtual rejected without calendar, create virtual accepted with calendar, update to virtual rejected without calendar, non-virtual skips calendar check). 643 total tests. (13) Missing `aria-live` on join-call section — added `aria-live="polite"` to the container `<div>` so screen readers announce state transitions (early → open → past) on the 30-second timer. (14) Extra `isVirtual` query — `createAppointment` queried event types inside the transaction for `isVirtual` even though callers already had the data; added `eventTypeIsVirtual` input param, updated booking route and slot recovery to pass it, removed the in-transaction query. Wave 1: schema migration (`isVirtual` + `meetLink`, migration 0044), calendar `conferenceData` + attendee, transactional booking flow, service settings UI with OAuth gate, booking page guard + "Virtual" indicator. Wave 2: confirmation SMS, reminder SMS, reminder email, manage page "Join call" (4 states), slot recovery virtual copy + offer loop guard. DEF-1/DEF-2 found in verify (reminder cron jobs not passing virtual fields) — fixed. Drift: 12 divergences, 7 evolution / 5 shortcut (42%). 5 shortcuts: service name truncation (06), null meetLink fallback (07), manage page state polish (09 x3). Shaping: `docs/shaping/virtual-services/`.

- Shaping: requirements, 3 shapes evaluated, fit check, Shape C selected
- Spikes: RouteChrome exclusion (clean), mixed styling coexistence (safe)
- Breadboarding: full affordance tables + wiring diagram
- Slicing: 3 vertical slices with individual implementation plans
- V1: Booking layout + navigation header — implemented and verified (0 TS errors)
- V2: Page header + service card — implemented and verified (0 TS errors)
- V3: Date picker + communication preferences — implemented and verified (0 TS errors)
- Time slot grid (spec 05) — implemented and verified (0 TS errors, Playwright visual + interaction pass)
- Contact form (spec 06) — implemented and verified (0 TS errors, focus ring confirmed via Playwright computed styles). Includes date picker focus ring retrofix.
- Home screen DS conformance pass (all 5 slices) — implemented and verified (0 TS errors):
  - Slice 1: Token foundation — 6 missing tokens added to `globals.css`, `code-standards.md` radius reference updated
  - Slice 2: Icon swap — 9 lucide-react icons replaced with Material Symbols Outlined via file-local `MsIcon` helper
  - Slice 3: Card surface & elevation — radius bumped to `rounded-3xl`, bespoke shadows replaced with `--al-shadow-float`, hover-lift/scale removed, Team card restructured to white surface
  - Slice 4: Typography & color — hero title capped at `--al-display-lg` (56px), eyebrow tracking normalized to 0.2em, status pill switched to `--al-status-positive` tokens, mono font added to numeric data, dividers switched to `--al-hairline`
  - Slice 5: Buttons & accessibility — gradient CTA + `--al-shadow-cta` on primary buttons, `focus-visible:ring` on all interactive elements, hover-translate removed
- Spec #11 — Scattered hardcoded hex (Slices 6-7) — implemented and verified (0 TS errors):
  - Slice 6: Theme mapping — added `--color-al-on-secondary-container` to `@theme inline` block
  - Slice 7: Hex-to-token swap — replaced all 12 hardcoded hex class instances with Tailwind DS token utilities (`bg-al-*`, `text-al-*`). Zero hardcoded hex values remain in `atelier-dashboard.tsx`.
- Design Consistency Wave 1 (Specs #01, #03, #05, #07) — implemented and verified (0 TS errors, build passes):
  - Slice 1: Foundation — removed 3 legacy fonts (Cormorant, Bricolage, Fira Code), added JetBrains Mono via `next/font/google`, repointed `--font-mono`/`--font-display`/`--font-body` in `globals.css`, added `--al-font-mono`, added 49 missing AL tokens (typography scale, weights, tracking, spacing, layout, motion, effects, status border)
  - Slice 2: Button — replaced 5 Deep Ledger `--color-*` tokens in `outline` variant with `--al-*` equivalents. Zero `--color-` references remain in `button.tsx`.
  - Slice 3: Dashboard — migrated 5 components (`shop-overview-card`, `confirmation-status-badge`, `success-banner`, `copy-button`, `booking-management-choice`) from Deep Ledger tokens + hardcoded Tailwind dark-theme colors to AL tokens. Zero forbidden tokens remain.
- Design Consistency Wave 2 (Specs #02, #06, #08) — implemented and verified (0 TS errors, build passes):
  - Slice 1: Foundation — normalized `@layer base` font rules and utility classes from `--font-body`/`--font-display`/`--font-mono` to `--al-font`/`--al-font-mono`. Added 2 new tokens (`--al-status-negative-border`, `--al-status-caution-border`).
  - Slice 2: Dialog — replaced 5 forbidden Deep Ledger tokens in `dialog.tsx` inline styles with AL equivalents. Zero `--color-` references remain.
  - Slice 3: Booking Components — migrated 6 component files (`conflict-alert-banner`, `service-selector`, `event-type-form`, `event-type-list`, `booking-form`, `manage-booking-view`) from Deep Ledger `--color-*` tokens to AL tokens. Class swap `service-card` → `al-service-card`. Zero `--color-*` references remain except booking-form.tsx dark success block (out of scope, tracked in current-issues.md).

---

- Design Consistency Wave 3 (Spec #04) — implemented and verified (0 TS errors):
  - Slice 1: Token pre-reqs — added 3 missing tokens to `:root` (`--al-display-lg: 3.5rem`, `--al-track-eyebrow: 0.2em`, `--al-radius-3xl: 24px`). Resolved current-issues.md item #13.
  - Slice 2: Utility classes — appended 8 canonical AL utility classes to globals.css (`.al-page`, `.al-page-title`, `.al-section-title`, `.al-eyebrow`, `.al-lede`, `.al-card`, `.al-num`, `.al-mono`). Purely additive — no component migration yet.

---

- Design Consistency Wave 4 (Specs #09-#19) — Slices 1-7 implemented (0 TS errors):
  - Slice 1: Light typography pages (#14 Dashboard, #15 Services, #16 Billing, #17 Calendar) — page titles → `al-page-title`, subtitles → `al-lede`, breadcrumbs → `al-eyebrow`, amber/red Tailwind → AL status tokens, inline styles removed from calendar page. Padding aligned to canonical py-8/px-12.
  - Slice 2: Settings & detail pages (#19) — 6 files (availability, reminders, appointments/[id], customers/[id], slot-openings/[id], chat) — titles → `al-page-title`, padding → px-12 py-8, `text-muted-foreground` → `text-al-on-surface-variant`, section headings → `al-section-title`, inline styles removed from reminders page.
  - Slice 3: Profile page (#18) — Lucide icons (Mail, Calendar, User, Shield, ArrowLeft, Lock, Smartphone) → Material Symbols Outlined via file-local `MsIcon` helper. Title → `al-page-title`, container → `al-page`, cards → `al-card`, hardcoded green → AL status tokens, `text-muted-foreground` → `text-al-on-surface-variant`.
  - Slice 4: Booking page (#12) — Extracted `BookingHeader` component to eliminate 4x header duplication. All 27 inline styles → Tailwind classes. Preserved intentional wider padding (64px/px-16) for public-facing page. Empty-state card converted to Tailwind.
  - Slice 5: Appointments page (#09) — 57→1 inline styles (1 remaining is dynamic status pill). 41 hardcoded hex → 0. Root → `al-page`, eyebrows → `al-eyebrow`, title → `al-page-title`, sections → `al-section-title`, cards → `al-card`, stats → `al-mono`. RECOVERY_STATUS hex tuples → AL token references.
  - Slice 6: Customers + Conflicts pages (#10, #11) — Both page.tsx files fully converted. Inline Icon components removed, replaced with direct `material-symbols-outlined` spans. Buttons converted to Tailwind + gradient classes. Zero inline styles remain.
  - Slice 7: Payment Policy page (#13) — 35→2 inline styles (2 remaining are dynamic tier badge colors). TiersExplainerCard converted: grid → Tailwind grid, hex → AL tokens, Material Symbols inline → class-based. TIER_DEFINITIONS hex tuples → AL token references.

---

- Design Consistency Wave 4 Slice 8 (companion components):
  - customers-editorial.tsx: 88→12 inline styles (12 remaining are dynamic runtime values: tier colors, score bar widths, data-driven gradients). 82→2 hardcoded hex (bespoke avatar gradient stops with no AL token equivalent). FONT constant removed. 88 className attributes added.
  - conflicts-ledger.tsx: 67→4 inline styles (4 remaining are dynamic: severity badge colors, severity rail indicators). 54→0 hardcoded hex. FONT_FAMILY constant removed. AL utility classes leveraged: al-card, al-section-title, al-eyebrow, al-lede, al-num.

---

- Design Consistency Wave 5 (Spec #20) — Dead token cleanup. 2 slices COMPLETE (0 TS errors):
  - Slice 1: Component migrations — booking-form.tsx (4 --color-* → AL, 3 text-text-light-muted → AL), event-type-list.tsx (.status-pill → Tailwind inline classes), service-selector.tsx (.service-card-arrow hover fix).
  - Slice 2: Dead code removal — removed 48 dead Deep Ledger tokens, .dark {} block (33 lines), 15 dead utility classes (surface-*, card-glass, glow-brand, skeleton, tier-dot-*, status-pill, service-card, focus-brand, font-display/body/mono). globals.css reduced by ~215 lines. 14 tokens retained with DEFERRED comment for landing page redesign.
  - Verification fix: booking-form.tsx success block had 6 Deep Ledger Tailwind classes (bg-bg-dark-secondary/70, text-primary-light, bg-bg-dark, text-white x3) — all migrated to AL tokens. Removed --color-surface-void (zero consumers).

---

- Page layout consistency fix — all app pages now use centered `max-w-7xl` (1280px) content cap:
  - `.al-page` utility class: added `max-width: 80rem; margin-inline: auto` (globals.css)
  - App layout wrapper: added `bg-al-surface-low` for consistent background behind centered content (layout.tsx)
  - Calendar settings: normalized from `max-w-screen-xl` to `max-w-7xl`, padding to `px-12 py-8`
  - Reminders + Availability settings: normalized from Tailwind `container` to `max-w-7xl mx-auto`
  - 0 TS errors. Verified via Playwright at 1920px viewport — all pages center consistently.

- ESM compliance fix: moved `MsIcon` declaration in `src/app/profile/page.tsx` from between import statements to after all imports. 0 TS errors, 0 lint errors.
- Cancel modal a11y audit: confirmed `manage-booking-view.tsx` dialog already has `role="dialog"`, `aria-modal`, Escape handling, and focus trapping via `@radix-ui/react-dialog`. No changes needed — logged as false positive in current-issues.md.
- Icon fix in `customers-editorial.tsx`: replaced dynamic `text-[${size}px]` template literal with static size map (Tailwind JIT safe), added `aria-hidden="true"` to all icon spans. 0 TS errors, 0 lint errors.
- Icon a11y fix in `profile/page.tsx`: added `aria-hidden="true"` to `MsIcon` span so screen readers won't announce raw glyph names. 0 TS errors, 0 lint errors.

---

- **Polar Subscription** — 14 specs, 5 waves. Polar Better Auth plugin, 4-state subscription enum, webhook handler with dedup, trial initialization, `requireShopAuth()` dashboard gating, booking soft lock, paywall page, checkout interstitial, past-due banner, onboarding drip (8 emails), reconciliation, grace period emails. Shaping: `docs/shaping/polar-subscription/`. Spike resolved: `createCustomerOnSignUp: true`.
  - **Wave 1** (foundation, 2026-07-21): Spec 01 (schema migration — enum, 4 columns, dedup table, migration 0041), Spec 02 (env vars — `POLAR_ACCESS_TOKEN` + `POLAR_WEBHOOK_SECRET`), Spec 03 (server plugin — `@polar-sh/better-auth` + `@polar-sh/sdk`, 6 webhook stubs). `pnpm check` clean. 0 deviations. Awaiting VERIFY.
  - **Modified files (3):** `schema.ts`, `env.ts`, `auth.ts`
  - **New files (2):** `polar.ts`, `drizzle/0041_polar_subscription.sql`
  - **Wave 2** (webhook + trial + client, 2026-07-21): Spec 04 (client plugin — `polarClient()` in auth-client.ts), Spec 05 (webhook handler — 3 state-changing callbacks with dedup + timestamp guard + shop lookup, 3 no-op loggers), Spec 06 (trial init — `subscriptionStatus: 'trialing'` + `trialEndsAt` at shop creation). `pnpm check` clean. 0 deviations. Awaiting VERIFY.
  - **Modified files (3):** `auth-client.ts`, `auth.ts`, `queries/shops.ts`
  - **Wave 3** (gating, 2026-07-21): Spec 07 (requireShopAuth — new auth function + 24 dashboard route replacements, fail-open on DB error), Spec 08 (booking soft lock — canceled status check + "temporarily unavailable" card with terracotta clock icon), Spec 09 (paywall page — 2 variants: trial-expired/welcome-back, pricing toggle, checkout CTA via authClient), Spec 12 (onboarding drip — 8-email sequence on resolve-outcomes cron, completion gates, messageDedup). `pnpm check` clean. 0 deviations. Awaiting VERIFY.
  - **Modified files (16+):** `session.ts`, all `src/app/app/` pages + actions, `book/[slug]/page.tsx`, `resolve-outcomes/route.ts`
  - **New files (4):** `billing/subscribe/page.tsx`, `billing/subscribe/pricing-card.tsx`, `billing/subscribe/checkout-button.tsx`, `onboarding-drips.ts`
  - **Wave 3** (gating, 2026-07-21): Spec 07 (requireShopAuth — new function in session.ts, 24 dashboard routes replaced), Spec 08 (booking soft lock — canceled check + unavailable card in book/[slug]/page.tsx), Spec 09 (paywall page — 2 variants + pricing toggle + checkout CTA, 3 new files), Spec 12 (onboarding drip — 8-email function + resolve-outcomes hook). `pnpm check` clean. 0 deviations. Awaiting VERIFY.
  - **Modified files (18+):** `session.ts`, `book/[slug]/page.tsx`, `resolve-outcomes/route.ts`, + 15 dashboard route files
  - **New files (4):** `billing/subscribe/page.tsx`, `billing/subscribe/pricing-card.tsx`, `billing/subscribe/checkout-button.tsx`, `onboarding-drips.ts`
  - **Wave 4** (UX polish, 2026-07-23): Spec 10 (checkout interstitial — polling page, 2 states), Spec 11 (past-due banner — amber, customerPortal CTA), Spec 13 (reconciliation — Polar API heal). `pnpm check` clean. 0 deviations. Awaiting VERIFY.
  - **Wave 5** (emails, 2026-07-23): Spec 14 (3 deferred billing emails from webhook callbacks). `pnpm check` clean. 0 deviations. Awaiting VERIFY.
- **Homepage Redesign (D2)** — 14 specs, 2 waves. Migrate all landing page components from Deep Ledger to Atelier Light design system. Remove 14 legacy `--color-*` tokens, fix ARIA accessibility (tab pattern, radiogroup toggle, h3 heading wrappers, nested main), replace spring physics with tween, swap Lucide icons to Material Symbols, replace coral CTAs with navy gradient, update content to v2 prototype. Shaping: `docs/shaping/homepage-redesign/`.
  - **Wave 1** (foundation, 2026-07-28): Spec 01 (globals.css — removed 14 Deep Ledger tokens + DEFERRED block, added prefers-reduced-motion rule). `pnpm check` clean. 0 deviations.
  - **Wave 2** (component migration, 2026-07-28): Specs 02–13 (12 parallel slices). Token migrations, Lucide→Material Symbols, ARIA patterns, spring→tween, content updates, 2 new components (integration-bar, three-protections), 2 deleted (feature-section, float-card). Page restructured to 8-section v2 order with single `<main id="main-content">`. `pnpm check` clean. 0 deviations.
  - **Modified files (10):** `globals.css`, `site-header.tsx`, `site-footer.tsx`, `page.tsx`, `hero-section.tsx`, `how-it-works.tsx`, `features-carousel.tsx`, `phone-mockup.tsx`, `pricing-section.tsx`, `faq-section.tsx`, `cta-section.tsx`
  - **New files (2):** `integration-bar.tsx`, `three-protections.tsx`
  - **Deleted files (2):** `feature-section.tsx`, `float-card.tsx`
  - **Bugfix** (font variable scope, 2026-07-29): Manrope not rendering — `--al-font` on `:root` referenced `var(--font-manrope-raw)` which was only defined on `<body>`, making the property invalid. All text fell back to system `ui-sans-serif`. Fix: moved Next.js font variable classes from `<body>` to `<html>` in `layout.tsx`; added `--font-sans` to `@theme inline` in `globals.css`.
  - **Verify** (2026-07-28): 39/42 PASS, 0 FAIL, 2 FLAG, 1 BLOCKED. Verdict: PASS WITH FLAGS. Flags: Tailwind v4 bridge aliases (structural), unused teal keyframe (cleanup). Blocked: reduced motion emulation (source audit confirms gating).
  - **Drift audit** (2026-07-29): 6 divergences found (3 evolution, 3 shortcut). 3 shortcuts fixed in code (H2/lede text, 3 icon mappings). 3 evolutions accepted (user copy edit, user photo edit, minor wording). Effective ratio: 3 evolution / 0 shortcut.
  - **Retro** (2026-07-29): 1 pattern extracted (prototype-before-implement). 1 friction logged (spec-correction-after-implement). Loop COMPLETE.

- **Launch Truth Audit** — 6 specs, 1 wave. Remove false claims, unverifiable metrics, and vaporware from landing page + booking page. Replace with honest, directional, structurally-true copy. Feature loop COMPLETE (2026-07-20, 32/32 PASS). 0 evolution / 0 shortcuts. Shaping: `docs/shaping/launch-truth-audit/`.
  - **Wave 1** (all parallel): Spec 01 (hero social proof → future framing), Spec 02 (carousel Marketing Tools → Slot Recovery + SlotRecoveryScreen mockup), Spec 03 (float cards → directional: "Higher"/"Fewer"/"Minutes"/"Lost revenue"), Spec 04 (CTA subhead "500+" removed, "Automated actions", "SU-2194", "Upsell" pill removed), Spec 05 (FAQ onboarding claim → capability framing), Spec 06 (BookingNav → brand mark only, nav links + auth CTAs + hamburger removed)
  - **Modified files (6):** `hero-section.tsx`, `features-carousel.tsx`, `page.tsx`, `cta-section.tsx`, `faq-section.tsx`, `booking-nav.tsx`

- **Configurable Durations** — 7 specs, 3 waves. Decouple service duration from calendar grid cadence, raise max 240→480, replace dropdown/radio with number inputs + custom stepper + grid cadence hint. Feature loop COMPLETE (2026-07-18, 45/45 PASS). 2 evolution / 0 shortcuts. Shaping: `docs/shaping/configurable-durations/`. Verification: `docs/shaping/configurable-durations/shape/wave-all-verify.md`.
  - **Wave 1** (foundation): Spec 01 (MAX 240→480), Spec 02 (floor check replaces grid-multiple), Spec 05 (DB CHECK constraint + migration 0040) — sequential
  - **Wave 2** (UI + tests): Spec 03 (editor number input + stepper), Spec 04 (onboarding number input + stepper), Spec 06 (10 validation tests) — parallel
  - **Wave 3** (polish): Spec 07 (grid cadence guidance hint) — single slice
  - **Modified files (5):** `constants.ts`, `actions.ts`, `schema.ts`, `service-editor-form.tsx`, `add-service-step.tsx`
  - **New files (2):** `drizzle/0040_duration_max_constraint.sql`, `duration-validation.test.ts`

- **Dispute Visibility** — 7 specs, 3 waves. Webhook handlers for `charge.dispute.created`/`updated`/`closed`, merchant notification email (Resend), payment card `disputed` modifier (gavel icon, `--al-error-soft`). ConnectedView expectation copy. Feature loop COMPLETE (2026-07-17, 41/41 PASS). 4 evolution / 0 shortcuts. Shaping: `docs/shaping/dispute-visibility/`. Verification: `docs/shaping/dispute-visibility/shape/wave-1/wave-1-verify.md`. Ops: register 3 dispute events on Connect webhook in Stripe Dashboard.
  - **Wave 1**: spec 01 (ConnectedView copy) + spec 02 (`dispute.created` handler) — parallel
  - **Wave 2**: spec 03 (lifecycle handlers) + spec 04 (notification email) + spec 05 (payment card modifier) — sequential for route.ts, parallel for payment-card.tsx
  - **Wave 3**: spec 06 (10 webhook tests) + spec 07 (7 payment card tests) — parallel
  - **Modified files (5):** `stripe-connect-card.tsx`, `connect-webhook/route.ts`, `connect-webhook/route.test.ts`, `payment-card.tsx`, `payment-card.test.ts`

- **Payouts Not Surfaced** — 3 specs, 1 wave. Surface live `payoutsEnabled` from Stripe API on Connect settings page. Feature loop COMPLETE (2026-07-16, 14/14 PASS). 0 evolution / 0 shortcuts. Shaping: `docs/shaping/payouts-not-surfaced/`. Verification: `docs/shaping/payouts-not-surfaced/shape/wave-1/wave-1-verify.md`.
  - **Wave 1**: P1 (server-side `stripe.accounts.retrieve()` + prop), P2 (conditional status row), P3 (info box when `payoutsEnabled=false`) — sequential (linear chain)
  - **Modified files (2):** `src/app/app/settings/stripe-connect/page.tsx`, `src/components/settings/stripe-connect-card.tsx`

- **No Minimum Deposit Floor** — 4 specs, 2 waves. Platform minimum deposit floor (£1 / 100p). Dual enforcement: clamp `finalDepositCents` in `createAppointment()` before policy snapshot + belt-and-suspenders in `derivePaymentRequirement()`. No schema changes, no UI changes. `PLATFORM_MINIMUM_DEPOSIT_CENTS = 100` exported from `tier-pricing.ts`. Zero-amount deposits (`topDepositWaived`) bypass floor. Loop COMPLETE (2026-07-07, 16 PASS / 0 FAIL / 0 BLOCKED). 1 evolution / 0 shortcut. **Verification report**: `docs/shaping/no-minimum/shape/wave-all-verify.md`.
  - **Wave 1**: spec 01 (floor constant + derive clamp) + spec 04 (tripwire docs) — sequential (same file)
  - **Wave 2**: spec 02 (appointment clamp) + spec 03 (9 floor unit tests) — parallel
  - **Modified files (2):** `src/lib/tier-pricing.ts`, `src/lib/queries/appointments.ts`
  - **Modified test file (1):** `src/lib/__tests__/tier-pricing.test.ts` (9 new tests, 22 total passing)

- **Rebrand "Astro" → "ShowUp"** — Wave 1 IMPLEMENTED (2026-07-13). 25 replacements across 13 files. 3 deviations (all EVOLUTION — additional occurrences found by post-sweep grep not in original specs): `page.tsx` (2 feature card descriptions), `shop-details-step.tsx` (demo URL `astro.com/book/` → `showup.dev/book/`), `features-carousel.tsx` (`astro.app/book` → `showup.dev/book`). `pnpm check` clean. Awaiting VERIFY (Phase 3). Wave 2: P3-app-copy, P3-email-rebrand (+ typography fix), P4-internal-docs.
  - **Wave 1**: P0-metadata, P1×4, P2×2 (7 specs) + 3 new-find fixes — single sweep
  - **Modified files (13):** `layout.tsx`, `site-header.tsx`, `auth-brand-bar.tsx`, `booking-nav.tsx`, `site-footer.tsx`, `sign-in-button.tsx`, `hero-section.tsx`, `faq-section.tsx`, `how-it-works.tsx`, `features-carousel.tsx`, `pricing-section.tsx`, `page.tsx`, `shop-details-step.tsx`

- **Kicksnare Migration** — 2 specs, 1 wave. Query fallback for pre-migration `depositSkipped = null` records. Dashboard shows correct Tier 2 amber card; appointments page shows correct unprotected count. No schema changes, no backfill. Self-expiring when Kicksnare completes Connect. Loop COMPLETE (2026-07-07, 10 PASS / 0 FAIL / 0 BLOCKED). 0 evolution / 0 shortcut. **Verification report**: `docs/shaping/ks-migration/shape/wave-1/wave-1-verify.md`.
  - **Wave 1**: spec 01 (dashboard query fallback) + spec 02 (appointments query fallback) — parallel
  - **Modified files (2):** `src/app/app/dashboard/page.tsx`, `src/app/app/appointments/page.tsx`

- **Re-engagement Email Copy Fix** — 4 specs, 1 wave. Loop COMPLETE (2026-07-05). Copy-only: 4 string replacements in `connect-reengagement/route.ts`. Verify: 7 PASS / 4 FAIL (all pre-existing typography gaps, not regressions). Drift: 0 evolution / 0 shortcut. 4 pre-existing typography issues logged to current-issues.md. **Verification report**: `docs/shaping/Re-engagement-email/shape/wave-1/wave-1-verify.md`.

- **Stripe Connect** — 17 specs, 4 waves, 13 slices. All implemented (0 TS errors). Verified (72 PASS / 2 FAIL LOW). Loop COMPLETE.

- **Refund State** — 10 specs, 3 waves. Modifier approach: `refunded?: boolean` prop on `FeeBreakdown`, derived from `financialOutcome === "refunded"`. 3 variants (connect+refunded, waived+refunded, legacy+refunded). All visually verified via Playwright. Seed script: `pnpm seed:payments` (8 scenarios covering all 5 fee states + refund modifier). Loop COMPLETE (31 PASS / 3 FAIL test infra / 0 BLOCKED).
  - **Wave 1 (Foundations):** Derive refunded flag, FeeBreakdown prop, legacy refund fallback
  - **Wave 2 (Core rendering):** Refunded display ("Returned" italic, £0.00), waived+refunded edge case, prop threading
  - **Wave 3 (Polish + tests):** Helper text icon swap (north_east→undo), 11 logic tests (determineFeeState + derivation)
  - **New files (2):** `payment-card.test.ts`, `scripts/seed-payment-scenarios.ts`
  - **Modified files (2):** `payment-card.tsx`, `package.json`
  - Shaping: 9 requirements, shape A (Express + destination charges), 3 spikes resolved, 13 slices
  - **Wave 1 (Foundation):** Schema (3 columns on `shops`: `stripeAccountId`, `stripeOnboardingStatus` enum, `stripeAccountCreatedAt`; pgEnum; partial unique index), migration (`drizzle/0035_stripe_connect_columns.sql`), currency USD→GBP (3 locations), env `STRIPE_CONNECT_WEBHOOK_SECRET` (optional)
  - **Wave 2 (API + Core Logic):** 3 account lifecycle APIs (create-account POST, status GET, dashboard GET) at `/api/settings/stripe-connect/*`. Connect webhook at `/api/stripe/connect-webhook` (separate signing secret, dedup via `processedStripeEvents`, handles `account.updated`). Destination charges (`transfer_data.destination` + `application_fee_amount: 50` + `on_behalf_of` on PaymentIntents; fee waived ≤50p). Booking guard (`paymentsEnabled` dynamic from `shop.stripeOnboardingStatus === "complete"` in 3 places in `book/[slug]/page.tsx`)
  - **Wave 3 (UI + Dependent):** Settings page (5-state client component: start→redirect 1700ms→pending progress indicator→verifying auto-poll→connected celebrate). Refresh link API (re-creates expired Account Links). Refund reverse (`reverse_transfer: true` + `refund_application_fee: true`). Dashboard connect card (4-state: Tier 1 navy, Tier 2 amber with booking count, Tier 2b pending, connected; gated behind `hasServices AND hasAvailability` queries). Payment card (5-state: connect ledger/waived/legacy/skipped/policy on appointment detail)
  - **Wave 4 (Polish):** Nav "Payments" link with 8px amber indicator dot (gated, passed via layout→nav props). Re-engagement email cron (`connect-reengagement`, advisory lock 482181, 24–48h window, `messageDedup` tracking, inline HTML via Resend)
  - **New files (10):** `create-account/route.ts`, `status/route.ts`, `dashboard/route.ts`, `refresh/route.ts`, `connect-webhook/route.ts`, `stripe-connect/page.tsx`, `stripe-connect-card.tsx`, `connect-card.tsx`, `payment-card.tsx`, `connect-reengagement/route.ts`
  - **Modified files (9):** `schema.ts`, `env.ts`, `appointments.ts`, `booking-form.tsx`, `book/[slug]/page.tsx`, `stripe-refund.ts`, `dashboard/page.tsx`, `app-nav.tsx`, `layout.tsx`
  - **Context files updated:** `architecture-context.md` (webhook, cron, env), `progress-tracker.md`, `feature-loop-contract.md`, `work-log.md`

---

- **Webhook Transfer Awareness** — 10 specs, 3 waves. Backend-only observability (no UI). Loop COMPLETE (30 PASS / 0 FAIL / 3 BLOCKED on deployment). 7 evolutions / 0 shortcuts (0%).
  - **Wave 1 (Foundations):** `resolveTransferContext()` helper (src/lib/stripe-utils.ts), `applicationFeeAmountCents` in payments.metadata, `console.warn` for unhandled platform webhook events
  - **Wave 2 (Handlers + tests):** `transfer.created` + `transfer.failed` handlers in connect-webhook, 16 unit tests (stripe-utils + appointments-metadata)
  - **Wave 3 (Safety nets):** `console.warn` for unhandled connect-webhook events, 7 handler integration tests, ops checklist for Stripe Dashboard
  - **New files (4):** `stripe-utils.ts`, `stripe-utils.test.ts`, `appointments-metadata.test.ts`, `connect-webhook/route.test.ts`
  - **Modified files (3):** `connect-webhook/route.ts` (+transfer handlers, +unhandled else), `webhook/route.ts` (+unhandled else), `appointments.ts` (+`buildConnectPaymentMetadata()` extraction)
  - **Spec 07 (ops):** BLOCKED on deployment — register `transfer.created` in Stripe Dashboard after deploy

- **In-Flight Payments — Transfer Event Rethink** — 6 specs (14-19), 3 waves. Backend-only. IMPLEMENT COMPLETE — awaiting VERIFY.
  - **Wave 5 (Cleanup + docs):** Removed `transfer.failed` dead code (18 lines handler + 80 lines tests). Updated spec 03 to PRIMARY detection framing.
  - **Wave 6 (Handlers):** Added `transfer.reversed` handler (console.error + MANUAL_REVIEW_REQUIRED) and `transfer.updated` handler (console.warn, informational) to connect-webhook.
  - **Wave 7 (Tests):** 6 new tests (3 per handler: happy path, unresolvable context, dedup). 19 total tests in file, all passing.
  - **Modified files (2):** `connect-webhook/route.ts`, `connect-webhook/route.test.ts`
  - **Modified docs (2):** `03-detection-guard.md`, `inflight-payments-shape.md`
  - **Ops required:** Register `transfer.reversed` and `transfer.updated` on Connect webhook endpoint in Stripe Dashboard

---

- **Auto-Poll Fallback** — Loop COMPLETE (2026-07-16, ALL PASS). 5 specs, 1 wave. `"still-verifying"` View state added at poll exhaustion (attempt 13). Static progress dot (no animation), muted info box with prototype-aligned tokens. `console.info` telemetry. 0 evolution / 0 shortcuts. Single file: `stripe-connect-card.tsx` (+71 lines). Verification: `docs/shaping/auto-poll-fallback/shape/wave-1-verify.md`.

---

## In Progress

- **money-display (#240, UC-8) — LOOP COMPLETE on the code 2026-12-30** on `feat/240-money-display`. Every amount goes through `src/lib/money.ts` with its record's currency; one GBP default; AC-147 guards `src/` with seven self-tested rules. VERIFY FAIL (live £ toast on the Conflicts page, guard blind spots) → FIX → RE-VERIFY PASS WITH FLAGS. Monthly dashboard totals per payment currency (D5 kept). Open: owner merge; TC9 on staging; R3 (empty code previews £, accepted); R4 database test of the grouping (#250); the Pro price displays' own formatter (current-issues).

- **payment-sync (#241, UC-8) — LOOP COMPLETE on the code 2026-12-29** on `feat/241-payment-sync` (invariant 45). Owed: owner merge; staging pre-flight, TC7, TC8. Follow-ups #246, #247. A paid booking no longer depends on the webhook: one sync module serves the webhook, a return check, a daily sweep, the dashboard sweep and Reconcile; the page says "paid" only once ShowUp has booked. AC-132 to AC-140 pass; VERIFY and RE-VERIFY passed.

- **job-leases (#236, UC-2) — LOOP COMPLETE on the code 2026-12-24**, branch `feat/236-job-leases`. Eleven cron jobs run under a `job_leases` row claimed in the cron factory (invariant 44), replacing session advisory locks that stuck on pooled connections. AC-125 to AC-131; VERIFY and RE-VERIFY passed with flags; DRIFT AUDIT 36 percent shortcuts, all fixed or parked under #239. Owed: owner merge; TC5 on production.

- **free-booking-scoring (#230, UC-11) — LOOP COMPLETE on the code 2026-12-23**, branch `feat/230-free-booking-scoring`. Free appointments are no evidence (V1); resolved visits count (V2). One rule in `src/lib/scoring-evidence.ts` (invariant 43). AC-113 to AC-124; VERIFY and RE-VERIFY passed with flags, F1 to F3 fixed, F4 → #233. Merged 2026-12-23 (PR #234). **TC1 to TC3 PASS on staging 2026-12-23; #230 closed.** Follow-ups: #232, #233, detail 2 and detail 4 in current-issues.

- **Stripe Connect** — Loop COMPLETE. All 23 drift shortcuts fixed. Post-loop design review surfaced 15 issues (current-issues.md) and 3 roadmap items.
- **Refund State** — Loop COMPLETE. 10 specs, 3 waves. Modifier approach — `refunded: boolean` on FeeBreakdown, no 6th FeeState. Visually verified via Playwright (seed data: `pnpm seed:payments`). 4 evolutions / 1 shortcut (20%).
- **MCC Hardcoded Fix** — Feature loop COMPLETE. 10 PASS / 0 FAIL / 0 BLOCKED. 2 evolution / 0 shortcut (0%). Backend-only (no UI). Shaping: `docs/shaping/MCC-hardcoded/`. Verification: `docs/shaping/MCC-hardcoded/shape/wave-all-verify.md`.
  - **Wave 1**: spec 01 (mcc-mapping module) — `src/lib/mcc-mapping.ts` (new)
  - **Wave 2**: spec 02 (route integration) — `create-account/route.ts` (1 import + 1 line), spec 03 (schema guard test) — `src/lib/mcc-mapping.test.ts` (new, 6 tests)
  - **Wave 3**: spec 04 (post-deploy audit script) — `scripts/audit-mcc.ts` (new). Run `npx tsx scripts/audit-mcc.ts` after deploying to production.
- **Connect Guard** — Feature loop COMPLETE. 19 PASS / 0 FAIL / 0 BLOCKED. 1 evolution / 0 shortcut (0%). Backend-only (no UI). Shaping: `docs/shaping/connect-guard/`. Verification: `docs/shaping/connect-guard/wave-all-verify.md`.
  - **Wave 1**: P0 (query gap — `stripeOnboardingStatus` + `name` added to `findLatestOpenOffer`), F2 (SMS branching on `paymentRequired`), T1 (tripwire comment on `appointments.ts`)
  - **Wave 2**: F1 (money routing — `paymentsEnabled` derived from Connect status), F3 (standard SMS via `sendBookingConfirmationSMS` for free bookings)

---

## Next Up

Production is live. Error tracking (#145, gate 01) is shaped and shape:approved; IMPLEMENT is blocked on owner
provisioning (`vercel integration add sentry`). After it lands, from the launch-readiness artifact:

1. **Settle test mode** — Stripe test keys and the Polar sandbox (`docs/test-mode-setup.md`), or live keys and
   real refunds. Owner decision; it gates the sweep.
2. **Launch-readiness sweep** (#39, #40 to #47) against the `staging` preview, now that #144 isolated it — the
   long pole; finds what blocks the first paying merchant and feeds the following SHAPE.
3. **Legal pages** — `/privacy` and `/terms` 404 on every production footer (gate 04). Small; can run in
   parallel. The Sentry sub-processor belongs in the privacy policy.
4. **Code health** — the 0048 migration snapshot (blocks the next schema change) plus the three failing unit
   tests (messages, connect-webhook, twilio inbound). Chore-sized.
5. **Customer-facing bugs** — #90 (pay-again error context), #56 (slug auto-generate), #88/#89 (calendar
   invite / confirmation email landing in spam).
6. **Demo findings (2026-11-06)** — hero image blank on a second machine (remote Unsplash dependency) and
   deposit configurable before Connect with a silent skip, both in current-issues Medium. Onboarding steps for
   Calendar and Connect, plus a shop address for customer messages, recorded in roadmap Parked.

**Done since this list was recommended:** rate limit on public write routes shipped as UC-7 (#140, closed
2026-10-29); staging DB isolation (#144) resolved 2026-10-30.

Carried, independent of the next wave: #122 TC2 to TC4 (cron production verification over a nightly cycle);
UC-5 (#101) VERIFY in a fresh session (prompt written to `docs/shaping/signup-confirmation-email/`).

---

## Open Questions

_(none — BookingNav session question dissolved by launch truth audit spec 06; nav link anchor question dissolved by BookingNav link removal)_

---

## Architecture Decisions

- **Shape C selected:** Booking-specific layout (`src/app/book/layout.tsx`) isolates changes from shared `SiteHeader`. Components restyled in-place, not extracted.
- **RouteChrome exclusion:** Add `"/book"` to `APP_ROUTE_PREFIXES` — one-line change.
- **Home screen DS conformance:** Option A (single-file sweep) chosen. All 12 specs resolved across 7 slices over `atelier-dashboard.tsx` + `globals.css`.
- **Stripe Connect:** Express accounts with destination charges. Separate Connect webhook endpoint (different signing secret). Prompt timing gated behind `eventTypes.findFirst()` + `shopHours.findFirst()` (no new column — `shopHours` auto-seeded on creation, real gate is `hasServices`). Re-engagement email uses `messageDedup` table for send-once constraint (no new column on shops).

---

## Session Notes

Shaping documents: `docs/shaping/booking-page/`
- `booking-page-reskin-shape.md` — main shaping doc (R, shapes, fit check, breadboard)
- `booking-page-reskin-slices.md` — slice definitions + sliced breadboard
- `v1-plan.md`, `v2-plan.md`, `v3-plan.md` — individual slice implementation plans
- `spike-routechrome-exclusion.md`, `spike-mixed-styling.md` — spike reports

Home screen DS conformance: `docs/shaping/home-screen-update/shapes/`
- `home-screen-ds-conformance.md` — main shape doc
- `home-screen-ds-conformance-slices.md` — 5 slices
- `plan-slice-1-token-foundation.md` through `plan-slice-5-buttons-a11y.md`
- `spike-token-gap.md`, `spike-lucide-scope.md`, `spike-material-symbols-pattern.md`

Spec #11 — Hex-to-token: `docs/shaping/home-screen-update/shapes/`
- `hex-to-token-shape.md` — shape doc (Shape A selected)
- `hex-to-token-slices.md` — 2 slices
- `plan-slice-6-theme-mapping.md`, `plan-slice-7-hex-swap.md`
- `spike-theme-mapping-gap.md`, `spike-hex-scope-beyond-dashboard.md`

Design Consistency Wave 1: `docs/shaping/design-consistency/feature-spec/shape/`
- `design-consistency-wave1-shape.md` — main shape doc (spikes resolved, shape confirmed)
- `design-consistency-wave1-slices.md` — 3 slices
- `slice-1-foundation-plan.md`, `slice-2-button-plan.md`, `slice-3-dashboard-plan.md`
- `spike-unmapped-tokens.md`, `spike-font-blast-radius.md`, `spike-tailwind-theme-mapping.md`

Design Consistency Wave 2: `docs/shaping/design-consistency/feature-spec/shape/wave-2/`
- `design-consistency-wave2-shape.md` — main shape doc (3 spikes resolved, shape confirmed)
- `design-consistency-wave2-slices.md` — 3 slices (Foundation, Dialog, Booking Components)
- `slice-1-foundation-plan.md`, `slice-2-dialog-plan.md`, `slice-3-booking-plan.md`
- `spike-font-rules.md`, `spike-dialog-tokens.md`, `spike-booking-components.md`

Stripe Connect: `docs/shaping/stripe-connect/`
- 17 specs (01–17) + `_build-order.md` — implementation specs with design enrichment
- `design/` — 7 design briefs + interactive HTML mocks (.dc.html) + screenshots
- `shape/stripe-connect-shape.md` — shaping doc (9 R's, 17 parts, fit check)
- `shape/stripe-connect-slices.md` — 13 slices across 4 waves
- `shape/spike-availability-gate.md`, `spike-email-pattern.md`, `spike-payments-enabled.md`

Refund State: `docs/shaping/refund-state/`
- 10 specs (01–10) + `BUILD-ORDER.md` — dependency graph + phased build order
- `DESIGN-BRIEF.md` — design details from interactive prototype
- `Appointment Fee Breakdown.html` — interactive design prototype (tab switcher for all variants)
- `shape/refund-state-shape.md` — shaping doc (9 R's, single shape, fit check)
- `shape/refund-state-slices.md` — 3 waves, critical path, implementation notes
- `shape/wave-{1,2,3}/` — per-wave slice plans with acceptance criteria
- `shape/wave-all-verify.md` — verification report (31 PASS / 3 FAIL / 0 BLOCKED)
