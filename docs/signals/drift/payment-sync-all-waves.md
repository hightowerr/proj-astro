# Drift — payment-sync (#241), waves 1 and 2

Audited 2026-12-29 at `12f7daf` plus the VERIFY flags (`docs/shaping/payment-sync/verify.md`), against UC-8,
UC-2 and both plans with their deviation tables.

| # | Spec or plan | What diverged | Layer | Classification | Action | Why |
|---|---|---|---|---|---|---|
| D1–D7 | V1 plan | Rows 1 to 7 of the V1 deviation table: P1 delegates to the webhook handler, the refund in the shared module, the sweep order and zero-age rule, the page helper, the rewritten route test, the dead button, final states only. | PLAN | EVOLUTION | plan edits (V1 rows 1–7) | Each kept one implementation or fixed a defect a criterion found. |
| D8–D12 | V2 plan | Rows 1 to 5 of the V2 deviation table: resume path, extracted helper and component, simulator kept, copy split, AC-140 extended. | PLAN | EVOLUTION | plan edits (V2 rows 1–5) | Each followed H1 or made a criterion testable. |
| D13 | V2 plan, UC-8 BR-13 | The status poll spent the booking-create rate-limit budget; under enforce mode, polls from the sixth second got 429 (F1). | PLAN | SHORTCUT | fixed: own counter `rl:paystatus:ip`, 30 a minute | The plan said "rate-limited like the booking routes" without checking the poll count against the cap. |
| D14 | UC-8 BR-14, AC-136 | AC-136 did not exercise the outer guard: a failing batch query was untested (F2). | SPEC | SHORTCUT | AC-136 extended | The criterion tested the inner catch and assumed the outer. |
| D15 | UC-8 BR-13, AC-137 | No criterion pinned the booking form's call to the wait, or the pages' sweep before their reads (F3). | SPEC | SHORTCUT | AC-137 and AC-140 extended with call-site assertions | The helper was extracted for testing and the call site left unpinned. |
| D16 | Anchored guard | `criteria-isolation` could not see single-quoted test names (F4). | PLAN | SHORTCUT | regex accepts either quote | The guard predates any single-quoted criterion. |
| D17 | V1 deviation 7 | A lost payment-failed webhook is not recovered by a pull (F5). | PLAN | EVOLUTION | follow-up #246 | Stated and scoped at IMPLEMENT; no #241 rule asks for it. |

## Ratio

- PLAN: 15 divergences, 13 EVOLUTION, 2 SHORTCUT. SPEC: 2 divergences, 2 SHORTCUT.
- All: 4 SHORTCUT of 17, 24 percent. Under the 50 percent flag.

## Follow-through

- D13 to D16 change code and criteria after VERIFY, so the wave returns to a narrow RE-VERIFY.
- D14 and D15 extend AC-136, AC-137 and AC-140 without changing their wording, so no gate reset.
