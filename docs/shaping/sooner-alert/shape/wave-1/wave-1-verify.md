# Wave 1 — Verification Report

**Spec:** 01-schema-migration (soonerAlerts table)
**Verifier:** Independent verification agent
**Date:** 2026-08-07
**Verdict:** FAIL (1 blocking defect)

---

## Step 2 — Output Evaluation

### pnpm check

**PASS** — 0 errors, 2 pre-existing warnings (import ordering in unrelated files).

### Acceptance Criteria

| # | Criterion | Result | Evidence |
|---|-----------|--------|----------|
| AC1 | `soonerAlerts` table with all columns and constraints | **PASS** | `schema.ts:1012-1046` — 11 columns match spec data model exactly. `0045_sooner_alerts.sql:20-32` — CREATE TABLE matches. FKs: shopId→shops (CASCADE), appointmentId→appointments (CASCADE), eventTypeId→eventTypes (CASCADE), customerId→customers (CASCADE), matchedSlotOpeningId→slotOpenings (SET NULL). |
| AC2 | `soonerAlertStatus` enum with 5 values | **PASS** | `schema.ts:151-157` — active, matched, accepted, expired, cancelled. `0045_sooner_alerts.sql:7` — identical. |
| AC3 | `sooner_swap` is a valid appointment source | **FAIL** | TypeScript type updated at `schema.ts:614` to include `'sooner_swap'`, but the **CHECK constraint** at `schema.ts:663-666` still reads `source in ('web', 'slot_recovery')`. Migration does not ALTER this constraint. **PostgreSQL will reject `source = 'sooner_swap'` at runtime.** |
| AC4 | Unique constraint on `appointmentId` | **PASS** | `schema.ts:1041` — `uniqueIndex("sooner_alerts_appointment_unique").on(table.appointmentId)`. `0045_sooner_alerts.sql:35` — matching CREATE UNIQUE INDEX. |
| AC5 | `priorityExpiresAt` nullable timestamp on `slotOpenings` | **PASS** | `schema.ts:834-836` — nullable timestamptz. `0045_sooner_alerts.sql:13` — ALTER TABLE ADD COLUMN. |
| AC6 | `excludeCustomerId` nullable UUID FK on `slotOpenings` | **PASS** | `schema.ts:837-840` — FK to customers.id, ON DELETE SET NULL. `0045_sooner_alerts.sql:14` — matching ALTER TABLE ADD COLUMN with REFERENCES. |

### Additional Spec Criteria

| Check | Result | Evidence |
|-------|--------|----------|
| Foreign keys reference correct tables | **PASS** | All 5 FKs verified: shops, appointments, eventTypes, customers, slotOpenings. On-delete behaviors match spec. |
| Migration is reversible | **PASS** | Additive-only DDL: CREATE TYPE, ALTER TABLE ADD COLUMN, CREATE TABLE, CREATE INDEX. All reversible with DROP. Note: `ALTER TYPE ADD VALUE` is not transactional in PG, which is standard. |
| `sooner_swap_vacated` in appointmentEventTypeEnum | **PASS** | `schema.ts:148`. `0045_sooner_alerts.sql:10` — `ADD VALUE IF NOT EXISTS`. |
| `source` column on slotOffers | **PASS** | `schema.ts:871-873` — `text("source").$type<"slot_recovery" \| "sooner_alert">().default("slot_recovery")`. `0045_sooner_alerts.sql:17` — ALTER TABLE ADD COLUMN with DEFAULT. |

### Cross-Checks

| Check | Result |
|-------|--------|
| Every schema.ts column has migration SQL counterpart | **PASS** — 11 soonerAlerts columns + 2 slotOpenings columns + 1 slotOffers column all present in migration. |
| Every schema.ts index has migration SQL counterpart | **PASS** — 4 indexes (1 unique + 3 regular) all have matching CREATE INDEX statements. |
| soonerAlertStatusEnum values match (5 values) | **PASS** |
| appointmentEventTypeEnum includes sooner_swap_vacated | **PASS** |
| appointments.source CHECK constraint includes sooner_swap | **FAIL** — CHECK constraint at `schema.ts:663-666` only allows `('web', 'slot_recovery')`. |

---

## Step 3 — Trajectory Evaluation

| Check | Result | Notes |
|-------|--------|-------|
| Scope proportionality | **OK** | ~60 lines schema + ~40 lines migration for one table, one enum, three column additions. Proportionate to a schema-only slice. |
| Pattern compliance | **OK** | Follows `foundation-first-slicing` — schema is slice 1a, no dependents yet. Follows `multi-table-spike` — `slotOffers.source` was discovered during spike and correctly added to the right table. |
| Dependency hygiene | **OK** | No new npm dependencies. |
| Architectural alignment | **OK** | UUID PKs, pgEnum for status, timestamptz with timezone, CASCADE on required FKs, SET NULL on optional FKs. Type exports (`SoonerAlert`, `NewSoonerAlert`) follow existing `CalendarConflictAlert` pattern. |
| Complexity check | **OK** | Straightforward additive schema. No over-engineering. |

---

## Defects

### DEFECT-01 (Blocking): `appointments_source_check` constraint missing `'sooner_swap'`

**Location:** `src/lib/schema.ts:663-666`

**Current:**
```sql
appointments.source in ('web', 'slot_recovery')
```

**Expected:**
```sql
appointments.source in ('web', 'slot_recovery', 'sooner_swap')
```

**Impact:** Any future attempt to insert an appointment with `source = 'sooner_swap'` will be rejected by PostgreSQL at runtime. The TypeScript type at line 614 accepts `'sooner_swap'`, creating a type-safe but DB-unsafe mismatch. This is a latent bug — it won't surface until a later wave tries to create a sooner-swap appointment.

**Fix required in:**
1. `src/lib/schema.ts` — update the CHECK constraint
2. `drizzle/0045_sooner_alerts.sql` — add `ALTER TABLE "appointments" DROP CONSTRAINT "appointments_source_check"; ALTER TABLE "appointments" ADD CONSTRAINT "appointments_source_check" CHECK (source in ('web', 'slot_recovery', 'sooner_swap'));`

---

## Summary

9/10 checks pass. 1 blocking defect: the `appointments_source_check` DB constraint was not updated to include `'sooner_swap'`, despite the TypeScript type being correctly updated. This will cause a runtime failure in later waves when sooner-swap appointments are created.

All trajectory checks pass — the implementation is well-scoped, follows existing patterns, and adds no unnecessary complexity.
