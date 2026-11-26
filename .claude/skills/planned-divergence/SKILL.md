---
name: planned-divergence
description: Record a deliberate departure from the spec or plan in the slice plan before implementing, with its reason. Use when implementation finds a better structure than the plan named, so the drift audit classifies it without argument.
---

# Record planned divergence in the slice plan

An implementation that improves on its plan is normal and good. An implementation that improves on its
plan *silently* costs an argument later: the drift audit cannot tell a better approach from a shortcut,
and the person classifying it was not in the room.

## Use this when

You are about to depart from the plan's named file, export, shape, or approach — during IMPLEMENT, or
when a VERIFY flag forces a fix the plan never anticipated.

## Do

1. **Add a "Deviations recorded at IMPLEMENT" table to the slice plan**, before the work lands.
2. **One row per divergence**: what changed, and why in one sentence.
3. **State whether any business rule or criterion moved.** "All are structural, no criterion moved" is
   the sentence that keeps the gate standing. If one did move, it is a decision owed, not a deviation.
4. **Keep the table even after the plan's own tables are corrected.** The audit reads the history, not
   just the end state.

## Payoff

The drift audit classifies each row as EVOLUTION or SHORTCUT directly from the reason, with no
reconstruction. Rows written honestly also make the shortcut count trustworthy, which is the number the
quality ratchet watches.

## Evidence

- manage-link (#164): eight rows written at IMPLEMENT; the audit classified all eight and found exactly
  one shortcut, with no argument.
- resend-emails wave 1: the audit cited the plan directly.
