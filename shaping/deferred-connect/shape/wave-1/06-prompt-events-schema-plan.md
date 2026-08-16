# Slice Plan: 06 — Prompt Events Schema

## Spec

`shaping/deferred-connect/06-prompt-events-schema.md`

## Acceptance Criteria

1. The `connect_prompt_events` table exists with columns: `id`, `shop_id`, `event_type`, `trigger_type`, `created_at`.
2. The `connect_prompt_event_type` enum has values `shown` and `clicked`.
3. The `connect_prompt_trigger` enum has values `no_show` and `day_7_fallback`.
4. Migration runs cleanly.
5. Cascade delete works when shop is deleted.

## Files to Modify

- `src/lib/schema.ts`
- New migration file via `pnpm drizzle-kit generate`

## Dependencies

None.
