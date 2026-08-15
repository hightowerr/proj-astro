# Feature Loop Contract

## Goal
Implement all specs in deferred-connect (3 waves). Verify each independently.
Audit drift with zero unresolved divergences. Log the retrospective.

## Current state
- Feature: deferred-connect
- Surface: fullstack
- Wave: 3 of 3
- Phase: COMPLETE
- Specs in scope: shaping/deferred-connect/ (01–08)
- Build order: shaping/deferred-connect/BUILD-ORDER.md
- Design prototypes: shaping/deferred-connect/design/ (3 HTML mockups)
- Shape: shaping/deferred-connect/shape/deferred-connect-shape.md
- Slices: shaping/deferred-connect/shape/deferred-connect-slices.md

## Wave plan
| Wave | Specs | Status |
|------|-------|--------|
| 1 | 01 prefill enhancement, 02 trigger data queries, 06 prompt events schema | Complete |
| 2 | 03 connect card visibility gate, 04 data-driven copy | Complete |
| 3 | 05 appointments banner alignment, 07 prompt event logging, 08 drip alignment | Complete |

## Backlog
- Waves remaining: none
- Deferred specs: none
- Blocked specs: none
- All phases complete: SHAPE → IMPLEMENT → VERIFY → DRIFT AUDIT → RETRO

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-08-15 | — | SHAPE | — | 8 specs pre-written with BUILD-ORDER, 3 design prototypes. Shape doc, slices doc, 8 slice plans created. No spikes needed (wayfinder #49 resolved all unknowns). |
| 2026-08-15 | 1 | IMPLEMENT | — | 3 slices: spec 01 (prefill — business_type, individual fields, product_description on stripe.accounts.create), spec 02 (trigger data — noShowCount, bookingCount, customerCount, trialDay added to dashboard), spec 06 (schema — connectPromptEvents table, 2 enums, migration 0047). `pnpm check` clean. 0 deviations. eslint ignores added for shaping/ directory (design prototype JS). |
| 2026-08-15 | 2 | IMPLEMENT | — | 1 slice combining specs 03+04: visibility gate + data-driven copy in connect-card.tsx. Trigger condition (noShowCount > 0 OR trialDay >= 7) gates card visibility. 3 tiers: amber no-show (endowment→loss→near-miss), navy day-7 (endowment→loss), navy 0-bookings edge case. CTA text changed to "Enable deposit protection". `pnpm check` clean. 0 deviations. |
| 2026-08-15 | 3 | IMPLEMENT | — | 3 slices: spec 05 (appointments banner gated behind triggerFired), spec 07 (ConnectPromptLogger + ConnectPromptCta client components, POST /api/connect-prompt-event with shown dedup), spec 08 (Day 3 drip replaced — "connect-stripe" → "value-check-in", CTA to dashboard not Stripe). `pnpm check` clean. 1 deviation: Date.now() purity lint — extracted getTrialDay() helper function in both dashboard and appointments pages. |
| 2026-08-15 | all | VERIFY | — | Independent verifier. 31/33 PASS, 0 FAIL, 2 BLOCKED (Stripe test keys). 3 low-severity trajectory flags. 1 FAIL (NEXT_REDIRECT catch) found and fixed during verify. Verdict: PASS WITH FLAGS. |
| 2026-08-15 | all | DRIFT AUDIT | — | 5 divergences: 4 evolution (D1 raw SQL count, D2 sequential guards, D3 heading copy, D5 client component split), 1 shortcut (D4 no shared trigger helper). Ratio 20%. |
| 2026-08-15 | — | RETRO | — | 1 pattern extracted (rsc-client-island). Friction: 4 signals (3 low, 1 medium — medium FIXED during verify). 1 shortcut logged as tech debt. Architecture context updated (§4 route, §5 content model). Loop COMPLETE. |

## Dependency graph
```
01 (prefill enhancement)          — independent
02 (trigger data queries)         — independent
06 (prompt events schema)         — independent
├── 03 (visibility gate)          — depends on 02
│   ├── 04 (data-driven copy)     — depends on 02, 03
│   ├── 05 (banner alignment)     — depends on 03
│   ├── 07 (prompt event logging) — depends on 03, 06
│   └── 08 (drip alignment)       — depends on 03
```

## Critical path
```
02 (trigger data) → 03 (visibility gate) → 04 (data-driven copy)
```
Longest sequential chain: 3 specs across 3 waves.

## Architecture context updates needed (apply in RETRO)
Queued in `shaping/deferred-connect/BUILD-ORDER.md` § Document Updates Needed:
1. architecture-context.md § Key Flows: Add trigger conditions, document the visibility gate, add `connect_prompt_events` table to schema reference
2. architecture-context.md § Cron Schedule: Note that `connect-reengagement` cron is NOT in vercel.json
3. architecture-context.md § Non-Obvious Routes: Add `/api/connect-prompt-event` route
4. product-rules.md § Connect Onboarding: Add deferred prompting rules
5. product-rules.md § Tripwires: Add 3 kill conditions from wayfinder #54
6. progress-tracker.md: Add deferred-connect feature entry
7. feature-loop-contract.md: Update timeline on completion

## References
- Specs: shaping/deferred-connect/ (01–08)
- Build order: shaping/deferred-connect/BUILD-ORDER.md
- Shape: shaping/deferred-connect/shape/deferred-connect-shape.md
- Design prototypes: shaping/deferred-connect/design/ (3 HTML mockups)
- Architecture: docs/context/architecture-context.md
- Design system: docs/context/ui-context.md
- Progress: docs/context/progress-tracker.md
- Issues: docs/context/current-issues.md
- Signals: docs/signals/
- Work log: docs/loops/work-log.md

## Pre-loop Decision Gate

Before starting a new feature loop, assess fog level from the A3 output:

| Indicator | Low fog (→ grill → spec) | High fog (→ Wayfinder → spec) |
|-----------|--------------------------|-------------------------------|
| "Needs evidence" markers (A3 §C) | 0–2 | 3+ |
| POC clarity (A3 §G) | Clear or 1-step track-back | Unclear, multi-step |
| Clarifying questions (A3 §I) | ≤3 | 4+ |
| Competing approaches | 0–1 | 2+ |
| External dependencies needing investigation | 0 | 1+ |

**Rule:** If any two high-fog indicators are true → use [[wayfinder|Wayfinder]] map before writing specs. See [[feature-loop-systems-review|Feature Loop Systems Review § Wayfinder Integration]] for full details.

---

## Prior features

### sooner-alert — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-08-07–08 | 1–6 | ALL | 12 specs. 1 evolution / 2 shortcuts (post-fix 33%). Loop COMPLETE. |

### virtual-services — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-31–08-02 | 1–2 | ALL | 10 specs. 12 divergences (7 evolution / 5 shortcut, 42%). Loop COMPLETE. |

### homepage-redesign — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-28–29 | 1–2 | ALL | 14 specs. 3 evolution / 0 shortcut. Loop COMPLETE. |

### polar-subscription — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-21–23 | 1–5 | ALL | 14 specs. 2 evolution / 0 shortcut. Loop COMPLETE. |

### launch-truth-audit — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-19–20 | 1 | ALL | 6 specs. 0 evolution / 0 shortcut. Loop COMPLETE. |

### configurable-durations — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-18 | 1–3 | ALL | 7 specs. 2 evolution / 0 shortcut. Loop COMPLETE. |

### dispute-visibility — COMPLETE
| Date | Wave | Phase | Notes |
|------|------|-------|-------|
| 2026-07-17 | 1–3 | ALL | 7 specs. 4 evolution / 0 shortcut. Loop COMPLETE. |

### Earlier features
auto-poll-fallback, payouts-not-surfaced, rebrand, connect-guard, no-minimum, ks-migration, confirmation-SMS, MCC-hardcoded, Re-engagement-email, inflight-payments, webhook-unaware, refund-state, stripe-connect, design-consistency — all COMPLETE.
