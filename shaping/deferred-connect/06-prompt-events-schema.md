# Spec: Prompt Events Schema

## Summary

Create a lightweight `connect_prompt_events` table to log when the Connect card is shown and clicked. Supports the observation-based measurement plan from wayfinder #54.

## Prerequisites

None — standalone schema work.

## Changes

### `src/lib/schema.ts`

```typescript
export const connectPromptEventTypeEnum = pgEnum("connect_prompt_event_type", [
  "shown",
  "clicked",
]);

export const connectPromptTriggerEnum = pgEnum("connect_prompt_trigger", [
  "no_show",
  "day_7_fallback",
]);

export const connectPromptEvents = pgTable(
  "connect_prompt_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    shopId: uuid("shop_id")
      .notNull()
      .references(() => shops.id, { onDelete: "cascade" }),
    eventType: connectPromptEventTypeEnum("event_type").notNull(),
    triggerType: connectPromptTriggerEnum("trigger_type").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("connect_prompt_events_shop_id_idx").on(table.shopId),
  ]
);
```

### Migration

Generate via `pnpm drizzle-kit generate`. Single table addition, no data migration.

### Query for manual analysis (from wayfinder #54)

```sql
SELECT trigger_type,
       COUNT(*) FILTER (WHERE event_type = 'shown') AS shown,
       COUNT(*) FILTER (WHERE event_type = 'clicked') AS clicked,
       AVG(EXTRACT(EPOCH FROM (
         (SELECT MIN(e2.created_at) FROM connect_prompt_events e2
          WHERE e2.shop_id = e.shop_id AND e2.event_type = 'clicked')
         - e.created_at
       ))/3600) AS avg_hours_to_click
FROM connect_prompt_events e
WHERE event_type = 'shown'
GROUP BY trigger_type;
```

## Test plan

- [ ] Migration runs cleanly
- [ ] Insert and query events in test
- [ ] Cascade delete works when shop is deleted
