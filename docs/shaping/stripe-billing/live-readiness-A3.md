# A3 — Stripe Billing (#167) live readiness

**Date:** 2026-12-09, updated 2026-12-19. **Owner:** owner. **Status:** code merged to `master` (PR #168); **staging TCs TC1/TC2/TC3/TC5 all PASS** (2026-12-17). Pre-go-live hardening #178/#179/R9 shipped (PR #180) and #178/#179 re-verified PASS on staging (2026-12-18/19); R9 guard armed on Vercel Preview+Development. What remains before live money: live-mode Stripe setup, TC4 (one real-card charge), and retiring Polar (font fix PR #177 merged). This A3 captures only what stands between here and taking live money for subscriptions.

## 1. Background
Polar denied payment access (2026-12-02, appeal rejected), so ShowUp Pro subscriptions moved to Stripe Billing on the platform account. The code is written, verified (PASS), drift-audited and merged. Deposits are unaffected (Stripe Connect, UC-8). No merchant can subscribe until this goes live, so every expired trial is a blocked shop.

## 2. Current condition
- **Merged:** stripe-billing on `master`; Polar code/vars removed in code.
- **Staging:** `staging` branch carries the code on an isolated test Neon DB (`ep-winter-bonus`) + Test-mode keys, via git-push deploys (branch-scoped env). Build clean.
- **Test-mode setup done:** product + two **GBP** prices created, portal configured, Smart Retries 2wk→cancel, `customer.subscription.*` events added, Price-id env vars set on Preview+Development.
- **TC1/TC2/TC3/TC5 (staging) = PASS** (2026-12-17). Subscribe → active → one-live-sub guard → booking page live (TC1); portal upgrade + test-clock past-due + Smart-Retry recovery (TC2); cancel → pause → resubscribe (TC3); annual refund in 14d → canceled (TC5). DB state confirmed at each transition against the test DB.
- **Findings filed from the runs** (none block the staging result):
  - **#178 🟠 Onboarding slug collision crashes.** A duplicate shop-URL throws `Error("This shop URL is already taken")` (`src/app/app/actions.ts:64`), surfacing as a generic Next prod crash instead of a field error.
  - **#179 🟠 Dunning pause date uses the server clock.** `billing-emails.ts:161` sets `pauseDate = now + 14d` from the server clock, ignoring `outcome.currentPeriodEnd` (`:158`). Under a test clock the dunning email showed a pause date in the simulated past. Harmless in real time; wrong under time simulation and off by any clock skew.
  - **Branding: receipts/portal read "Astro", not "ShowUp".** Logged on #174 (set Public business name "ShowUp" in live).
  - **F1 (prices in USD) was a MISDIAGNOSIS.** Prices are GBP; the dashboard confirmed it. The real fault was the staging `STRIPE_SECRET_KEY` pointing at the wrong Stripe account (a sandbox), not the Test-mode platform account the prices live on. Retracted; #169/#170 and current-issues corrected.
  - **F3 🟡 Pay→live > 5s** (staging cold-start + webhook latency). End state correct; SLA quality-of-life only.

## 3. Target condition (definition of live-ready)
A real UK merchant can subscribe to ShowUp Pro in **GBP** on production, the shop goes `active`, the portal lets them change/cancel the card unaided, retries then cancel after ~2 weeks, the receipt shows the trading name/address and **no VAT number**, and no Polar code, var or DB object is relied on.

## 4. Root cause — why not live yet
| # | Gap | Root cause |
|---|-----|-----------|
| ~~R1~~ | ~~Prices in USD (F1)~~ | **RESOLVED — was a misdiagnosis.** Prices are GBP; the staging key pointed at the wrong Stripe account. Keys repointed to the Test-mode platform account; staging now shows GBP. |
| ~~R2~~ | ~~Staging TCs incomplete~~ | **DONE.** TC1/TC2/TC3/TC5 all PASS on staging (2026-12-17), test clock used for TC2. |
| R3 | No live-mode setup | Product/prices (GBP), portal, Smart Retries, `customer.subscription.*` events and the Production Price-id env vars don't exist in **live** mode yet. **Blocker.** |
| R4 | TC4 not run | **Still open after go-live.** The first live subscription (kicksnare, 2026-12-21) used a 100%-off-forever promotion code, so £0 moved: no charge, no receipt, nothing to refund. The one real-card check is still owed. |
| ~~R5~~ | ~~Polar not fully retired~~ | **DONE 2026-12-21.** All 13 Polar env entries (five names, incl. the undocumented `POLAR_SANDBOX`) removed from Production, Development, Preview and Preview (staging). The two DB objects stay until the first live renewal; tripwire filed in current-issues. |
| R6 | Cold-build fragility | `layout.tsx` imports Manrope/JetBrains from `next/font/google`; a cold production build can fail on font resolution (seen 2026-11-26). Fix in flight: self-host via `next/font/local` (**PR #177**). Merge before the go-live deploy. |
| R8 | Dunning pause date from server clock (#179) | `billing-emails.ts:161` computes `pauseDate = now + 14d` off the server clock instead of `outcome.currentPeriodEnd`. Wrong under time simulation / clock skew. Fix before go-live; not a first-sub blocker. |
| R9 | Preview env could write the production DB | CLI `vercel deploy` creates `branch=""` deployments that resolve to the **env-wide Preview** scope, whose `POSTGRES_URL` = **production**. A test/preview deploy can therefore read and write live customer data. Staging is safe only because git-push deploys get the branch-scoped `staging` env (isolated test Neon DB). Data-safety hazard, not a billing gate. |

## 5. Countermeasures (what "key to live" means, ranked)
**Done:** ~~R1 (GBP prices — were already GBP)~~, ~~R2 (staging TC1/TC2/TC3/TC5 all PASS)~~.

**Must clear before live:**
1. **R3 — live-mode setup.** Mirror the test-mode setup in live: GBP prices, portal (card update + invoice history; cancel at period end with reason, no retention; monthly→annual immediate/prorated, annual→monthly at renewal), Smart Retries 2wk→cancel, `customer.subscription.created/.updated/.deleted` on the **live** endpoint, Production env vars; confirm Production keys are `sk_live`/`pk_live` for the ShowUp platform account. Set the **Public business name to "ShowUp"** (receipts/portal currently read "Astro", #174).
2. **R4 — TC4 live.** One real-card subscribe; confirm the live screen and the receipt (trading name, contact address, **no VAT number**); refund the charge.
3. **R6 — font build (PR #177).** Merge the `next/font/local` self-host before the go-live production deploy, so a cold build can't fail on font resolution.

**Do at/after cutover, not blocking first live sub:**
4. **R5 — retire Polar.** Remove the four Polar vars from Vercel (all envs); add a tripwire to drop the two Polar DB objects after the first live renewal.
5. **R8 — pause-date fix (#179).** ✅ **VERIFIED PASS on staging** (2026-12-19). A test-clock renewal failure produced a "Payment failed" email reading "stays live until 19 February 2027" (= the subscription's `currentPeriodEnd`), not the buggy 2 January 2027 (server-now + 14d).
6. **R9 — Preview/prod-DB guard.** ✅ Guard added in **PR #180**, deployed; production build confirmed healthy. **Owner action to arm it:** set `PRODUCTION_DB_HOST=ep-little-dream-abj7u49o` on the Vercel Preview + Development scopes.
7. **#178 — onboarding slug error.** ✅ **VERIFIED PASS on staging** (2026-12-18). A taken slug (`glow-studio`) showed the inline field error "That shop URL is already taken — please choose another." with no crash; DB confirmed a clean reject.
7. **F3/SLA & #29.** A seed script (one shop, active trial, real test-mode connected account, #29) makes TC re-runs repeatable. Quality-of-life, not a gate.

## 6. Plan
| Step | Who | Status / Blocks |
|------|-----|--------|
| ~~Create GBP prices + repoint staging keys~~ | owner | ✅ done (were GBP; keys repointed) |
| ~~Run TC1/TC2/TC3/TC5 on staging~~ | owner (assisted) | ✅ all PASS 2026-12-17 |
| Merge font fix PR #177 | owner | production deploy robustness |
| Live-mode Stripe setup + Production env vars + Public name "ShowUp" | owner | TC4 |
| TC4 on production (real card, receipt, refund) | owner | go-live |
| ~~Fix #179 pause-date~~ | agent | ✅ PR #180 (merge + re-verify) |
| ~~Guard Preview/`vercel deploy` off the production DB (R9)~~ | agent | ✅ PR #180 (set `PRODUCTION_DB_HOST` to arm) |
| Remove Polar vars + DB-drop tripwire | owner | close-out |

## 7. Follow-up
#167/#174 stay OPEN until TC4 (real-card) passes live and Polar is retired. Re-open this A3 at the go-live deploy to confirm R6 (font). Staging TC evidence: `tests/TC1/` … `tests/TC5/` (step recordings). Related issues: #178 (slug crash), #179 (pause date), #177 (font self-host).
