# Feature Loop Contract

## Goal
Virtual services (Google Meet): add `isVirtual` per-service toggle with Calendar OAuth gating, transactional Meet link generation, virtual-aware messaging (confirmation SMS, reminder SMS, reminder email, slot recovery), manage page "Join call" with 4 states, and booking page guard. 10 specs, 2 waves.

## Current state
- Feature: virtual-services
- Surface: fullstack
- Wave: 2 of 2
- Phase: COMPLETE
- Specs in scope: docs/shaping/virtual-services/ (01-10)
- Build order: docs/shaping/virtual-services/_build-order.md
- Design prototypes: docs/shaping/virtual-services/design-files/ (6 HTML prototypes)

## Backlog
- Waves remaining: none
- Blocked specs: none
- Next: none — loop COMPLETE

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-07-31 | — | SHAPE | — | 10 specs + build order + 6 design prototypes pre-written. Designs reviewed in Playwright, specs updated with exact design details. 2 waves defined. |
| 2026-07-31 | 1 | IMPLEMENT | — | 5 specs: 01 (schema — isVirtual + meetLink, migration 0044), 02 (calendar — conferenceData + attendee + new return type), 03 (transactional booking — virtual calendar call throws on failure, stores meetLink), 04 (service settings UI — toggle, banner, wiring), 05 (booking page guard — OAuth filter + Virtual chip). `pnpm check` clean. 0 deviations. |
| 2026-07-31 | 2 | IMPLEMENT | — | 5 specs: 06 (confirmation SMS — virtual template + fallback), 07 (reminder SMS — video call + join link), 08 (reminder email — virtual subject/body/CTA), 09 (manage page — Join call with 4 states: early/open/pending/past), 10 (slot recovery — virtual copy + calendar guard + 30min expiry). `pnpm check` clean. 0 deviations. |
| 2026-08-01 | 1 | VERIFY | — | Independent verifier. All 5 specs PASS. `pnpm check` clean. `pnpm test` 73 files, 636 tests, all green. 2 Playwright checks BLOCKED (no auth session). OBS-4: slot recovery enrichment + 30min expiry (unspecified, classified EVOLUTION). |
| 2026-08-02 | 2 | VERIFY | — | Independent verifier. DEF-1/DEF-2 found: reminder cron jobs didn't pass virtual fields (dead code at runtime). Fixed (queries join eventTypes, routes pass isVirtual/meetLink/serviceName). Re-verified: all 5 specs PASS. `pnpm check` clean. `pnpm test` 73 files, 636 tests, all green. 7 observations noted, none AC failures. |
| 2026-08-02 | ALL | DRIFT AUDIT | — | 12 divergences: 7 EVOLUTION, 5 SHORTCUT. Shortcut ratio 42% (below 50% threshold). Shortcuts: S1 service name truncation (06), S2 null meetLink fallback (07), S3-S5 manage page state polish (09). 3 auditor-flagged items reclassified as pre-existing gaps (Reschedule button, email styling, Get directions — none existed before this feature). |
| 2026-08-02 | ALL | RETRO | — | 0 new patterns (pre-written specs with design prototypes continue to produce low-deviation implementations). 1 friction (DEF-1/DEF-2: optional params masked missing wiring — TypeScript didn't catch it). Architecture context updated: Virtual Booking flow, Calendar disconnection note, 2 new invariants (25-26). Progress tracker, current-issues, roadmap updated. Loop COMPLETE. |
- Specs in scope: docs/shaping/homepage-redesign/specs/ (01–13 implementation, 14 verification)
- Build order: docs/shaping/homepage-redesign/build-order.md
- Shape: docs/shaping/homepage-redesign/shape/homepage-redesign-shape.md
- Slices: docs/shaping/homepage-redesign/shape/homepage-redesign-slices.md
- Design prototype: docs/shaping/homepage-redesign/ShowUp Homepage (2).html

## Backlog
- Waves remaining: none (all implemented)
- Blocked specs: none
- Next: Phase 3 VERIFY in separate fresh session

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-07-28 | — | SHAPE | — | 14 specs + build order pre-written. 1 design prototype. Shape doc, slices doc, 13 slice plans created. No spikes needed. 2 waves: foundation (spec 01) + component migration (specs 02–13). |
| 2026-07-28 | 1 | IMPLEMENT | — | 1 slice: spec 01 (globals.css — removed 14 Deep Ledger tokens + DEFERRED block, added prefers-reduced-motion rule). `pnpm check` clean. 0 deviations. |
| 2026-07-28 | 2 | IMPLEMENT | — | 12 slices: specs 02–13. All parallel. Token migrations, Lucide→Material Symbols swaps, ARIA patterns (tabs, radiogroup, h3 wrappers), spring→tween, content updates, 2 new components, 2 deleted components. `pnpm check` clean. 0 deviations. 4 TS fixes (framer-motion exactOptionalPropertyTypes — {} not undefined). |
| 2026-07-28 | — | SPEC UPDATE | — | Reviewed design prototype in Playwright MCP. Updated specs 02, 03, 05, 06, 08, 11, 12, 14 with exact content from prototype. Added: H1/body copy (spec 05), step copy + fixed icon mappings (spec 06: event_upcoming/shield/autorenew not menu_book/sync/verified_user), full content for all 4 carousel tabs (spec 08), pricing section header + plan name + annual pricing (spec 11), all 6 FAQ Q&A items (spec 12), logo icon note (specs 02, 03). Expanded verification checklist (spec 14) to cover all new content items. |
| 2026-07-28 | 2 | VERIFY FIX | — | 3 fixes from wave-2-verify.md: F1 page.tsx `<main>` → `<div>` (nested landmark), F2 hero "Risk" → "At risk", F3 three-protections photo URL replaced (404 → 200). `pnpm check` clean. |
| 2026-07-28 | 2 | RE-VERIFY | — | 39/42 PASS, 0 FAIL, 2 FLAG, 1 BLOCKED. Verdict: PASS WITH FLAGS. |
| 2026-07-29 | 2 | DRIFT AUDIT | — | 6 divergences: 3 EVOLUTION (hero body copy user edit, hero photo user edit, deposits tab H3 wording), 3 SHORTCUT (how-it-works H2/lede swap, 3 wrong icon mappings). 3 shortcuts fixed in code. Effective ratio: 3/0 (100% evolution). Specs updated. |
| 2026-07-29 | ALL | RETRO | — | 1 pattern (prototype-before-implement). 1 friction (spec-correction-after-implement, root cause: SPEC). 0 architecture updates queued. Progress tracker updated. Loop COMPLETE. |

## Dependency graph
```
Spec 01 (globals.css)
├── Spec 02 (site-header)
├── Spec 03 (site-footer)
├── Spec 04 (page.tsx) ← also needs Spec 07's new components
├── Spec 05 (hero-section)
├── Spec 06 (how-it-works)
├── Spec 07 (feature-section → integration-bar + three-protections)
├── Spec 08 (features-carousel) — highest complexity
├── Spec 09 (float-card) ← verify after Spec 07 deletes feature-section
├── Spec 10 (phone-mockup)
├── Spec 11 (pricing-section)
├── Spec 12 (faq-section)
└── Spec 13 (cta-section)
        └── ALL → Spec 14 (Playwright verification — Phase 3)
```

## Waves
| Wave | Specs | Strategy | Files |
|------|-------|----------|-------|
| 1 | 01 | Sequential (foundation) | `globals.css` |
| 2 | 02–13 | All parallel (all depend only on spec 01) | `site-header.tsx`, `site-footer.tsx`, `page.tsx`, `hero-section.tsx`, `how-it-works.tsx`, `feature-section.tsx` (delete), `integration-bar.tsx` (new), `three-protections.tsx` (new), `features-carousel.tsx`, `float-card.tsx` (delete), `phone-mockup.tsx`, `pricing-section.tsx`, `faq-section.tsx`, `cta-section.tsx` |

## Critical path
```
Spec 01 (globals.css) → Spec 08 (features-carousel — 430 lines, ARIA tabs, spring removal) → Spec 14 (verification)
```

## Document updates (apply in RETRO)
1. progress-tracker.md: add homepage redesign as active feature
2. ui-context.md: update Design System Quality Assessment (token consistency score)
3. current-issues.md: mark "Deep Ledger @theme inline block" as RESOLVED

## References
- Specs: docs/shaping/homepage-redesign/specs/ (01–14)
- Build order: docs/shaping/homepage-redesign/build-order.md
- Shape: docs/shaping/homepage-redesign/shape/homepage-redesign-shape.md
- Slices: docs/shaping/homepage-redesign/shape/homepage-redesign-slices.md
- Design prototype: docs/shaping/homepage-redesign/ShowUp Homepage (2).html
- Architecture: docs/context/architecture-context.md
- Design system: docs/context/ui-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md

---

## Prior features

### polar-subscription — COMPLETE
Polar subscription lifecycle. 14 specs, 5 waves.

### launch-truth-audit — COMPLETE
Remove false claims from landing page. 6 specs, 1 wave.

## OLD — polar-subscription detail
Polar subscription lifecycle: 4-state subscription enum, Polar Better Auth plugin, webhook handler with dedup, trial initialization, dashboard auth gating via `requireShopAuth()`, booking soft lock, paywall page, checkout interstitial, past-due banner, onboarding drip (8 emails), reconciliation, grace period emails. 14 implementation specs, 5 waves.

## OLD state
- Feature: polar-subscription
- Surface: fullstack
- Wave: 5 of 5
- Phase: COMPLETE
- Specs in scope: docs/shaping/polar-subscription/ (01–14)
- Build order: docs/shaping/polar-subscription/BUILD-ORDER.md
- Shape: docs/shaping/polar-subscription/shape/polar-subscription-shape.md
- Slices: docs/shaping/polar-subscription/shape/polar-subscription-slices.md
- Design prototypes: docs/shaping/polar-subscription/design/ (4 UI + 11 email HTML mockups)
- Spike: docs/shaping/polar-subscription/shape/spike-polar-checkout-customer.md (resolved — `createCustomerOnSignUp: true`)

## Backlog
- Waves remaining: none (all implemented and verified)
- Blocked specs: none
Launch truth audit: remove false claims, unverifiable metrics, and vaporware references from the landing page and booking page. Replace with honest, directional, structurally-true copy. 6 specs, 1 wave.

## Current state
- Feature: launch-truth-audit
- Wave: 1 of 1
- Phase: COMPLETE
- Specs in scope: docs/shaping/launch-truth-audit/specs/ (01–06)
- Build order: docs/shaping/launch-truth-audit/_build-order.md
- Design prototypes: docs/shaping/launch-truth-audit/design/ (3 interactive HTML mockups)

## Backlog
- Waves remaining: none (single wave)
- Blocked specs: none
- Design review: 3 prototypes — Slot Recovery Phone Mockup, Float Cards Directional Copy, BookingNav Simplified

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-07-21 | — | SHAPE | — | 14 specs + BUILD-ORDER pre-written. 4 UI design prototypes + 11 email prototypes. Spike resolved (createCustomerOnSignUp: true). Shape doc, slices doc, 3 wave-1 slice plans created. 5 waves defined. |
| 2026-07-21 | 1 | IMPLEMENT | — | 3 slices: 01 (schema — enum, 4 columns, dedup table, migration 0041), 02 (env vars — POLAR_ACCESS_TOKEN + POLAR_WEBHOOK_SECRET), 03 (server plugin — @polar-sh/better-auth + @polar-sh/sdk, 6 webhook stubs). `pnpm check` clean. 0 deviations. |
| 2026-07-21 | 1 | VERIFY | — | Independent verifier (fresh session). 21/21 PASS, 0 FAIL, 0 BLOCKED, 0 trajectory flags. |
| 2026-07-21 | 1 | DRIFT AUDIT | — | 1 divergence (EVOLUTION): spec 03 `createCustomerOnSignUp: false` → `true` per spike finding. Spec updated. 0 shortcuts. |
| 2026-07-21 | 1 | RETRO | — | No new patterns (foundation-first-slicing reapplied). No friction. Evolution/shortcut: 1/0 (0%). Wave 1 complete. |
| 2026-07-21 | 2 | IMPLEMENT | — | 3 slices: 04 (client plugin — `polarClient()` in auth-client.ts), 05 (webhook handler — 3 state-changing callbacks with dedup+timestamp guard, 3 no-op loggers), 06 (trial init — `subscriptionStatus: 'trialing'` + `trialEndsAt` at shop creation). `pnpm check` clean. 0 deviations. Worktrees timed out (8K+ files) — implemented directly. |
| 2026-07-21 | 2 | VERIFY | — | Independent verifier (fresh session). 19/19 PASS, 0 FAIL, 0 BLOCKED, 0 trajectory flags. |
| 2026-07-21 | 2 | DRIFT+RETRO | — | 0 divergences. No new patterns. Friction: worktree timeout (known). Wave 2 complete. |
| 2026-07-21 | 3 | IMPLEMENT | — | 4 slices: 07 (requireShopAuth — new function + 24 route replacements), 08 (booking soft lock — canceled check + unavailable card), 09 (paywall page — 2 variants + pricing toggle + checkout CTA), 12 (onboarding drip — 8 emails + resolve-outcomes hook). `pnpm check` clean. 0 deviations. |
| 2026-07-22 | 3 | VERIFY | — | Independent verifier. 41/44 PASS, 3 BLOCKED (2 design prototype, 1 messageLog schema). 2 fixes applied (phantom phone section, 5 stale test mocks). Re-verified PASS. 0 trajectory flags. |
| 2026-07-23 | 3 | DRIFT+RETRO | — | 0 divergences against remaining specs (10, 11, 13, 14). messageLog incompatibility noted — drips use messageDedup (EVOLUTION, not shortcut). Wave 3 complete. |
| 2026-07-23 | 4 | IMPLEMENT | — | 3 slices: 10 (checkout interstitial — polling client component, 2 states, server action), 11 (past-due banner — amber dismissible banner + customerPortal CTA, layout integration), 13 (reconciliation — Polar API check + DB heal on paywall page). `pnpm check` clean. 0 deviations. |
| 2026-07-23 | 5 | IMPLEMENT | — | 1 slice: 14 (grace period emails — 3 deferred emails from webhook callbacks: payment-failed, payment-recovered, subscription-ended. sendBillingEmail helper, messageDedup, outside transaction). `pnpm check` clean. 0 deviations. |
| 2026-07-23 | 4–5 | VERIFY | — | Independent verifier (fresh session). 31/33 PASS, 2 BLOCKED (design prototypes). 0 trajectory flags. |
| 2026-07-23 | ALL | DRIFT AUDIT | — | 2 divergences total, both EVOLUTION: (1) createCustomerOnSignUp false→true per spike, (2) messageLog→messageDedup for drip dedup (schema incompatibility). 0 shortcuts. |
| 2026-07-23 | ALL | RETRO | — | Architecture context updated (Polar component, requireShopAuth, subscription lifecycle, 5 new invariants, env vars). Code standards updated (3 new domain rules). Progress tracker updated. Loop COMPLETE. |

## Dependency graph
```
01-schema ─┬─► 05-webhook ◄── 03-server    03-server ◄── 02-env
           │        │                          │
           ├─► 06-trial                    04-client ◄───┘
           │        │
           ├─► 08-booking-lock             09-paywall ◄── 04-client
           │                                   │         ◄── 07-auth
           └─► 07-auth ◄── 06-trial            │
                   │                       10-interstitial ◄── 05-webhook
                   │                                        ◄── 09-paywall
                   ├─► 11-banner
                   └─► 12-drip ◄── 06-trial

13-reconciliation ◄── 03-server, 09-paywall
14-grace-emails ◄── 05-webhook, 12-drip
| 2026-07-18 | — | SHAPE | — | 6 specs + build order pre-written. 3 design prototypes. Zero inter-dependencies → single wave, all parallel. No spikes needed — string replacements + 1 component swap (Spec 02). |
| 2026-07-18 | 1 | IMPLEMENT | ~20 min | All 6 specs implemented. 0 deviations. `pnpm check` lint clean (pre-existing TS error in route.test.ts:829 only). |
| 2026-07-19 | 1 | VERIFY | — | Awaiting separate fresh session. |
| 2026-07-20 | 1 | VERIFY+DRIFT+RETRO | — | 32/32 PASS. 0 evolution / 0 shortcut. Context files updated. Loop COMPLETE. |

## Dependency graph
```
01 (hero social proof)       — independent
02 (carousel slot recovery)  — independent
03 (float cards directional) — independent
04 (CTA section cleanup)     — independent
05 (FAQ onboarding claim)    — independent
06 (BookingNav cleanup)      — independent
```
Zero inter-dependencies. All specs touch different files.

## Waves
| Wave | Specs | Strategy | Files |
|------|-------|----------|-------|
| 1 | 01–06 | All parallel (zero inter-deps) | `hero-section.tsx`, `features-carousel.tsx`, `page.tsx`, `cta-section.tsx`, `faq-section.tsx`, `booking-nav.tsx` |

## Critical path
```
No sequential chain. All specs are parallel.
Critical path = longest single spec = Spec 02 (~25 min).
```

## Document updates (apply in RETRO)
Queued in `docs/shaping/launch-truth-audit/_build-order.md`:
1. project-overview.md: §2 social proof line, §4 exclusion #8 note
2. current-issues.md: BookingNav session awareness → Resolved
3. progress-tracker.md: add feature entry
4. roadmap.md: mark "Homepage update (parked)" partially addressed

## OLD — Spec 01 (raise MAX) ─────────────────────────┐
                                              ├──► Spec 02 (remove grid-multiple)
                                              │         │
                                              │         ├──► Spec 03 (editor number input) ──► Spec 07 (grid hint)
                                              │         │
                                              │         ├──► Spec 04 (onboarding number input)
                                              │         │
                                              │         └──► Spec 06 (tests)
                                              │
                                              └──► Spec 05 (DB constraint)
```

## Waves
| Wave | Specs | Strategy | Key files |
|------|-------|----------|-----------|
| 1 | 01, 02, 03 | 01+02 parallel, 03 after 02 | schema.ts, env.ts, auth.ts, polar.ts (new) |
| 2 | 04, 05, 06 | All parallel | auth-client.ts, auth.ts (webhook logic), shop creation |
| 3 | 07, 08, 09, 12 | 07+08+12 parallel, 09 after 07 | session.ts, book/[slug]/page.tsx, billing/subscribe (new), onboarding-drips.ts (new) |
| 4 | 10, 11, 13 | All parallel | billing/processing (new), past-due-banner.tsx (new), billing/subscribe/page.tsx |
| 5 | 14 | Sequential | Auth.ts webhook deferred calls |

## Critical path
```
02-env → 03-server → 04-client → 09-paywall → 10-interstitial
  (also: 01-schema → 06-trial → 07-auth → 09-paywall)
```
5 sequential steps. Both chains converge at 09-paywall.

## Architecture context updates (apply in RETRO)
Queued in `docs/shaping/polar-subscription/BUILD-ORDER.md`:
1. architecture-context.md: Add Polar as billing engine. Add `requireShopAuth()` auth pattern. Add Polar webhook route. Add env vars.
2. code-standards.md: Document webhook handler pattern (dedup + timestamp guard). Document `requireShopAuth()` vs `requireAuth()` convention.
3. progress-tracker.md: Add polar-subscription feature entry.
4. project-overview.md: Update features list with subscription management.

## Prior features
### configurable-durations — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-18 | 1–3 | ALL | 45/45 PASS. 2 evolution / 0 shortcut. Loop COMPLETE. |

### dispute-visibility — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-17 | 1–3 | ALL | 41/41 PASS. 4 evolution / 0 shortcut. Loop COMPLETE. |

### auto-poll-fallback — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-16 | 1 | ALL | ALL PASS. 0 evolution / 0 shortcut. Single-file sweep. Loop COMPLETE. |

### payouts-not-surfaced — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-15–16 | 1 | ALL | 14/14 PASS. 0 evolution / 0 shortcut. Loop COMPLETE. |

### rebrand — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-13–14 | 1–2 | ALL | 32/32 PASS. 4 evolution / 0 shortcut. Loop COMPLETE. |

### connect-guard — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-08 | 1–2 | ALL | 19/19 PASS. 1 evolution / 0 shortcut. Loop COMPLETE. |

### no-minimum — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-07 | 1–2 | ALL | 16/16 PASS. 1 evolution / 0 shortcut. Loop COMPLETE. |

### ks-migration — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-07 | 1 | ALL | 10/10 PASS. 0 evolution / 0 shortcut. Loop COMPLETE. |

### confirmation-SMS — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-07 | 1–2 | ALL | 20/20 PASS. 0 evolution / 0 shortcut. Loop COMPLETE. |

### MCC-hardcoded — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-06 | 1–2 | ALL | 10/10 PASS. 2 evolution / 0 shortcut. Loop COMPLETE. |

### Re-engagement-email — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-05 | 1 | ALL | 7 PASS / 4 FAIL (pre-existing). 0 evolution / 0 shortcut. Loop COMPLETE. |

### inflight-payments — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-02–03 | 1–7 | ALL | 107 PASS / 0 FAIL. 8 evolution / 0 shortcut. Loop COMPLETE. |

### webhook-unaware — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-01–02 | 1–3 | ALL | 30 PASS / 0 FAIL / 3 BLOCKED. 7 evolution / 0 shortcut. Loop COMPLETE. |

### refund-state — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-01 | 1–3 | ALL | 31 PASS / 3 FAIL (test infra). 4 evolution / 1 shortcut. Loop COMPLETE. |

## References
- Specs: docs/shaping/polar-subscription/ (01–14)
- Build order: docs/shaping/polar-subscription/BUILD-ORDER.md
- Design prototypes: docs/shaping/polar-subscription/design/
- Shape: docs/shaping/polar-subscription/shape/polar-subscription-shape.md
- Slices: docs/shaping/polar-subscription/shape/polar-subscription-slices.md
- Spike: docs/shaping/polar-subscription/shape/spike-polar-checkout-customer.md
- Architecture: docs/context/architecture-context.md
- Design system: docs/design-system/
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md
