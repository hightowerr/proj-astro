# Spec 01: Schema Migration — `isVirtual` + `meetLink`

**Wave:** 1 | **Depends on:** none

## What

Add two columns via Drizzle migration:

1. `isVirtual boolean DEFAULT false NOT NULL` on `eventTypes`
2. `meetLink text` (nullable) on `appointments`

## Why

`isVirtual` marks a service as virtual (D9 — per service, not per appointment). `meetLink` stores the Google Meet URI per booking (D10 — denormalized so every downstream consumer reads from the appointment row, independent of Calendar OAuth state).

## Files

| File | Change |
|------|--------|
| `src/lib/schema.ts` (L331-373, eventTypes) | Add `isVirtual: boolean("is_virtual").default(false).notNull()` |
| `src/lib/schema.ts` (L554-661, appointments) | Add `meetLink: text("meet_link")` |
| `drizzle/migrations/` | Generated migration file |

## Acceptance criteria

- [ ] `isVirtual` column exists on `eventTypes`, defaults to `false`
- [ ] `meetLink` column exists on `appointments`, nullable
- [ ] Migration runs cleanly on existing data (all existing services become `isVirtual = false`)
- [ ] TypeScript types updated — `eventTypes.$inferSelect` includes `isVirtual`, `appointments.$inferSelect` includes `meetLink`
