# Feature Loop Contract

## Goal
**free-booking-scoring (#230, UC-11), go-live bug — SHAPE complete 2026-12-23, gate `shape:approved` the same day. V1 and V2 IMPLEMENTED, VERIFIED, RE-VERIFIED, DRIFT AUDITED and RETRO the same day. LOOP COMPLETE on the code; clear to merge.** In a shop that takes no payment, every booked appointment that ends resolves as a void, and scoring counts every void as a no-show penalty: one attended free visit takes a customer from 50 to 10, risk tier. Shape B: one evidence rule module that the scoring aggregate, the outcome job and the dashboard Connect count all call. One slice (V1), AC-113 to AC-119. Owner decisions 2026-12-23: free appointment ends neutral (D1); the Connect card counts true no-shows only, option A, after a mental-models run (D2); amber trigger on unprotected bookings is #232. D3 (a cancellation is never a card no-show) is approved with the gate. Docs: `docs/shaping/free-booking-scoring/`.

**legal-pages (#175), go-live gate 04 — LOOP COMPLETE on the code 2026-12-06, OPEN pending owner go-live.** `/terms`, `/privacy` and `/contact` 404; no terms at sign-up; no privacy notice on the booking page. Gates approved 2026-12-05 after the gate review. TRIGGER 2026-12-05, wave base `984707d`. IMPLEMENTED 2026-12-05 (V1 to V3, one wave): AC-LP-01 to 13 pass, static build confirmed, 6 structural deviations, 0 behaviour. **VERIFY 2026-12-06 `5a11d24` PASS** (fresh session, archive export): 13/13 criteria, 8/8 discrimination, adversarial build-fail on the guard confirmed. **DRIFT AUDIT 2026-12-06**: 6 divergences, all EVOLUTION, 0 SHORTCUT. **RETRO 2026-12-06** done. **Ready for the Owner to merge `feat/legal-pages`.** Content files stay `status: draft` until the owner's review (D1), so #175 stays OPEN until go-live: fill placeholders, ICO registration, review, then flip both files to `status: published` (I3 → #174 step 0). Docs: `docs/shaping/legal-pages/` (`verify.md`; drift at `docs/signals/drift/legal-pages-wave-all.md`).

**Next wave, SHAPE complete 2026-12-02: stripe-billing (#167, UC-10), launch blocker.** Polar denied payment
access, so ShowUp Pro moves to Stripe Billing. Shape A, slices V0 to V4 in `docs/shaping/stripe-billing/`.
All five gates read `shape:pending`. TRIGGER sets the wave base. manage-link (#164) staging checks still carry.

Let a customer reach the cancel control from the confirmation email and SMS (#164, launch-readiness gate 03),
at any time before the appointment, with manage tokens still hashed at rest. The owner ruled on 2026-11-13
that #164 blocks launch. SHAPE complete 2026-11-21, Shape B recommended, spec-anchored rigor.
**Decisions D1 to D4 are owed, so the slice does not proceed.**

Previous goal — Stripe Connect direct charges (#151, UC-8): COMPLETE. Merged 2026-11-19 (`56b31f9`), TC6 PASS
live on `kicksnare`, #151 closed 2026-11-21. Error tracking (#145) closed 2026-11-01.

UC-5 (merchant welcome and activation, #101, PR #135) — the VERIFY owed in a fresh session ran 2026-10-25:
**PASS WITH FLAGS** (AC-33 to AC-38 exit 0, three gates green, six adversarial checks pass, welcome move
discriminated against pre-slice source). Production TC1/TC2 BLOCKED, so **#101 stays OPEN** until the owner
confirms them on production. Report: `docs/shaping/signup-confirmation-email/verify.md`.

## Current state
- Feature: free-booking-scoring (#230, UC-11). Free appointments stop counting as voids and no-shows.
- Rigor: spec-anchored. Reason: the tier sets deposit amounts and payment mode, which is payment state.
- Surface: fullstack. Two jobs and one dashboard query change; the Connect card component does not.
- Loop copy: v2.3 (CLAUDE.md names v2.2; the vault holds v2.5). Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/`.
- Waves: 2. Wave 1 = V1, wave 2 = V2 (added 2026-12-23). Critical path V1 → V2.
- Wave base: `28c5c59` (`feat/230-free-booking-scoring`, the SHAPE commit, at TRIGGER on 2026-12-23). Every Verify line and guard diffs from this base. SHAPE branched from `master` at `ecc021f`.
- Phase: **LOOP COMPLETE on the code 2026-12-23. Clear to merge.** RE-VERIFY at `7a54350` PASS WITH FLAGS: 12/12 criteria, 4/4 gates, 10/10 mutations; F1 to F3 closed. DRIFT AUDIT ruled F4 (no criterion pins the two Connect call sites) a follow-up: #233. RETRO applied invariant 43, the Tier Scoring flow, feature 7, one new pattern, one promotion (guard-by-construction), four friction signals (one LOOP, copied upstream) and heuristics H6, H7. **#230 stays OPEN until the owner merges and runs TC1 to TC3 on staging.**
- Branch: `feat/230-free-booking-scoring`, worked in the worktree `../proj-astro-230`. The shared checkout stays on `master`.
- Brief: docs/shaping/free-booking-scoring/feature-brief.md · Spike: spike.md · Shape: shape/free-booking-scoring-shape.md (B selected) · Slices: shape/free-booking-scoring-slices.md · Plan: shape/wave-1/V1-plan.md
- Use case: docs/use-cases/UC-11-merchant-reads-a-tier-built-from-evidence.md (BR-1 to BR-8, AC-113 to AC-119, TC1, TC2)
- Use cases in scope: UC-11.
- Owner inputs owed: none for the code. TC1 and TC2 need a staging run after deploy.

### Previous wave state (free-booking-scoring replaced it 2026-12-23)
- Feature: stripe-billing (#167, UC-10). ShowUp Pro subscriptions move from Polar to Stripe Billing. Launch blocker.
- Rigor: spec-anchored. Reason: subscription state gates bookings, which is payment state.
- Surface: fullstack. Checkout and portal are Stripe-hosted; the app changes a webhook, server actions, the processing page, the pricing cards and the dashboard.
- Loop copy: v2.3. Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/`.
- Waves: 4. Wave 1 = V0, wave 2 = V1, wave 3 = V2 + V3, wave 4 = V4. Critical path V0 → V1 → V2 → V4.
- Wave base: `ba088d4` (`feat/167-stripe-billing`, the last SHAPE commit, at TRIGGER on 2026-12-03). Every Verify line and guard diffs from this base.
- Phase: **LOOP COMPLETE on the code 2026-12-03. Clear to merge.** VERIFY PASS WITH FLAGS (`a237ce7`), flags F1 to F5 fixed (`a6a6f69`), RE-VERIFY PASS (`e1de0c7`), DRIFT AUDIT (20 divergences, 2 SHORTCUT, 10 percent) and RETRO applied. **#167 stays OPEN until the owner sets up Stripe test mode and runs TC1 to TC5 on staging, then TC4 on production.**
- Branch: `feat/167-stripe-billing`, worked in the worktree `../proj-astro-167`. The shared checkout stays on `master`.
- Brief: docs/shaping/stripe-billing/feature-brief.md · Spike: spike.md · Shape: stripe-billing-shape.md (A selected) · Slices: stripe-billing-slices.md · Plans: V0-plan.md to V4-plan.md
- Use case: docs/use-cases/UC-10-merchant-subscribes.md (BR-1 to BR-15, AC-90 to AC-112, TC1 to TC5) · ADR: docs/adr/0003-stripe-billing-over-merchant-of-record.md
- Owner inputs owed: Stripe test-mode setup before the V1 demo (Product, Prices, webhook events) and before the V2 demo (portal, retries, receipts). See the shape doc, Owner setup.

### Previous wave state (stripe-billing replaced it 2026-12-03)
- Feature: manage-link (#164 customers cannot cancel from the confirmation email or SMS).
- Rigor: spec-anchored. Reason: a manage token is a bearer credential, which the Project Profile lists as
  `auth`, and the link opens the refund path, which is payment state.
- Surface: backend. The manage page already exists, so this wave changes issuance and message templates.
- Loop copy: v2.3 re-copied from the second-brain vault 2026-09-24 (jumps from v2). Check with `python3 scripts/loop-copies.py` in the vault.
- Loop upstream: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/` — RETRO copies friction with root cause LOOP there as `proj-astro--<topic>.md`.
- Wave: 1 of 1
- Wave base: `e6f0559` (`master`, equal to `origin/master` at TRIGGER on 2026-11-21).
- Phase: **LOOP COMPLETE on the code 2026-11-25. DRIFT AUDIT and RETRO applied. Clear to merge.**
  DRIFT AUDIT: 14 divergences, 13 EVOLUTION and 1 SHORTCUT, a 7 percent shortcut share. The one
  shortcut (P6, an ignored `bookingUrl` parameter) is logged as a follow-up. Two SPEC EVOLUTION edits
  reset the gate, and the owner re-approved the same day. RETRO applied all three queued architecture
  updates (invariant 40, the `MANAGE_TOKEN_SECRET` env row and note, the resume-route breadboard row),
  extracted 2 patterns, recorded 3 reuses, promoted 3 patterns to skills, and copied 2 LOOP friction
  signals upstream. **Merged `0f37335`, pushed, live on `showup.dev`.**
  TC1 then found a defect that 107 passing tests could not: `createAppointment` created a policy version
  only for paid bookings, and the manage page 404s without one, so every free booking's manage link was
  dead on arrival. Fixed in `41d07de`, pinned by **AC-89**. **TC1 and TC2 both PASS as local rehearsals** —
  book, real email, link, page, cancel; and a phone with no session reaching the cancel control.
  **Remaining: TC1 to TC3 on staging; TC1's refund half, which needs a usable test-mode connected account;
  and TC3's reminder SMS, which needs `TWILIO_TEST_MODE` off.**
- Earlier phase: **RE-VERIFIED 2026-11-24 (independent fresh session) at `9e6a9cc`: PASS WITH FLAGS.** 16 of 16 criteria (AC-73 to AC-88) exit 0 and isolate, three gates green
  (`pnpm check` 0 errors, `pnpm test:anchored` 106/106 across 13 files, `BASE=e6f0559 pnpm blocklist` pass),
  and the branch matches the `master` baseline (804/806 against 786/789, the two shared failures pre-exist).
  F4 CLOSED: neutering `redactManageTokens` turns exactly AC-88 red. F1 CLOSED: the three named route tests
  pass. F5's code is correct, but its evidence is not — neither guard's predicate is pinned by any test
  (new flags F6, F7; **both fixed 2026-11-25, with the discrimination shown**). F2 and F3 carry. DRIFT AUDIT and RETRO owed. **#164 stays OPEN until the owner runs
  TC1 to TC3 on staging.** Report: `docs/shaping/manage-link/verify.md` (RE-VERIFY section).
- Earlier phase: IMPLEMENTED 2026-11-21 on `feat/164-manage-link`. Gates green:
  `pnpm check` 0 errors (2 pre-existing warnings), `pnpm test:anchored` 105/105 across 13 files,
  `BASE=e6f0559 pnpm blocklist` pass. Eight structural deviations, all recorded on the plan. No behaviour
  deviation, so the gate stands. The owner sets `MANAGE_TOKEN_SECRET` before the deploy.
- Brief: docs/shaping/manage-link/feature-brief.md
- A3: docs/shaping/manage-link/a3-manage-link.md
- Spike: docs/shaping/manage-link/spike.md (findings S1 to S10)
- Shaping: docs/shaping/manage-link/manage-link-shape.md (CURRENT, shapes A to D; **B selected**)
- Use case: docs/use-cases/UC-9-manage-link.md (BR-1 to BR-9, AC-73 to AC-87, TC1 to TC3)
- Plan: docs/shaping/manage-link/V1-plan.md (+ the IMPLEMENT deviation table)
- Verify prompt: docs/shaping/manage-link/verify-prompt.md (fresh session; AC-73 to AC-87, eight adversarial checks, five discrimination mutations)
- Branch: feat/164-manage-link (cut from master at `e6f0559`)

### Previous wave state (manage-link replaced it 2026-11-21)
- Feature: booking-error-banner (#84 slot selection state not updating after date change). Spec-anchored,
  frontend. Merged as PR #137; criteria isolation as PR #138.
- Phase: **V2 RE-VERIFIED 2026-10-27 (fresh session): PASS WITH FLAGS. All of AC-47 to AC-55 exit 0, three gates green (anchored 65/65), six adversarial checks hold; both V2 mutations now fail a test (F1–F3 closed, AC-54/AC-55 discriminate). Only F4/F5 cosmetic EVOLUTION remain. Clear to merge on the code; TC1/TC2 still BLOCKED, so #140 stays OPEN until the owner confirms them.** V1 was VERIFY PASS WITH FLAGS; DRIFT AUDIT + RETRO applied.
  - **TC1 artifact built 2026-10-27**: `bruno/TC1 Rate limit booking/` — six numbered `bookings/create` POSTs, 01–05 assert not-429, 06 asserts 429 + `Retry-After`. Cost-free by design (disposable shop + past slot + six distinct phones to isolate the per-IP 5/min cap from the per-phone 3/hour cap; `smsOptIn`/`emailOptIn` false). **TC1 PASS 2026-10-29** on the staging preview (`08c325b`, `RATE_LIMIT_MODE=enforce` scoped to Preview/`staging`): 01–05 → 400, 06 → 429 + `Retry-After`, no sends. Evidence posted on #140. **TC2 redefined 2026-10-29 (owner)**: no customers yet, so the log-only week observes nothing. Production set to `RATE_LIMIT_MODE=enforce` and redeployed 2026-10-29. Production check PASS (01–05 → 400, 06 → 429 + `retry-after: 53`). **UC-7 PRODUCTION-COMPLETE; #140 CLOSED 2026-10-29.** Follow-ups: #143 (would-block re-check after first real bookings), #144 (staging preview reads the production DB). New finding: the staging preview reads the production DB (current-issues.md).
- Feature: rate-limit-booking (#140, JSM audit B6). Rigor: spec-anchored (public money-spending route). Surface: backend.
- Spike: no separate file — findings S1 to S6 recorded in the shaping doc (two booking-create routes, the house fail-open limiter precedent, `@upstash/ratelimit` not installed).
- Shaping: docs/shaping/rate-limit-booking/rate-limit-booking-shape.md (CURRENT, shapes A/B/C; A selected)
- Use case: docs/use-cases/UC-7-rate-limit-booking.md (AC-47 to AC-53)
- Plan: docs/shaping/rate-limit-booking/V1-plan.md
- Verify prompt: docs/shaping/rate-limit-booking/verify-prompt.md (fresh session; AC-47 to AC-53, discrimination by reverting the routes — NOT git stash)
- Verify report: docs/shaping/rate-limit-booking/verify.md (V1 PASS WITH FLAGS + V2 re-verify PASS WITH FLAGS appended 2026-10-27; F1/F2/F3 now closed by AC-54/AC-55, both discriminating under check-7 mutations; only F4/F5 cosmetic EVOLUTION remain; TC1/TC2 BLOCKED)
- Branch: feat/140-rate-limit-booking (cut from master)
- Previous loop: booking error banner (UC-6, #84) — merged PR #137; criteria-isolation PR #138; loop records PR #139. All on master.
- Spike: no separate file. The investigation is recorded as findings S1 to S6 in the shaping doc, because it
  read one component and disproved the issue's stated cause rather than opening a new question.
- Shaping: docs/shaping/booking-error-banner/booking-error-banner-shape.md (CURRENT, shapes A, B, C; C selected)
- Use case: docs/use-cases/UC-6-booking-error-banner.md (AC-39 to AC-46)
- Plans: docs/shaping/booking-error-banner/V1-plan.md, V2-plan.md
- Verify prompt: docs/shaping/booking-error-banner/verify-prompt.md (fresh session; AC-39 to AC-46, six adversarial checks, TC1 to TC3 in a browser). Its discrimination method reverts by ref (`git checkout <ref> -- <path>`); the original `git stash` instruction was wrong on a committed fix and was corrected in b98930b.
- V1 verify report: docs/shaping/booking-error-banner/verify.md (FAIL on coverage)
- Drift: docs/signals/drift/booking-error-banner-wave-1.md (40% shortcuts — the highest this project has recorded)
- Criteria registry: docs/context/anchored-criteria.md (UC-6 rows added; UC-1 backfill still owed)
- Branch: fix/84-booking-error-banner merged as **PR #137**; criteria-isolation merged as **PR #138**. Loop records on `chore/loop-records-oct-2026`.
- Previous loop: cron-execution (#118) and its four follow-on slices, LIVE on master and production 2026-10-21. History in the timeline below.

## Gates

| Slice | Gate |
|-------|------|
| free-booking-scoring V2 (#230) | **`shape:approved` 2026-12-23 (owner, in session: "fix it")** — UC-11 A1, A4; BR-9, BR-10; AC-120 to AC-123. Added after V1 IMPLEMENT found that resolved visits never count |
| free-booking-scoring V1 (#230) | **`shape:approved` 2026-12-23 (owner, in session), re-approving BR-11, AC-124 and the "No payment taken" label.** History: reset to `shape:pending` by DRIFT AUDIT 2026-12-23 for the BR-11 / AC-124 SPEC EVOLUTION (VERIFY F2, owner chose "fix in #230"). History: `shape:approved` 2026-12-23 (owner, in session), D3 included** — UC-11 main, A1, A2; AC-113 to AC-119; D3 approved with this gate |
| legal-pages V1 (#175) | **`shape:approved` 2026-12-05 (owner, in session, after the mental-models gate review)** — terms and privacy pages; AC-LP-01 to AC-LP-06 |
| legal-pages V2 (#175) | **`shape:approved` 2026-12-05 (owner, in session, after the mental-models gate review)** — contact page and support address; AC-LP-07 to AC-LP-09 |
| legal-pages V3 (#175) | **`shape:approved` 2026-12-05 (owner, in session, after the mental-models gate review)** — consent points; AC-LP-10, AC-LP-11 |
| stripe-billing V0 (#167) | **`shape:approved` 2026-12-03 (owner, in session)** — snapshot repair, prerequisite to V1 |
| stripe-billing V1 (#167) | **`shape:approved` 2026-12-03 (owner, in session)** — UC-10 main, 1c, 2a, 2b, 3a, 4a to 4d, 4h, 4i; AC-90 to AC-98, AC-107 to AC-112 |
| stripe-billing V2 (#167) | **`shape:approved` 2026-12-03 (owner, in session)** — UC-10 1b, 4e to 4g; AC-99 to AC-102 |
| stripe-billing V3 (#167) | **`shape:approved` 2026-12-03 (owner, in session)** — UC-10 1a; AC-103, AC-104 |
| stripe-billing V4 (#167) | **`shape:approved` 2026-12-03 (owner, in session); re-approved the same day for the AC-106 SPEC EVOLUTION (#167 VERIFY F5)** — UC-10 BR-10; AC-105, AC-106 |
| manage-link V1 (#164) | **`shape:approved` 2026-11-25 (owner, in session), re-approving the two SPEC EVOLUTION edits that DRIFT AUDIT raised.** History: reset to `shape:pending` by DRIFT AUDIT 2026-11-25. `shape:approved` 2026-11-21 (owner, in session); D1 to D4 answered; IMPLEMENT ran and VERIFY plus RE-VERIFY passed. Two SPEC EVOLUTION divergences now need the owner to re-approve UC-9: flow 2d now reads "claims no dedup key" in place of "releases the dedup key", and AC-88 joins the criteria table. Neither changes shipped behaviour. Re-approved, so the wave may close. |

### Key SHAPE finding (manage-link, #164)

The issue offers two fixes, and both rest on an assumption the spike disproves. Handing the raw token to the
sender covers one path of four. A paid booking sends its confirmation from the Stripe webhook, and both
reminders run from cron, so three of the four surfaces run where no raw token has ever existed (S3 to S5).
Token issuance is single-use and caller-bound, while the messages that carry a link are recurring and
caller-independent. A durable fix therefore derives the token from the appointment id, so any sender can
produce the link at any time and nothing raw is stored.

Second finding: every "Manage:" line in the product points at the booking page, not only the confirmation.
The confirmation-request SMS and both reminders repeat the same promise (S5).

### Key SHAPE finding (booking-error-banner, #84 — previous wave)

The issue's stated cause is wrong. `booking-form.tsx:1241` derives the slot highlight from the same state the
submit guard reads (`selectedSlot === slot.startsAt`), so the visual and the form state cannot disagree. The
reported screen is a stale banner: the slot button (`:1244`) and the date input (`:1196`) clear no error, and
the banner hard-codes "Please select a different time slot and try again." outside `{error.message}` (`:1449`),
so all twelve `setError` sites inherit slot advice. `handleSubmit` clears the error before checking the slot
(`:777`), so a second confirmation always succeeds — which is why four Playwright variants could not reproduce it.

## Wave plan
| Wave | Slices | Status |
|------|--------|--------|
| 1 | manage-link V1 (#164, AC-73 to AC-88). One slice: derived token issuance, the resume route, and five message surfaces. Every part touches the same link, and no part demos alone. | **RE-VERIFIED 2026-11-24 (fresh session): PASS WITH FLAGS.** 16 criteria pass and isolate, three gates green, no regression against `master`. F1 and F4 CLOSED; **F6 and F7 CLOSED 2026-11-25** — both guards are now pinned, and three mutations each turn the new test red, including the wholesale `6b9cdad` revert that previously stayed green. F2 and F3 carry as coverage flags. Clear to merge on the code. DRIFT AUDIT + RETRO owed. TC1 to TC3 BLOCKED. |
| 1 | booking-error-banner V1 (AC-39 to AC-44). One slice: every part touches the same component and the same banner, and no part demos alone. | IMPLEMENTED 2026-10-22. VERIFIED FAIL 2026-10-23 — all six criteria and all three gates pass, flow 3a and R4 unmet. D4 answered. |
| 1 | booking-error-banner V2 (AC-45, AC-46). One `clearSlotSelection` chokepoint, so no site clears the selection without forgetting the attempt. | VERIFIED PASS WITH FLAGS 2026-10-24 (fresh session) across AC-39 to AC-46 + DRIFT AUDITED + RETRO applied 2026-10-23. Clear to merge (V1 + V2 together). |
| 1 | cron-execution V1 transport (AC-16 to AC-23), then V2 schedule (AC-24). Sequential: V2 is pointless until V1 lands. | VERIFIED PASS WITH FLAGS + DRIFT AUDITED + RETRO applied. LIVE on production 2026-10-21. |
| 1 | V1 save outcome (AC-1 to AC-11), then V2 live row check (AC-12 to AC-15). Sequential: same files. | VERIFIED PASS + DRIFT AUDITED + RETRO applied. Merged as PR #117. Staging TC1–TC6 remain. |

## Backlog
- Waves remaining: 0. booking-error-banner V1 implemented 2026-10-22 (VERIFIED FAIL 2026-10-23); V2 implemented, drift audited and RETRO'd 2026-10-23; VERIFIED PASS WITH FLAGS 2026-10-24 across AC-39 to AC-46.
- **error-tracking V1 (#145): VERIFIED 2026-11-01 (fresh session): PASS WITH FLAGS.** All three gates
  exit 0 (`pnpm check` 2 pre-existing warnings, `pnpm test:anchored` 69/69, `BASE=origin/master pnpm
  blocklist` pass). Checks 4 to 7 hold; both discrimination mutations (DSN guard removed; `redact`
  neutered) fail a test. Check 8 build tolerance upgraded to PASS — `next build` with DSN and auth token
  empty exits 0 and prerenders 58/58. Client capture scrubbed too (`instrumentation-client.ts` and
  `global-error.tsx`). Four flags, none a behaviour defect: TC1–TC3 BLOCKED on the DSN (F1), scrub wiring
  unpinned (F2), string-only `request.data` (F3), build probe mutates the tree (F4). Report:
  `docs/shaping/error-tracking/verify.md`.
- **error-tracking R6 scrub fix (#145) — RE-VERIFIED 2026-11-01 (fresh session): PASS WITH FLAGS.** Running
  TC1 (#147) against the live Sentry project found the scrub missed personal data in a console
  breadcrumb's `data` (and left a source-context artifact). Owner chose to fix: `deepRedact` added to
  `src/lib/error-scrub.ts` (recurses `breadcrumbs[].data` + object `request.data`), plus a fifth anchored
  test. An independent re-verifier re-ran the three gates (check 0 errors, anchored 70/70, blocklist pass)
  and checks 4 to 7; the new discrimination holds — neutering `deepRedact` fails the fifth test, so the
  test walks the deep recursion. F3 (string-only `request.data`) is now CLOSED. Build tolerance carries
  from `52ac798` (build inputs byte-identical). Clear to merge on the code. Report:
  `docs/shaping/error-tracking/verify.md` (RE-VERIFY section).
- **error-tracking TC1 re-run + TC2 + TC3 EXECUTED 2026-11-01 — all PASS** (owner, assisted). TC1 (#147)
  re-ran PASS against the owner's real email and phone (title, exception value and breadcrumb data all
  scrubbed, zero raw PII). TC2 (client, #148) PASS — a throwaway `"use client"` page threw on render,
  `error.tsx` captured it through the client `beforeSend` scrub (platform `javascript`). TC3 (email alert,
  #149) PASS — the new issue fired the alert rule to the owner inbox. `vercel env ls` confirms
  `NEXT_PUBLIC_SENTRY_DSN` on Production, Preview and Development (server init falls back to it from
  `SENTRY_DSN ?? NEXT_PUBLIC_SENTRY_DSN`), so F1 is resolved. Throwaway triggers were env-injected,
  uncommitted and deleted.
- **error-tracking DRIFT AUDIT + RETRO COMPLETE 2026-11-01.** DRIFT AUDIT: 5 divergences (D1 inlined init /
  no config files; D2 `instrumentation.test.ts` untouched; D3 v11 API reconciliation; D4 2→5 anchored tests;
  D5 R6 scrub narrower than "no PII", leaked `breadcrumbs[].data`, caught by TC1, fixed via `deepRedact`,
  re-verified). 4 EVOLUTION, 1 SHORTCUT (D5) — **shortcuts 20%**, under the 50% threshold. RETRO applied both
  queued architecture updates (`env-setup.md` Sentry vars; `architecture-context.md` invariant 38), added
  pattern `pin-the-guarantee-not-the-fields`, and logged friction `field-list-scrub-under-covers-no-pii`
  (root cause LOOP, copied to the vault). Hub 72 lines, under the 150 budget — no prune. Drift doc:
  `docs/signals/drift/error-tracking-wave-1.md`.
- **error-tracking MERGED to master 2026-11-01** as `45151bc` (`--no-ff` merge of `feat/145-error-tracking`,
  7 commits, pushed to `origin/master`). All loop phases are complete (SHAPE → IMPLEMENT → VERIFY →
  RE-VERIFY → TCs → DRIFT AUDIT → RETRO → MERGE). **#145 CLOSED on GitHub 2026-11-01.** An optional
  production-error smoke was not run — the DSN is confirmed set and the code path is proven, so it is not
  needed. Shaping: `error-tracking-shape.md`; plan: `V1-plan.md`.
- **LOOP COMPLETE — connect-direct-charges (#151): merged + deployed 2026-11-19 (`56b31f9`); TC6 PASS live 2026-11-20/21 on `kicksnare`; #151 CLOSED 2026-11-21.** History: shape:approved 2026-11-05 (owner). IMPLEMENTED V1 to V3 2026-11-05. VERIFY PASS WITH FLAGS + DRIFT AUDIT + RETRO applied 2026-11-05 (fresh session). #151 stays OPEN pending staging TC1 to TC6 and the cutover runbook.** Rigor: spec-anchored.
  Confirmed live launch blocker: new-merchant Connect onboarding 500s under the direct-charges + managed-risk platform
  setup. Owner settled 2026-11-05: R2 re-onboard and keep old refunds; R4 must-have; R8 single staging-proven cutover;
  full dashboard. Spike done: the v1 `controller` shape on the installed SDK avoids Accounts v2 and an SDK upgrade.
  Probe P0 confirmed it on the #151 platform. Direct charges also move `payment_intent.*` to the Connect endpoint and require the account on
  every PaymentIntent and refund call. The merchant now pays Stripe's fee.
  D5 (fee shift) and D6 (external refund) accepted. The fit check passes.
  Shaping: `docs/shaping/connect-direct-charges/` (shape, spike, V1 to V3 plans). Use case: UC-8 (AC-56 to AC-70, draft).
  Registry rows are added at IMPLEMENT. Verify prompt: `docs/shaping/connect-direct-charges/verify-prompt.md`. Wave base: `9b37f0b`. Verify report: `docs/shaping/connect-direct-charges/verify.md`. Drift: `docs/signals/drift/connect-direct-charges-wave-1.md`. **V4 2026-11-06 (F2 fix, BR-10, AC-71): RE-VERIFIED PASS WITH FLAGS (fresh session, `e75b72b`). F2 closed.** **Staging TC1 to TC5 PASS 2026-11-12 (#152 to #156 closed).** **Next (owner): run the cutover runbook — staging subscribe + TC1 to TC5, production read-only shop list, live subscribe, reset confirmed shops, merge + deploy, TC6 live. Then close #151.**
- **#150 (staging test env): stood up, but the #40/#41/#150 money sweep is BLOCKED on #151.** 9 staging-scoped
  env vars set; staging deployed manually (`vercel deploy --force` + `vercel alias set` — only `master`
  auto-deploys here). Runbook + gotchas (SSO bypass param, Turbopack stale-cache, alias) live in #150.
  **#147/#148/#149 (error-tracking TCs) CLOSED — all passed.**
- **The test-filter defect is fixed**: the describe block carries no AC identifier, and all eight commands
  were checked to report `1 passed | 7 skipped`. **The same defect was live in UC-1 and is now fixed** —
  `(AC-1 to AC-7)`, `(AC-8 to AC-11)` and `(AC-12 to AC-15)` meant AC-1, AC-7, AC-8, AC-11, AC-12 and AC-15
  did not isolate. Fixed 2026-10-24 on `chore/anchored-criteria-isolation`: suite names stripped, all 15
  commands verified empirically, and the invariant is now held by
  `tests/anchored/criteria-isolation.test.ts`, which was shown to fail when the defect is reintroduced.
  A sweep confirmed UC-2 to UC-6 were never affected.
- **Cron effort LIVE on master and production as of 2026-10-21.**
- **LIVE** — all eleven background jobs scheduled (daily, 02:00–05:00 UTC) and deployed. Four slices, each independently VERIFIED, DRIFT AUDITED and RETRO'd (drift docs under `docs/signals/drift/`):
  - #120 offer-loop past-slot guard (UC-3, invariant 34) — PR #126.
  - #118/#120 BR-6 lift: `expire-offers`, `expire-pending-recoveries` — PR #127.
  - #128 BR-5 history floor: `resolve-outcomes`, `expire-confirmations` behind `JOBS_HISTORY_FLOOR` (fail-closed, invariant 35) — PR #129, landed on master via recovery PR #132.
  - #118 `connect-reengagement` scheduled (last held job) — PR #130, landed via #132.
- **Cadence**: all daily (Vercel plan caps cron frequency at once per day). Post-launch target `*/15` (offer-expiry) / hourly (`expire-confirmations`) once on a plan or external scheduler that allows it — a one-line `vercel.json` change. See [[vercel-cron-daily-only]], `docs/production/cron-rollout.md`.
- **Production verified 2026-10-21**: `JOBS_HISTORY_FLOOR` set + redeployed; manual authorised runs of all five new/lifted jobs returned HTTP 200 with zero candidates and no errors (floor guard armed, operator transport works). No held jobs remain.
- **Remaining (post-launch, owner)**: #122 TC2–TC4 over a real nightly cycle with live bookings — jobs log 200s on schedule, a reminder row appears, no stale refund/cancel. Re-check `expire-confirmations` counts once real data exists.
- Deferred: overnight hours (BR-4, out of scope)
- Blocked specs: none

## Decisions owed

- **manage-link (#164) D1 to D4 are ANSWERED (owner, 2026-11-21).** D1 Shape B, the derived token with the
  row kept. D2 the token expires when the appointment ends. D3 the confirmation SMS and email, both
  reminders, and the confirmation-request SMS all change; slot recovery and Sooner Alert stay out. D4 #157
  follows in its own wave. Defaults taken, overridable: D5 a new `MANAGE_TOKEN_SECRET`; D6 manage-route rate
  limits deferred to JSM audit B6; D7 the resume route returns the derived token every time; D8 a failed
  token write sends no message and retries (BR-9, AC-87); D9 template placeholder names stay, because
  merchants edit template rows. Table: `docs/shaping/manage-link/manage-link-shape.md` § Decisions.

- **UC-7 (#140) D1–D7 are answered** (owner, 2026-10-25): spec-anchored; Shape A (house fixed-window); both booking-create routes; key by IP + phone; loose policy (IP 5/min + 20/hour, phone 3/hour); log-only then enforce; fail-open. Recorded in the shaping doc.

- **UC-7 (#140) F1–F3: RESOLVED 2026-10-26 — owner chose the test-only V2.** AC-54 (would-block log line + unset `log` default, closing F1 + F3) and AC-55 (`bookings/create` 429, closing F2) added; both mutations the verifier used now fail a test. Re-VERIFY of AC-54/AC-55 owed in a fresh session. See `docs/signals/drift/rate-limit-booking-wave-1.md`.

- **Criteria files contain only criterion tests: yes / no?** PR #138 added
  `tests/anchored/criteria-isolation.test.ts`, which requires every AC command to isolate but deliberately
  does **not** require every test in a `uc-*` file to be a criterion — `uc-2-cron-execution.test.ts` holds a
  supporting `authorizeCronRequest` unit test, and the guard's first draft that forbade this was dropped. The
  PR #138 body left the convention to the owner. Resolve before another criteria file gains non-criterion
  tests. See the PR #138 description.

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-12-23 | 1-2 | DRIFT AUDIT (F4) + RETRO | one session | free-booking-scoring (#230) after RE-VERIFY PASS WITH FLAGS at `7a54350`. F4 ruled a follow-up (#233): the code is correct, the gap is evidence. RETRO: architecture invariant 43 and the Tier Scoring flow; project-overview feature 7; pattern `one-rule-two-forms-agreement-test`; reuses recorded (guard-by-construction, extract-for-testability); **guard-by-construction promoted to a skill** (6 features); friction: spike-reader-count-by-eye (SPEC), status-predicate-without-lifecycle-check (CODEBASE), criteria-pin-the-module-not-the-call-site (LOOP, copied upstream), discrimination-predictions-unchecked (AGENT); heuristics H6, H7. LOOP COMPLETE on the code. |
| 2026-12-23 | 1-2 | DRIFT AUDIT | one session | free-booking-scoring (#230) after VERIFY PASS WITH FLAGS at `163e0fe`. **7 divergences: 5 PLAN, 2 SPEC; 5 EVOLUTION, 2 SHORTCUT, 29 percent.** D5 (SPEC SHORTCUT): the appointments page Connect nudge counted every void; fixed to `countShopNoShows`. D6 (SPEC EVOLUTION, owner): the history card labelled attended free visits "No-show"; BR-11 and AC-124 added, the label reads "No payment taken", and the V1 gate reset to `shape:pending`. D7: an agreement test pins `noShowWhere` to `isNoShow`. RE-VERIFY owed. |
| 2026-12-23 | 2 | SHAPE + IMPLEMENT | one session | free-booking-scoring V2 (#230), owner "fix it". UC-11 gains A4, BR-9, BR-10, AC-120 to AC-123; shape gains R7 and B6. `isKeptStatus` and `isCompletedVisit` join the evidence module; the scoring settled branch and the no-show stats aggregate read through them, and the stats no longer count an unresolved free appointment. Full suite 887/889, the 2 known pre-existing failures. VERIFY owed. |
| 2026-12-23 | 1 | IMPLEMENT | one session | free-booking-scoring V1 (#230), gate approved in session. New `src/lib/scoring-evidence.ts` (`isEvidentialVoid`, `isNoShow`, `noShowWhere`); scoring aggregate, outcome job and a new `countShopNoShows` read through it. **AC-119 found the outcome job moves a resolved appointment to `ended`**, so the no-show rule takes `booked` or `ended`. The existing route test that pinned the defect now seeds a paid unpaid booking. A probe found a separate defect: a settled visit never earns credit (status check), logged in current-issues, decision owed. `pnpm check` 0 errors, `pnpm test:anchored` 151/151. VERIFY owed. |
| 2026-12-23 | 1 | SHAPE | one session | free-booking-scoring (#230). `/shaping` run. Spike found four readers of a void; the issue named two. The Connect card counts every void as a no-show in unconnected shops (H1). Owner ran the card decision through the Mental Models MCP: option A, #232 opened for the amber trigger. R0 to R6; shapes A (filter per reader), B (one evidence rule), C (new outcome value). B passes all seven; A fails R4, C fails R3 and R5. UC-11 and V1-plan written. No schema change. **Gate `shape:pending`.** |
| 2026-12-03 | 1-4 | RETRO | one session | stripe-billing (#167). Applied the queued updates: architecture-context stack row, diagram, webhooks line, Subscription Status state machine rewritten for Stripe Billing, env rows, invariants 20/23/24 rewritten and 41/42 added; env-setup boot keys and platform webhook events. 1 new pattern (record-current-state-not-the-event), 2 reuses recorded (extract-for-testability, spike-first-shaping). 1 LOOP friction copied upstream (env-guard criteria ride ambient env; second occurrence after #164 F6/F7). 2 shaping heuristics added. |
| 2026-12-03 | 1-4 | DRIFT AUDIT | one session | stripe-billing (#167) at `e1de0c7`. **20 divergences: 19 PLAN, 1 SPEC. 18 EVOLUTION, 2 SHORTCUT, 10 percent.** P9 (price errors miss Sentry) open in current-issues; P15 (AC-103) returned to IMPLEMENT via F3. S1 is the AC-106 widening, owner re-approved. Report: docs/signals/drift/stripe-billing-wave-all.md. |
| 2026-12-03 | 1-4 | RE-VERIFY | fresh session | stripe-billing (#167) at `a6a6f69`: **PASS**. 23 of 23 criteria; F1 to F5 closed; F3 residual acceptable (typecheck catches a bare deletion). |
| 2026-12-03 | 1-4 | VERIFY fix | one session | stripe-billing (#167) flags F1 to F5 at `a6a6f69`, discrimination shown for each. F4 corrected the implementing session's wrong resolve-outcomes claims. |
| 2026-12-03 | 1-4 | VERIFY | fresh session | stripe-billing (#167) at `43e4a8a`: **PASS WITH FLAGS**. 23 of 23 criteria, 8 mutations discriminate, 5 adversarial checks hold. F1 to F6. TC1 to TC5 BLOCKED on owner Stripe setup. |
| 2026-12-03 | 1-4 | IMPLEMENT | one session | stripe-billing (#167): V0 `fa95b30`, V1 `7c2a3ae`, V2+V3 `a4a008c`, V4 `b0c2b97`. 17 structural deviations, 0 behaviour. |
| 2026-12-02 | — | SHAPE + grill | one session | stripe-billing (#167): Polar denied payment access; Shape A, UC-10, slices V0 to V4; grill Q1 to Q9 added BR-11 to BR-15 and AC-107 to AC-112; ADR-0003. |
| 2026-11-25 | 1 | RETRO | one session | manage-link (#164). Applied all three queued architecture updates: invariant 40 (a manage link derives from the appointment id, nothing raw is stored, build before the dedup claim, redact the stored copy), the `MANAGE_TOKEN_SECRET` row and rotation note in `architecture-context.md` §9 and `env-setup.md`, and the resume-route row in `app-breadboard.md`. **2 patterns extracted** (`derive-the-credential-from-a-stable-id`, `redact-the-stored-copy-not-the-sent-one`), **3 reuses recorded** (`pin-the-guarantee-not-the-fields`, `planned-divergence-in-slice-plan`, `spike-first-shaping`), **3 patterns promoted to skills** — the promotion step had never fired before, so a backlog had built up. **2 LOOP friction signals copied upstream** as `proj-astro--anchored-only-gate-hides-unit-regressions.md` and `proj-astro--fix-invalidated-its-own-evidence.md`. Created `docs/shaping/shaping-heuristics.md` with H1 to H3. CLAUDE.md 72 lines, under the 150 budget. |
| 2026-11-25 | 1 | DRIFT AUDIT | one session | manage-link (#164) at `0f545bb`. **14 divergences: 11 PLAN, 3 SPEC. 13 EVOLUTION, 1 SHORTCUT, 7 percent** — under the 50 percent threshold. Plan edits applied, because plans adapt to code. The one shortcut, P6, leaves `bookingUrl` in both reminder senders' parameter types, ignored inside; logged to `current-issues.md`. Two SPEC EVOLUTION divergences: flow 2d said the System "releases the dedup key" when it claims none, and AC-88 joined the criteria table. UC-9 moved to Status Reviewed and the gate reset to `shape:pending`; **the owner re-approved the same day**. No return to VERIFY. Signal: `docs/signals/drift/manage-link-wave-1.md`. |
| 2026-11-25 | 1 | RE-VERIFY fix | one session | manage-link (#164) flags F6 and F7. The F5 evidence sentence was wrong: the same 15 of 15 passed at `6b9cdad`, because the owner set `MANAGE_TOKEN_SECRET` in `.env.local` and neither test file stubbed it, so both guards' falsy branch became unreachable. Stubbed the key in `REQUIRED` and `FULL`, stopped `VERCEL_ENV` leaking in `instrumentation.test.ts`, and added two tests that pin the predicate with the secret **absent**. **Three mutations each turn the new test red**, including the wholesale `6b9cdad` revert that previously stayed green. Commit `0f545bb`. |
| 2026-11-24 | 1 | RE-VERIFY | fresh session | manage-link (#164) at `9e6a9cc`: **PASS WITH FLAGS**. 16 of 16 criteria exit 0 and isolate. F4 and F1 CONFIRMED CLOSED; neutering `redactManageTokens` turns exactly AC-88 red. F5's code is correct but its evidence is not, raising F6 and F7. Four independent audits of the F4 fix all confirmed. Report: `docs/shaping/manage-link/verify.md`, RE-VERIFY section. |
| 2026-11-21 | 1 | IMPLEMENT | one session | manage-link V1 (#164), Shape B, `shape:approved` by the owner in session. New `deriveManageToken` (HMAC-SHA256 of the appointment id under `MANAGE_TOKEN_SECRET`) and `ensureManageToken` (idempotent upsert of the hash, `expiresAt` = the appointment's `endsAt`) in `src/lib/manage-tokens.ts`; `buildManageUrl` in `src/lib/booking-url.ts`; `MANAGE_TOKEN_SECRET` in the env schema with a production guard in `checkEnv`. Five message surfaces repointed from `bookingUrl` to the manage link (confirmation SMS and email, reminder SMS and email, confirmation request), plus both booking-create routes and the resume route, which now issues on every call (D7). `validateToken`, the table and the migration set are untouched. `tests/anchored/uc-9-manage-link.test.ts` covers AC-73 to AC-87, all DB-backed. **8 structural deviations, 0 behaviour deviations**, recorded on the plan; the notable one is that three senders now build the link **before** claiming the dedup key, because BR-9 needs a failed write to leave no claim behind. Gates: `pnpm check` 0 errors (the 2 pre-existing warnings, confirmed on master), `pnpm test:anchored` 105/105 across 13 files, `BASE=e6f0559 pnpm blocklist` pass; AC-73 and AC-87 each report `1 passed \| 14 skipped`. No self-verification (rule 1). **VERIFY owed in a fresh session.** |
| 2026-11-21 | 1 | TRIGGER + SHAPE | one session | manage-link (#164). TRIGGER set the wave base to `e6f0559` (`master` equals `origin/master`, clean tree) and retired the stale booking-error-banner state. `/shaping` run. Spike read the issuing, sending and validating paths: findings S1 to S10. **The issue's two candidate fixes both assume a sender can hold a raw token; three of the four surfaces run where none has ever existed** (paid confirmation from the Stripe webhook, both reminders from cron). R0 to R8 negotiated. Shapes CURRENT, A (stateless signed link), B (derived token, row kept), C (identity proof), D (raw column). Fit check: A fails R6 (no expiry without state), C fails R0, R4 and R8 (flagged code store, rotation kills delivered links, extra step), D fails R2 (the issue's own acceptance line). **B passes all nine and leaves `validateToken`, the table, expiry and revocation untouched.** Breadboard detailed (U1 to U4, N1 to N4). **D1 to D4 answered by the owner in session**: Shape B; the token expires when the appointment ends; five message surfaces change (confirmation SMS and email, both reminders, confirmation request); #157 follows in its own wave. Defaults D5 to D9 recorded, including D9 — template placeholder names stay, because merchants edit template rows and a version bump would strand those edits. **UC-9 written** (BR-1 to BR-9, AC-73 to AC-87, TC1 to TC3) and **V1-plan written**. No schema change, no migration. **Gate `shape:pending`; IMPLEMENT has not started.** Docs: `feature-brief.md`, `a3-manage-link.md`, `spike.md`, `manage-link-shape.md`, `V1-plan.md`, `UC-9-manage-link.md`. |
| 2026-11-05 | 1 | VERIFY + DRIFT AUDIT + RETRO | fresh session | connect-direct-charges (#151) V1 to V3 at `f50a61f`, base `9b37f0b`. Independent verifier, no permanent source change; each discrimination mutation restored by ref; working tree clean after. **VERIFY PASS WITH FLAGS.** Gates: `pnpm check` 0 errors + 2 expected warnings; `BASE=9b37f0b pnpm blocklist` pass (4 commits); `pnpm test:anchored` 87/87 across 12 files; AC-56 to AC-70 each exit 0 and select one test. Six adversarial checks hold (every connected-payment Stripe call addresses the account; webhook-to-booked needs no `transfer_data`; null-account refund is the pre-wave path; migration additive, journal appends idx 49 only; `charge.refunded` idempotent by amount and leaves appointment status; three merchant money strings carry BR-7). Four discrimination mutations each fail the right criteria and restore clean. **DRIFT AUDIT**: 3 divergences, all EVOLUTION, **0 SHORTCUT (0%)** — D1 helper module + `{}` return, D2 external-refund `stripeRefundId` null, D3 migration renamed to 0051 after a caught `db:generate` replay; plus O1 (stale "Express Dashboard" comment in out-of-wave `dashboard/connect-card.tsx:74`). No SPEC movement, gate stays approved. **RETRO**: applied all six queued architecture-context updates (arch §2/§4/§7/§10 invariant 39, `env-setup.md`, `current-issues.md`, `tier-pricing.ts` comment, `product-rules.md`); reuse recorded on `extract-for-testability`, `guard-by-construction`, `planned-divergence-in-slice-plan`; no new pattern; friction `drizzle-generate-replays-journaled-index.md` already logged (CODEBASE). CLAUDE.md 72 lines, no prune. Flags: TC1 to TC6 BLOCKED on staging (F1), deposit routes to platform on an incomplete account (F2, safe), external refund leaves `stripeRefundId` null (F3, documented). **#151 stays OPEN.** Reports: `verify.md`, `connect-direct-charges-wave-1.md`. |
| 2026-11-01 | — | MERGE | one session | error-tracking (#145) merged to master as `45151bc` — `--no-ff` merge of `feat/145-error-tracking` (7 commits: shape, feat, implement/verify/re-verify/TC/drift-retro loop docs), pushed to `origin/master` (`265649b..45151bc`). Merged tree equals the re-verified branch tip (0 behind, no conflicts), so the green gates carry. All loop phases complete. **Next: close #145** (owner). |
| 2026-11-01 | — | DRIFT AUDIT + RETRO | one session | error-tracking (#145). DRIFT AUDIT: 5 divergences — D1 init inlined, `sentry.server.config.ts`/`sentry.edge.config.ts` never created; D2 `instrumentation.test.ts` untouched (plan's config-mock moot); D3 v11 API reconciliation (`sendDefaultPii`/`disableLogger` dropped, `withSentryConfig` subpath, conditional `org`/`project`); D4 2 anchored tests planned → 5 shipped; D5 the R6 scrub was narrower than R6's "no PII" guarantee and leaked `breadcrumbs[].data`, caught by TC1 on the live project, fixed via `deepRedact`, re-verified. 4 EVOLUTION, 1 SHORTCUT (D5). **Shortcuts 20%** (1 of 5), under the 50% threshold and back to baseline after UC-6/UC-7 (40%). D5 is the limit case `diff-shipped-tests-against-plan-ac-table` does not catch: the plan and its unit test asked for less than the universal R6 guarantee, and a runtime TC — not a gate — caught it. RETRO applied both queued architecture updates (`env-setup.md` Sentry env vars; `architecture-context.md` invariant 38, DSN-guarded fail-open capture with `beforeSend` scrub on every init), added pattern `pin-the-guarantee-not-the-fields` (complement of `diff-shipped-tests-against-plan-ac-table`), and logged friction `field-list-scrub-under-covers-no-pii` (root cause LOOP, copied to the vault as `proj-astro--field-list-scrub-under-covers-no-pii.md`). CLAUDE.md 72 lines, under the 150 budget — no prune. Drift doc: `docs/signals/drift/error-tracking-wave-1.md`. Loop COMPLETE for code; merge + #145 close remain for the owner. |
| 2026-11-01 | — | TC RUN (owner, assisted) | one session | error-tracking (#145). The owner ran the TCs against the live project `showup-19/sentry-carmine-plank`; an assist session recreated env-injected throwaway triggers (uncommitted, deleted after). **TC1 (#147) re-run PASS** — a `GET /api/debug/sentry-check` throw carried the owner's real email and phone; the event scrubbed both to `[email]`/`[phone]` in the title, exception value and console breadcrumb data, zero raw PII. **TC2 (#148) PASS** — a throwaway `"use client"` `/debug/client-error` threw on render, `error.tsx` captured it through the client `beforeSend` scrub (platform `javascript`, placeholder PII injected via `NEXT_PUBLIC_TC2_*`, scrubbed). **TC3 (#149) PASS** — the new issue fired the alert rule to the owner inbox. `vercel env ls` confirms `NEXT_PUBLIC_SENTRY_DSN` on Production, Preview and Development; no standalone `SENTRY_DSN`, but `instrumentation.ts` resolves `SENTRY_DSN ?? NEXT_PUBLIC_SENTRY_DSN`, so the server init falls back (F1 resolved). Did not self-verify code (rule 1) — the independent re-verify ran earlier. TCs ran on local dev with the production DSN confirmed set; no production-error smoke (optional, not needed). Next: DRIFT AUDIT + RETRO, then merge. **#145 stays OPEN.** Report: `docs/shaping/error-tracking/verify.md` ("TC2 + TC3 executed" section). |
| 2026-11-01 | — | RE-VERIFY | fresh session | error-tracking amended R6 (#145) at `edcd9a9`, base `origin/master` `265649b`. Independent re-verifier, no source file changed (three mutations for discrimination, each restored with `git checkout`; `git status` empty and `HEAD` at `edcd9a9` after). **PASS WITH FLAGS.** Gates: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm test:anchored` 70/70 across 10 files (`error-tracking.test.ts` 5 tests, `criteria-isolation` 9/9), `BASE=origin/master pnpm blocklist` pass (5 commits). Checks 4–7 hold. The owed discrimination lands: neutering `deepRedact` fails "scrubs nested breadcrumb data and an object request body" (and the shallow scrub test, whose string `request.data` routes through `deepRedact`), while the `redact` unit test and both boot tests stay green — the fifth test walks the deep recursion. R5 DSN-guard removal fails the no-DSN test; `redact` pass-through fails three scrub tests. Check 8 build tolerance carries from `52ac798` (build inputs byte-identical; the R6 fix touches only a runtime lib, clean under `pnpm check`); no destructive build probe this session. F3 (string-only `request.data`) CLOSED. Flags: F1 TC2 (#148) + TC3 (#149) BLOCKED on the Vercel DSN (#145 stays OPEN), F2 client scrub wiring unpinned. Report: `docs/shaping/error-tracking/verify.md` (RE-VERIFY section). |
| 2026-11-01 | — | VERIFY | fresh session | error-tracking V1 (#145) at `52ac798`, base `origin/master` `265649b`. Independent verifier, no source file changed (two files mutated for discrimination, each restored byte-identical; the build probe rewrote `tsconfig.json` and dropped a 307M tree under the repo, both cleaned; `git status` empty after). **PASS WITH FLAGS.** Gates: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm test:anchored` 69/69 across 10 files, `BASE=origin/master pnpm blocklist` pass (3 commits). Checks 4–7 hold; R5 DSN-guard removal fails the no-DSN test, R6 `redact` pass-through fails both scrub tests. Check 8 build tolerance **PASS** — `next build` with DSN + auth token empty exits 0, prerenders 58/58, no Sentry/source-map error. Adversarial: client init and `global-error.tsx` wire the same `scrubEvent`, so client capture is scrubbed; redaction order replaces email before phone. Flags (4, none a behaviour defect): F1 TC1–TC3 BLOCKED on the Vercel DSN (#145 stays OPEN), F2 scrub wiring unpinned, F3 string-only `request.data`, F4 build probe mutates the tree. Report: `docs/shaping/error-tracking/verify.md`. |
| 2026-10-30 | — | IMPLEMENT | one session | error-tracking V1 (#145). `@sentry/nextjs@11.10.0`. `register()` keeps `checkEnv` (fail-closed boot) and adds a DSN-guarded fail-open Sentry init; `onRequestError` exported; client init + `onRouterTransitionStart` in `instrumentation-client.ts`; `global-error.tsx` root boundary (inline Atelier Light); `error.tsx` captures too; `error-scrub.ts` `beforeSend` strips phone/email; `next.config.ts` wraps `withSentryConfig` from `@sentry/nextjs/config`. Two anchored tests (R5 fail-open, R6 scrub). **5 PLAN-layer EVOLUTIONs** (inlined init, no separate config files; `instrumentation.test.ts` untouched; dropped `sendDefaultPii` and `disableLogger` per v11 types; `withSentryConfig` subpath). Gates: `pnpm check` 0 errors (2 pre-existing warnings), `pnpm test:anchored` 69/69 across 10 files, `pnpm blocklist` pass (2 commits). VERIFY owed in a fresh session. Live TC1–TC3 blocked on the owner setting the DSN. |
| 2026-10-30 | — | SHAPE | one session | error-tracking (#145, launch gate 01). `/shaping` + `marketplace` run. Marketplace observability: Sentry, Rollbar, Dash0, Checkly. Shapes A (Sentry via Marketplace), B (Vercel log drain), C (Postgres self-contained); B dropped (no client capture, no grouping, raw PII, needs a paid destination). Fit check R0–R8: A passes all, C fails only R4 (alerting). Owner chose A + lightweight rigor; both are free, but Sentry's free tier includes email alerting (5k errors/mo, 30-day retention, 1 seat), so R4 costs nothing. Spike resolved: `onRequestError` needs `@sentry/nextjs` >= 8.28.0 on Next 15+ (project is 16.1.6); merge into the existing `register()` keeping `checkEnv`, DSN-guarded init. Shaping doc + V1 plan written. **shape:approved**. IMPLEMENT blocked on owner provisioning. |
| 2026-10-30 | 1 | INFRA | one session | #144 staging DB isolation RESOLVED (not a loop phase; recorded for continuity). Branch-scoped Preview `POSTGRES_URL` for `staging` → Neon branch `astro/test`, reset from `main` to clone 7 shops. Proven by a `test`-only `trimz` unblock showing on staging but not production. PR #142 merged (also carried the UC-7 #140 close-out). Only `staging` is isolated; other previews and local still read production. |
| 2026-10-27 | 1 | VERIFY (V2) | fresh session | rate-limit-booking V2 (#140, PR #141) at `6f7e6bc`. Independent verifier, no source file changed (three files mutated for the checks, each restored; `git status`/`git diff HEAD` empty after each). **PASS WITH FLAGS.** All of AC-47 to AC-55 exit 0, each selecting one test (`1 passed \| 8 skipped`). `pnpm check` 0 errors (two declared pre-existing warnings, none from `@/lib/rate-limit`), `pnpm blocklist` pass (6 commits vs origin/master, `BASE` unset), `pnpm test:anchored` 65/65 across 9 files incl. `criteria-isolation`. Six adversarial checks hold. Discrimination by reverting both routes to `380eca6` while keeping `rate-limit.ts`: AC-52/AC-53/AC-55 FAIL, AC-47–51 and AC-54 pass (AC-54 tests the mode default, no route wiring). **Check 7 — both V2 mutations discriminate**: unset→enforce fails AC-54 (AC-50 green); `bookings/create` 429→400 fails AC-55 while AC-53 stays green. **F1/F2/F3 closed**; only F4/F5 cosmetic EVOLUTION remain. No unlimited twin, fail-open confirmed, guard before side effects both routes, no hallucinated dependency (`@upstash/ratelimit` absent). TC1/TC2 still **BLOCKED** (Upstash REST-only, no UC-7 Bruno case, production log-only week not started), so **#140 stays OPEN**. Report: V2 section of `docs/shaping/rate-limit-booking/verify.md`. |
| 2026-10-26 | 1 | IMPLEMENT (V2) | one session | rate-limit-booking V2 (#140). Owner approved a test-only V2 to close VERIFY flags F1–F3. Added AC-54 (over-cap caller allowed with env unset AND a `[rate-limit] booking would-block` line with mode `log` — pins BR-4's log half and the unset `log` default) and AC-55 (drives the real `bookings/create` POST to 429 + `Retry-After` — the Stripe path F2 left untested). No source change; additive criteria only. Both verifier mutations (default→enforce; 429→400 on bookings/create) now fail a test, confirmed by reverting. Gates green, anchored 65/65. Re-VERIFY of AC-54/AC-55 owed. |
| 2026-10-26 | 1 | DRIFT AUDIT + RETRO | — | rate-limit-booking (#140). 5 divergences: F1/F2 SHORTCUT at the PLAN layer (shipped test asserts less than the V1 plan's AC table — BR-4 log half untested, BR-7 driven on one route only), F3/F4/F5 EVOLUTION (unset default unpinned; `remaining` dropped; guard after validation not "at the top"). Shortcuts 40%, tying UC-6 — same cause, a plan AC table no gate can check against the shipped test. All behaviour verified correct. RETRO applied invariant 37 (booking routes pass through `checkBookingRateLimit`, fail-open) and `env-setup.md` `RATE_LIMIT_MODE`; added pattern `diff-shipped-tests-against-plan-ac-table`, reuse on `criterion-must-walk-the-defect-path`, and a LOOP friction copied to the vault. A test-only V2 to close F1–F3 is recommended, owner to rule. |
| 2026-10-26 | 1 | VERIFY | fresh session | rate-limit-booking V1 (#140, PR #141). Independent verifier, no source file changed (three files mutated for the checks, each restored and md5-verified; suite re-run green after each). **PASS WITH FLAGS.** AC-47 to AC-53 all exit 0, each selecting one test (`1 passed \| 6 skipped`). `pnpm check` 0 errors (the two declared pre-existing warnings, none from `@/lib/rate-limit`), `pnpm blocklist` pass (2 commits vs origin/master, `BASE` unset), `pnpm test:anchored` 63/63 across 9 files. Six adversarial checks hold. Discrimination by reverting both routes to `380eca6` while keeping `rate-limit.ts`: AC-52 and AC-53 FAIL, AC-47 to AC-51 pass — exactly as the prompt predicted, neither wiring criterion vacuous. No unlimited twin (`slot-recovery`'s `acceptOffer`/`acceptSoonerAlert` create appointments but sit behind a Twilio signature, staff auth or a manage token, and are out of UC-7 scope). Fail-open confirmed, guard before every side effect in both routes, normalized phone as the key. No hallucinated dependency (`@upstash/ratelimit` absent from `package.json` and the lockfile). **Five flags, all coverage/drift, no business rule unmet:** F1 BR-4's would-block-log half has no criterion (the V1 plan promised it); F2 BR-7 executes only on `appointments` — mutating `bookings/create`'s refusal to a 400 with no header leaves all seven ACs green; F3 the unset-env default is unpinned — flipping it to `enforce` leaves all seven green; F4/F5 shape drift (`remaining` dropped, guard after validation rather than "at the top"). F1 and F3 behaviour-verified correct by a throwaway probe, not inferred. TC1/TC2 **BLOCKED** (no local Redis — Upstash is REST-only; TC1 on the preview would need `RATE_LIMIT_MODE=enforce` set on a deployed env plus five real bookings with real SMS/email, and no UC-7 Bruno case exists; TC2 awaits the production log-only week), so **#140 stays OPEN**. Report: `docs/shaping/rate-limit-booking/verify.md`. |
| 2026-10-26 | 1 | IMPLEMENT | one session | rate-limit-booking V1 (#140), Shape A parts A1 to A4. New `src/lib/rate-limit.ts`: `getRateLimitMode()` (default `log`), `RATE_LIMIT_POLICY` (IP 5/min + 20/hour, phone 3/hour per D5), `rateLimit(key, max, windowSeconds)` on `getRedisClient()` `INCR`+`EXPIRE` with a fail-open `catch`, and `checkBookingRateLimit(req, phone)` keyed by `x-forwarded-for` first hop and the normalized phone. Guard added to both booking-create routes after validation and the shop lookup, before `createAppointment`; refusal is 429 + `Retry-After`. `tests/anchored/uc-7-rate-limit-booking.test.ts` covers AC-47 to AC-53 with `@/lib/redis` mocked. Registry rows added. Gates green. VERIFY owed. |
| 2026-10-25 | 1 | SHAPE | one session | rate-limit-booking (#140, JSM audit B6). `/shaping` run. Two public booking-create routes (`bookings/create` + `appointments`), `appointments` sends SMS/email synchronously; the house limiter (`connect-prompt-event` INCR+EXPIRE, fail-open) is the precedent; `@upstash/ratelimit` not installed. Shapes A (house pattern), B (`@upstash/ratelimit`), C (middleware). Fit check: C fails R3 (can't key per-phone pre-handler) and R7; A and B both pass, owner chose A. D1–D7 answered: spec-anchored, both routes, IP+phone, loose policy, log-only then enforce, fail-open. UC-7 (BR-1 to BR-7, AC-47 to AC-53), V1 plan, registry rows. Issue #140 filed. No approval yet. |
| 2026-10-25 | — | VERIFY | fresh session | UC-5 merchant welcome and activation (#101, PR #135). Independent verifier, no source file changed. AC-33 to AC-38 each exit 0 and select one test (`1 passed \| 5 skipped`); DB-backed AC-35 to AC-38 ran against the real test DB (AC-35 logged a real drip send), not skipped. `pnpm check` 0 errors (two pre-existing warnings), `pnpm blocklist` pass, `pnpm test:anchored` 55/55 across 8 files. Six adversarial checks pass. Discrimination: reverting `auth-emails.ts` + `onboarding-drips.ts` to `7764806e^` fails AC-33 and AC-38, current source passes — the welcome move walks the real change. No hallucinated dependency. **Verdict PASS WITH FLAGS**: production TC1/TC2 BLOCKED (a fresh-session code verify must not create a real production account or send real mail). #101 left OPEN. Report: `docs/shaping/signup-confirmation-email/verify.md`. |
| 2026-10-23 | 1 | DRIFT AUDIT + RETRO | — | 5 divergences: 2 SHORTCUT at the PLAN layer (V1's un-reset flag; two `-t` commands that ran six tests), 1 SPEC EVOLUTION with owner re-approval (D4), 1 PLAN EVOLUTION (the chokepoint at four sites rather than D4's two), 1 DOC (the verify prompt's broken stash method). **Shortcuts 40%, the highest recorded here** — under rule 8's 50% threshold, and both from one cause: the V1 plan asserted two false things, and no gate can contradict a plan. RETRO applied invariant 36 and a `code-standards.md` §User-Facing Messages section, added pattern `criterion-must-walk-the-defect-path`, recorded reuse on `guard-by-construction`, and copied the LOOP friction signal to the vault as `proj-astro--verify-prompt-stash-method-on-committed-fix.md`. Ran before VERIFY at the owner's instruction. |
| 2026-10-23 | 1 | IMPLEMENT | one session | booking-error-banner V2 (#84). V1's VERIFY failed on coverage: `submitAttempted` was set and reset nowhere, so the derived message survived a date change (flow 3a / R4) and opened a fresh book-again form (BR-7). D4 authorised resetting it in the date `onChange` and `handleBookAgain`; implemented as one `clearSlotSelection` useCallback used at all four sites that clear the selection, because patching two named sites leaves the latch that caused the defect — the same failure mode the fit check used to reject shape A on R3. Also renamed the describe block, which contained "AC-39 to AC-44" and made `-t "AC-39"` and `-t "AC-44"` run all six tests. AC-45 and AC-46 added; both fail against 4f8bc09 and pass against V2. Gates green, 47/47 anchored. |
| 2026-10-23 | 1 | VERIFY | fresh session | **FAIL on coverage, not on a criterion.** AC-39 to AC-44 each exit 0, all gates green, adversarial checks 2 to 6 pass, and the discrimination claim was confirmed after the verifier replaced the prompt's broken `git stash` method with `git checkout 4f8bc09^ -- <path>`. The failure: `submitAttempted` never reset, so UC-6 flow 3a and R4 were unmet and no criterion covered the path (AC-43 selects a slot first, so the flag never latches). Also found the describe-block filter defect. Browser TC1 to TC3 BLOCKED — both resolving shops fail `isBookingBlocked`, and the verifier declined to write to live Neon. Report: `verify.md`. |
| 2026-10-22 | 1 | SHAPE | one session | booking-error-banner (#84). `/shaping` run. Investigation disproved the issue's stated cause: the highlight is derived from the state the submit guard reads, so the two cannot disagree. Findings S1 to S6. The real defect is a stale banner plus a hard-coded second line that gives slot advice for every error. R0 to R7, CURRENT, shapes A/B/C, binary fit check; A fails R3 (message stays stored state), B fails R4 (date change leaves the previous attempt's error). Owner answered D1 spec-anchored, D2 yes (R4 must-have, so C selected), D3 keep all diagnostics. UC-6 (BR-1 to BR-6, AC-39 to AC-44), V1 plan, registry rows. No approval yet. |
| 2026-10-23 | 1 | VERIFY | one session | booking-error-banner V1 (#84). Independent verifier, fresh session, no source file changed. AC-39 to AC-44 all exit 0; `pnpm check` 0 errors; `pnpm blocklist` pass; `pnpm test:anchored` 45/45. Six adversarial checks pass. The prompt's `git stash` discrimination method does not work on a committed fix, so the verifier reverted the component with `git checkout 4f8bc09^ --` instead: AC-39, AC-41 and AC-43 fail pre-fix, AC-40, AC-42 and AC-44 pass on both, exactly as claimed. No hallucinated dependency. **Verdict FAIL on coverage**: UC-6 flow 3a and R4 are unmet, because `submitAttempted` is never reset and the derived banner survives a date change; no criterion covers that path. Second finding: `handleBookAgain` leaves the flag set. D4 raised, logged to current-issues.md (High). TC1 to TC3 BLOCKED — both local shops refuse bookings on subscription state. Four trajectory flags, all process-level. |
| 2026-07-06 | — | SHAPE | — | 9 specs + BUILD-ORDER written. Not implemented, not logged. |
| 2026-09-13 | — | SHAPE | — | Specs refreshed (ShowUp rebrand, billing-email template, line refs, 1 h expiry). 2 design prototypes added and checked. Shape doc, slices doc, 2 slice plans. Shape B: handlers move to `src/lib/auth-emails.ts` for testability. No spikes. |
| 2026-09-13 | 1 | IMPLEMENT | ~6 min agent time | 2 slices in parallel worktrees. auth-emails: `auth-emails.ts` + 9 tests, `auth.ts` +3/−10, 3 deviations, 3 friction signals. stale-copy: 2 files, 0 deviations. Merged to `feat/auth-emails`; typecheck + src lint clean. |
| 2026-09-13 | 1 | VERIFY | fresh session | 13/13 criteria PASS, 4/4 extra checks. 1 trajectory flag (unused renderer `text`). Verdict PASS WITH FLAGS. Human checks filed #102–#106; TC1 Preview smoke PASS, TC2 Resend domain PASS, TC3 env PASS (spec 08 corrected — bare address). TC4 production pending. |
| 2026-09-13 | 1 | DRIFT AUDIT | — | 5 divergences: 4 evolution (D1 extraction decided at SHAPE, D3 named interfaces, D4 escape all inputs, D5 spec 08 env value), 1 shortcut (D2 unused renderer text). Ratio 20%. Specs 05/06 and plan annotated. |
| 2026-09-13 | — | RETRO | — | 1 pattern (planned-divergence-in-slice-plan). Friction 5: 2 CODEBASE → refactoring issues (eslint ignores, typed mock helper), 2 SPEC → shaping heuristics, 1 AGENT → tech debt. Architecture context updated (§7 Auth Emails flow, §9 env row). Loop COMPLETE for code; #106 remains. |
| 2026-09-13 | 1 | VERIFY | ~15 min agent time | Fresh session. 13/13 criteria PASS, 1 trajectory flag (unused renderer `text`), 1 CODEBASE friction (lint scans gitignored `tests/#*`). Specs 01/08 BLOCKED for human. Report: shape/wave-1/wave-1-verify.md |
| 2026-09-24 | 1 | SHAPE | ~40 min | availability-save-feedback. A3 problem report, owner resolved Q1–Q7. Shaping doc with shapes A/B/C, C selected. UC-1 with BR-1 to BR-5 and AC-1 to AC-15. V1 and V2 plans. Design brief (4 states). Awaiting `shape:approved`. |
| 2026-10-06 | 1 | IMPLEMENT | one session | `shape:approved` by owner. V1 (AC-1–11) then V2 (AC-12–15). New `src/lib/availability-hours.ts` (shared `validateDayHours`); `actions.ts` returns `AvailabilityActionResult`; form gains `useTransition` + status/serverErrors + controlled `days` state. 2 anchored test files, `pnpm test:anchored`. 1 CODEBASE friction (textDecoration shorthand). Gates green. |
| 2026-10-07 | 1 | VERIFY | fresh session (owner) | 15/15 anchored PASS, AC-2 spot-check exit 0, check/blocklist clean. Manual browser checks: #57 live error + save block + persistence; #58 "Saved" + clears on edit. Verdict PASS. |
| 2026-10-07 | 1 | DRIFT AUDIT | — | 2 divergences, both EVOLUTION at the PLAN layer (record-shaped `days` state; call-site rebuild of `DayHours[]`). 0 shortcuts (0%). No decision owed, no re-verification. `docs/signals/drift/availability-save-feedback-wave-1.md`. |
| 2026-10-07 | 1 | RETRO | — | Applied both queued architecture updates (code-standards §API Routes ActionResult; architecture-context §10 invariant 31 shared client-safe validation). 0 new patterns. Friction already logged (root cause CODEBASE → no upstream copy). Staging TC1–TC6 + merge remain for owner. |
| 2026-10-18 | 1 | SHAPE | one session | cron-execution (#118). Spike pass 1: `resolve-outcomes` and `expire-confirmations` scan all history and change money, so a first run would refund served appointments. Pass 2: `expire-offers` and `expire-pending-recoveries` call the offer loop, which never checks whether a slot has passed, so a backlog sends stale SMS offers. R0–R8 set, shapes A/B/C, C selected for R7. D1 and D2 answered; D2's schedule half needs a correction. UC-2 (AC-16 to AC-24), V1 and V2 plans, criteria registry created. No approval yet. |
| 2026-10-18 | 1 | IMPLEMENT | one session | `shape:approved` by the owner. V1: new `src/lib/cron-route.ts` (`authorizeCronRequest`, `defineCronRoute`), applied to all 11 job routes. Each `POST` body became a local `run`, the inline secret block went to the factory, and both `GET` and `POST` now export through it. No job's selection or work changed. V2: `vercel.json` 9 schedules to 6. `tests/anchored/uc-2-cron-execution.test.ts` covers AC-16 to AC-24. 1 CODEBASE friction (recorder assets escaped the lint ignore). Gates green. VERIFY owed. |
| 2026-10-18 | 1 | VERIFY | fresh session | PASS WITH FLAGS. 12/12 criteria at exit 0, 3 gates green. Decisive evidence: `vercel curl` on the PR #121 preview returned 401, not 405, for GET on three job paths, which unit tests cannot prove. BR-4 confirmed line by line across all 11 routes. 2 flags: `eslint.config.mjs` changed outside any plan (CODEBASE friction already logged), and the AC-22 template-literal import prints a Vite warning (AGENT friction logged). 1 BLOCKED: Vercel attack-challenge mode intercepts preview POST. TC2 to TC4 await production. |
| 2026-10-18 | 1 | DRIFT AUDIT | — | 3 divergences, all EVOLUTION at the PLAN layer: test strategy exercises the factory rather than eleven route modules; the lint ignore changed unplanned; held-job docs became their own file. 0 shortcuts (0%). SPEC layer did not move, so the gate stays approved and no re-verification is owed. `docs/signals/drift/cron-execution-wave-1.md`. |
| 2026-10-18 | 1 | RETRO | — | Applied the queued architecture updates: §4 Cron Schedule rewritten as 6 scheduled plus 5 held (the old table listed `connect-reengagement` at 05:00, a schedule that never existed), §7 Outcome Resolution and Slot Recovery Loop marked held, invariants 32 and 33 added, the authorization row corrected, and a code-standards rule for job routes. 1 new pattern (guard-by-construction); reuse recorded on 3 existing patterns. 2 friction signals, neither root cause LOOP, so no vault copy. |

## Dependency graph
```
C1 submitAttempted ─┐
C2 typed hint       ─┼─→ C3 derived bannerError ─→ V1
C4 SLOT_REQUIRED    ─┘
C5 clear on date change / slot click ─→ V1
```

## Critical path
`shape:approved` → V1 (AC-73 to AC-87) → VERIFY (fresh session; DB-backed criteria need a network that
reaches Neon on 5432) → DRIFT AUDIT → RETRO → merge → deploy → TC1 to TC3 on staging → #164 closed →
flow #42 (manage, cancel and refund) re-runs in the launch sweep.

The owner sets `MANAGE_TOKEN_SECRET` on Production, Preview and Development before the deploy.

_Previous loop (UC-7, #140): `shape:approved` → V1 → VERIFY → DRIFT AUDIT → RETRO → V2 → re-VERIFY → merge → production enforce. #140 closed 2026-10-29._

_Previous loop (UC-6, #84): ✅ shape → ✅ V1 → ❌ VERIFY FAIL → ✅ D4 → ✅ V2 → ✅ DRIFT AUDIT → ✅ RETRO → ✅ VERIFY PASS WITH FLAGS → merged PR #137._

Phases 4 and 5 ran before phase 3 at the owner's instruction. VERIFY found no further divergence, so the drift audit stands unamended.

## Architecture context updates needed (apply in RETRO)
Queued by UC-6, applied 2026-10-23 (RETRO):
1. ✅ `architecture-context.md` §10 invariant 36: a message shown to a user is derived from the condition it describes, never stored independently of it; where the derivation needs a flag, clearing the condition and resetting the flag are one function.
2. ✅ `code-standards.md` §User-Facing Messages: four rules, including that per-message guidance travels with the message.

Applied 2026-10-07 (RETRO):
3. ✅ `code-standards.md` §API Routes: Server Actions return expected errors as `ActionResult` values, and throw only for unexpected failures.
4. ✅ `architecture-context.md` §10 invariant 31: shared client-safe validation rules live in `src/lib/`.

## References
- Architecture: docs/context/architecture-context.md
- API context: docs/context/api-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md
