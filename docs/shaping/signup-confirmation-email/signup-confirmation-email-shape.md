# Sign-up Confirmation Email — Shaping

**Status:** SHAPE — awaiting shape selection + `shape:approved`
**Date:** 2026-10-22
**Issue:** #101 · **Related:** #100 (resolved), #40 (merchant sign-up E2E), `docs/shaping/resend-emails/09-no-verification-gate.md`

---

## Frame

### Problem

#101 was written when the signup verification email was still a `console.log` stub. **#100 resolved that on 2026-09-17**, so the premise has moved. What is actually true today:

- **An email does fire at signup.** `auth.ts:267` sets `sendOnSignUp`, which calls `sendVerificationEmail` (`auth-emails.ts:185`) through Resend. It is immediate and time-of-day independent.
- **But it reads as a chore, not a welcome.** Subject "Verify your ShowUp email", heading "Verify your email address", body "Thanks for signing up for ShowUp. Click the button below to confirm this is your email address." A new merchant's first impression is an errand.
- **There is no verification gate** (decision record 09). The merchant lands on `/app` immediately (`sign-up-form.tsx` → `window.location.assign("/app")`). So the verify link is optional, which means the email's primary job could be welcome.
- **The welcome is a day-1 drip keyed to `shop.createdAt`.** `onboarding-drips.ts:48` "Welcome to ShowUp -- here's how to get started", selected by a UTC calendar-day diff.
- **A merchant who never creates a shop receives nothing further.** The drip query selects from `shops`, so an abandoned registration drops out of every nurture.
- **The drips have never fired in production.** `processOnboardingDrips()` runs inside `resolve-outcomes`' `finally` block, and `resolve-outcomes` carried no schedule until 2026-10-21. It now runs daily at 04:30 UTC, so the sequence is live for the first time.
- **The register flow gives no "check your inbox" signal.**

### Constraint discovered

#101's proposed direction 2 suggested giving drips their own cron "run it hourly so day-1 lands within an hour". **That is not available** — the Vercel plan caps cron frequency at once per day (see the `vercel-cron-daily-only` note and `docs/production/background-jobs.md`). No cron change can make a drip timely. The only immediate channel is the transactional signup email, which strengthens direction 1.

### Outcome

- A merchant's first email welcomes them and confirms the account, within minutes, at any hour.
- A merchant who registers and never creates a shop still receives a follow-up.
- Exactly one welcome — never a second at day 1.
- The existing 14-day trial sequence keeps working for merchants who do create a shop.

---

## Requirements (R)

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A merchant's first email after registering welcomes them and confirms the account, within minutes, at any hour. | Core goal |
| R1 | A merchant who registers and creates no shop receives at least one follow-up. | Must-have |
| R2 | The System sends one welcome only, never a second at day 1. | Must-have |
| R3 | Verification stays optional; dashboard access is not gated. | Must-have |
| R4 | The existing 14-day trial drip sequence keeps working for merchants who create a shop. | Must-have |
| R5 | The register flow signals that an email is on its way. | Nice-to-have |
| R6 | The day-1 drip lands within an hour of its trigger. | **Out** — the Vercel plan caps cron at daily |

---

## CURRENT

| Part | Mechanism |
|------|-----------|
| CUR1 | `auth.ts:267` `sendOnSignUp` → `sendVerificationEmail` → Resend. Immediate, subject "Verify your ShowUp email", verify CTA primary. |
| CUR2 | No verification gate; `sign-up-form.tsx` redirects to `/app` on success. |
| CUR3 | `onboarding-drips.ts` DRIP_SCHEDULE days 1,3,5,7,10,12,13,14 keyed to `shop.createdAt`, deduped via `messageDedup`, with `skipIf` guards. Day 1 is the welcome. |
| CUR4 | `processOnboardingDrips()` runs in `resolve-outcomes`' `finally` — daily 04:30 UTC since 2026-10-21. |

---

## Shapes (S)

### A: Reframe the signup email as the welcome

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | Rewrite `sendVerificationEmail` content in `auth-emails.ts`: subject and heading lead with welcome + "your account is ready", body leads with what they can do next and a dashboard link, verify CTA demoted to secondary. URL and TTL unchanged. | |
| A2 | Re-word the day-1 shop drip so it does not re-welcome — it becomes the "here's how to get started" nudge only. | |
| A3 | Register flow signals the email: a line on the form or a first-load dashboard note. | |

### B: A + re-anchor the whole drip sequence to `user.createdAt`

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | A1 + A2 + A3. | |
| B2 | `processOnboardingDrips` selects from `user` instead of `shops` and computes `trialDay` from `user.createdAt`; shop context becomes optional and the existing `skipIf` guards absorb a missing shop. | |

### C: A + a separate user-keyed activation track

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | A1 + A2 + A3. | |
| C2 | A short user-keyed activation track (day 1, day 3 after `user.createdAt`) that fires **only while the user has no shop**, send-once via `messageDedup`, and stops as soon as a shop exists. The shop-keyed trial sequence is untouched. | |

---

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | A merchant's first email after registering welcomes them and confirms the account, within minutes, at any hour. | Core goal | ✅ | ✅ | ✅ |
| R1 | A merchant who registers and creates no shop receives at least one follow-up. | Must-have | ❌ | ✅ | ✅ |
| R2 | The System sends one welcome only, never a second at day 1. | Must-have | ✅ | ✅ | ✅ |
| R3 | Verification stays optional; dashboard access is not gated. | Must-have | ✅ | ✅ | ✅ |
| R4 | The existing 14-day trial drip sequence keeps working for merchants who create a shop. | Must-have | ✅ | ❌ | ✅ |
| R5 | The register flow signals that an email is on its way. | Nice-to-have | ✅ | ✅ | ✅ |

**Notes:**
- A fails R1: with the drips shop-keyed, a merchant who abandons before creating a shop receives only the single signup email.
- B fails R4: re-anchoring the whole sequence to `user.createdAt` would send the trial-ending emails (days 12, 13, 14 — "Your ShowUp trial ends in 2 days") to a user who never created a shop, and would shift trial-end timing away from the shop's real trial.
- R6 is Out for every shape: no cron can run more than daily on this plan.

---

## Recommendation

**Shape C.** The signup email is the only immediate channel, so it must carry the welcome (A1). Abandoned registrations need their own short user-keyed track rather than bending the shop's trial sequence — which keeps "shop-keyed = trial nurture" and "user-keyed = activation" cleanly separated and leaves R4 intact.

---

## Side effect to decide (not caused by this slice)

Scheduling `resolve-outcomes` on 2026-10-21 made `processOnboardingDrips()` live for the first time. `trialDay` only matches days 1 to 14, so the exposure is bounded to shops created in the last 14 days — but those shops will receive their day-N drip at the next 04:30 UTC. Pre-launch that is test shops and Kicksnare. Decide whether to let it run or bound it (the `JOBS_HISTORY_FLOOR` pattern would work).

---

## Open questions (decisions owed)

1. **Shape** — C (recommended), A (minimal; accept that abandoned registrations get one email only), or B?
2. **Copy direction for the signup email** — confirm welcome-first with the verify CTA secondary, per #101 direction 1 and the no-gate decision.
3. **Drip backlog** — let the now-live drips fire for shops created in the last 14 days, or bound them first?
