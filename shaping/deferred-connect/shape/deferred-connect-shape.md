# Deferred Connect Onboarding — Shape

## Summary

Defer the Connect card and related prompts until a behavioural trigger fires. Replace the immediate post-setup nudge with data-driven copy that uses endowment-then-loss framing.

## Requirements

| ID | Requirement |
|----|-------------|
| R0 | Prefill 5 Stripe KYC fields to reduce onboarding from ~10 min to ~2 min |
| R1 | Surface no-show count, booking count, customer count, and trial day on the dashboard |
| R2 | Hide the Connect card until a trigger fires (first no-show OR trial day >= 7) |
| R3 | Replace generic copy with data-driven endowment-then-loss structure |
| R4 | Align the appointments page banner with the same trigger logic |
| R5 | Create a `connect_prompt_events` table for observation-based measurement |
| R6 | Log `shown` and `clicked` events on the Connect card |
| R7 | Replace the premature Day 3 Connect drip with a value-reinforcement email |

## Shape Selected

Single shape — no alternatives evaluated. The wayfinder map (#49) resolved all 5 decisions before shaping began. Specs are pre-written with design prototypes.

## Spikes

No spikes needed. All technical unknowns resolved in wayfinder decisions #50–#54.

## Fit Check

All 8 requirements map to existing files and patterns. No new dependencies. No payment flow changes (invariant #16 preserved). Schema change is additive (1 new table, 0 existing table modifications).

## References

- Wayfinder map: GitHub issue #49 (5 decisions, all closed)
- Specs: `shaping/deferred-connect/01–08`
- Build order: `shaping/deferred-connect/BUILD-ORDER.md`
- Design prototypes: `shaping/deferred-connect/design/` (3 HTML mockups)
