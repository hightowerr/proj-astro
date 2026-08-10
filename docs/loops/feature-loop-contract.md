# Feature Loop Contract

## Goal
Implement all specs in sooner-alert (6 waves). Verify each independently.
Audit drift with zero unresolved divergences. Log the retrospective.

## Current state
- Feature: sooner-alert
- Surface: fullstack
- Wave: 6 of 6
- Phase: COMPLETE
- Specs in scope: docs/shaping/sooner-alert/ (01–12)
- Build order: docs/shaping/sooner-alert/_build-order.md
- Design prototypes: docs/shaping/sooner-alert/design/ (5 HTML prototypes)
- Design review: docs/shaping/sooner-alert/design-review.md (COMPLETE — all gaps resolved)
- ADR: docs/adr/0001-sooner-alert-general-preference-not-slot-watching.md
- Shape: docs/shaping/sooner-alert/shape/sooner-alert-shape.md
- Slices: docs/shaping/sooner-alert/shape/sooner-alert-slices.md

## Wave plan
| Wave | Specs | Status |
|------|-------|--------|
| 1 | 01 schema migration | Complete |
| 2 | 02 register/cancel API, 04 cancellation matching, 09 score exemption, 12 dashboard visibility | Complete |
| 3 | 03 manage page UI, 05 priority window, 06 sooner alert SMS | Complete |
| 4 | 07 accept sooner alert, 11 sooner alert expiry | Complete |
| 5 | 08 sooner swap execution | Complete |
| 6 | 10 vacancy guard | Complete |

## Backlog
- Waves remaining: none
- Deferred specs: none (03 and 12 implemented 2026-08-08)
- Blocked specs: none

## Timeline
| Date | Wave | Phase | Duration | Notes |
|------|------|-------|----------|-------|
| 2026-08-07 | — | SHAPE | 1 session | 12 specs + build order + design review + ADR pre-written. 5 design prototypes. Shape doc, slices doc, 12 slice plans created. 4 spikes run. Spike findings: appointments.source is text (not enum), slotOffers needs source column, appointmentEventTypeEnum needs sooner_swap_vacated. |
| 2026-08-07 | 1 | IMPLEMENT | — | 1 slice: spec 01 (schema — soonerAlerts table, soonerAlertStatus enum, sooner_swap_vacated event type, priorityExpiresAt + excludeCustomerId on slotOpenings, source on slotOffers, migration 0045). `pnpm check` clean. 0 deviations. |
| 2026-08-07 | 2 | IMPLEMENT | — | 3 of 4 slices: spec 02 (register/cancel API — POST/DELETE at manage/[token]/sooner-alert, tier gate, new queries/sooner-alerts.ts), spec 04 (cancellation matching — findMatchingSoonerAlert inserted between slot opening creation and offer loop trigger, priority window set on match), spec 09 (score exemption — NOT EXISTS sooner_swap_vacated filter added to both scoring.ts and no-show-scoring.ts). `pnpm check` clean. 0 deviations. Spec 12 deferred (UI-heavy). |
| 2026-08-07 | 1 | VERIFY | — | Independent verifier. 9/10 PASS. DEFECT-01: appointments_source_check constraint missing 'sooner_swap'. Fixed: schema.ts + migration updated with DROP/ADD constraint. |
| 2026-08-07 | 2 | VERIFY | — | Independent verifier. 17/17 PASS. 1 trajectory flag: forward-building 3 query functions for future waves. Root cause: AGENT. Friction logged. Verdict: PASS WITH FLAGS. |
| 2026-08-07 | 3 | IMPLEMENT | — | 2 of 3 slices: spec 05 (priority window guard in offer-loop route + cancel-clears-priority in cancelSoonerAlert), spec 06 (sooner alert SMS built inline in matching block + sooner_alert slot offer creation). Spec 03 deferred (UI). `pnpm check` clean. 0 deviations. |
| 2026-08-07 | 4 | IMPLEMENT | — | 2 slices: spec 07 (acceptSoonerAlert function in slot-recovery.ts, inbound handler branches on offer.source, confirmation SMS, triggers executeSoonerSwap), spec 11 (expire-offers cron extended with expireMatchedAlerts + expireStaleAlerts, re-triggers offer loop for freed openings). `pnpm check` clean. 0 deviations. |
| 2026-08-07 | 5 | IMPLEMENT | — | 1 slice: spec 08 (new sooner-swap.ts — cancel original, refund deposit, delete calendar event, insert sooner_swap_vacated event, create vacancy slot opening). `pnpm check` clean. 0 deviations. |
| 2026-08-07 | 6 | IMPLEMENT | — | 1 slice: spec 10 (vacancy guard — excludeCustomerId filter in getEligibleCustomers, vacancy slot opening with exclusion in executeSoonerSwap). `pnpm check` clean. 0 deviations. |
| 2026-08-08 | 2-3 | IMPLEMENT | — | 2 deferred UI slices: spec 03 (manage page sooner alert toggle — 10 states, tier gate, optimistic toggle, matched/swap states), spec 12 (appointment detail badges + timeline block, slot recovery swap count pill, ledger vacated row status). `pnpm check` clean. 0 deviations. |
| 2026-08-08 | 3-6 | VERIFY | — | Backend: 35/36 PASS, 1 gap (SMS segment). F1 fixed (calendar validation). UI: 4 fixes applied (unicode escape, query scope, ledger filter, deposit text). State 4A descoped (no polling infra). |
| 2026-08-08 | all | DRIFT AUDIT | — | 6 divergences: 1 evolution (D4 — swap pill on appointments page not dashboard), 5 shortcuts (D1 4A descoped, D2 inline SMS, D3 segment check, D5 row SWAP tags, D6 ledger cross-link). Ratio 83% — FLAGGED. |
| 2026-08-08 | — | FIX D2/D3/D6 | — | 3 shortcuts fixed: SMS templates extracted to messages.ts + 160-char segment check + vacated ledger cross-links. Post-fix ratio: 33%. |
| 2026-08-08 | — | RETRO | — | 0 new patterns. 3 friction signals (calendar validation gap, inline SMS, forward-building). Architecture context updated (§5 content model, §6 sooner alert lifecycle, §7 sooner alert flow, §10 invariants 27-28, §4 cron). Loop COMPLETE. |

## Dependency graph
```
01 (schema migration)                        — independent
├── 02 (register/cancel API)                 — depends on 01
│   └── 03 (manage page UI)                  — depends on 02
├── 04 (cancellation matching)               — depends on 01
│   ├── 05 (priority window)                 — depends on 04
│   │   └── 11 (expiry)                      — depends on 05
│   └── 06 (Sooner Alert SMS)                — depends on 04
│       └── 07 (accept Sooner Alert)         — depends on 06
│           └── 08 (Sooner Swap execution)   — depends on 07
│               └── 10 (vacancy guard)       — depends on 08
├── 09 (score exemption)                     — depends on 01
└── 12 (dashboard visibility)                — depends on 01
```

## Critical path
```
01 (schema) → 04 (matching) → 06 (SMS) → 07 (accept) → 08 (swap execution) → 10 (vacancy guard)
```
Longest sequential chain: 6 specs across 6 waves.

## Architecture context updates needed (apply in RETRO)
Queued in `docs/shaping/sooner-alert/_build-order.md` § Document Updates Needed:
1. architecture-context.md §5: Add `Sooner Alerts` content model row
2. architecture-context.md §6: Add Sooner Alert lifecycle state machine
3. architecture-context.md §7: Add Sooner Alert + Sooner Swap key flow
4. architecture-context.md §10: Add invariants 27 (score-neutral swaps) and 28 (vacancy guard exclusion)
5. architecture-context.md §4: Update expire-offers cron description
6. progress-tracker.md: Add sooner-alert feature entry
7. roadmap.md: Add to Shaped section

## References
- Specs: docs/shaping/sooner-alert/ (01–12)
- Build order: docs/shaping/sooner-alert/_build-order.md
- Design review: docs/shaping/sooner-alert/design-review.md
- ADR: docs/adr/0001-sooner-alert-general-preference-not-slot-watching.md
- Problem definition: docs/shaping/sooner-alert/problem-definition-backfill-booking.md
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
