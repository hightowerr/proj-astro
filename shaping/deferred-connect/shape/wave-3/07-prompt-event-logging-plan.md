# Slice Plan: 07 — Prompt Event Logging

## Spec

`shaping/deferred-connect/07-prompt-event-logging.md`

## Acceptance Criteria

1. First dashboard load after trigger logs one `shown` event.
2. Second dashboard load logs no duplicate `shown` event.
3. Click CTA logs `clicked` event with correct trigger type.
4. Logging failure does not block page render or redirect.

## Files to Modify

- `src/components/dashboard/connect-card.tsx` (add client-side logging calls)
- New: `src/app/api/connect-prompt-event/route.ts`

## Dependencies

- 03 — Connect card visibility gate
- 06 — Prompt events schema
