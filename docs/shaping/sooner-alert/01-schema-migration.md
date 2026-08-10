# Spec 01: Schema Migration — `soonerAlerts` Table

**Wave:** 1 | **Depends on:** none

## What

New `soonerAlerts` table and migration. Add `sooner_swap` as an appointment source value to distinguish system-initiated cancellations from customer-initiated ones.

## Why

B1: "No current mechanism to identify which occupied slots could serve a top-tier customer's same product/service need." The schema underpins all Sooner Alert functionality — every other spec depends on this.

## Data Model

### New table: `soonerAlerts`

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid pk | |
| `shopId` | uuid fk → shops | |
| `appointmentId` | uuid fk → appointments | The alert holder's EXISTING appointment (the one they want to move earlier) |
| `eventTypeId` | uuid fk → eventTypes | Service type to match against cancellations |
| `customerId` | uuid fk → customers | The top-tier customer who registered the alert |
| `status` | enum: `active \| matched \| accepted \| expired \| cancelled` | State machine below |
| `matchedSlotOpeningId` | uuid fk → slotOpenings, nullable | Set when a matching cancellation creates a slot opening |
| `createdAt` | timestamptz | |
| `matchedAt` | timestamptz, nullable | When a matching opening was found |
| `acceptedAt` | timestamptz, nullable | When the customer accepted the swap |
| `expiredAt` | timestamptz, nullable | When the offer expired unanswered |

**Unique constraint:** `(appointmentId)` — one alert per appointment.

### State machine

```
active ──→ matched  (cancellation creates matching opening)
       ──→ expired  (original appointment date passes without match)
       ──→ cancelled (customer cancels alert or cancels appointment)

matched ──→ accepted (customer replies YES)
        ──→ expired  (30-min priority window lapses)
```

### Appointment source extension

Add `sooner_swap` to the `appointmentSource` values alongside existing `booking` and `slot_recovery`. This tags both:
- The NEW earlier appointment (source: `sooner_swap`)
- The appointment event on the CANCELLED original (type: `sooner_swap_vacated`)

## Files

| File | Change |
|------|--------|
| `src/lib/schema.ts` | Add `soonerAlerts` table definition + `soonerAlertStatus` pgEnum + `sooner_swap` to appointment source |
| `drizzle/XXXX_sooner_alerts.sql` | Migration |

## Acceptance criteria

- [ ] `soonerAlerts` table created with all columns and constraints
- [ ] `soonerAlertStatus` enum exists with 5 values
- [ ] `sooner_swap` is a valid appointment source
- [ ] Unique constraint on `appointmentId` prevents duplicate alerts
- [ ] Foreign keys reference correct tables
- [ ] Migration is reversible
