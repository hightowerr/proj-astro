# Friction: availability form mixed `textDecoration` shorthand

**Loop:** availability-save-feedback, V2 (2026-10-06).
**Layer:** CODEBASE. **Root cause:** pre-existing inline style, surfaced by the slice.

## What happened

The day-row time inputs set `textDecoration` (shorthand) and `textDecorationColor`
(longhand) together. V2 made the inputs controlled, so each toggle re-renders the
row. React then warned: mixing shorthand and non-shorthand for one property can
cause styling bugs.

## Resolution

Replaced `textDecoration` with `textDecorationLine` on both inputs. The strike
color stays. The visual is identical. The warning is gone.

## Lesson

Making an uncontrolled input controlled can surface latent render-time warnings.
Prefer longhand style properties when a sibling longhand is already set.
