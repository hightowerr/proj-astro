# Spec: Trigger Data Queries

## Summary

Add two new data points to the dashboard page loader: no-show count and trial day. These feed the Connect card visibility gate and data-driven copy.

## Prerequisites

None — standalone query work.

## Changes

### `src/app/app/dashboard/page.tsx`

Add queries alongside the existing `unprotectedCountResult`:

```typescript
// Existing:
const unprotectedCountResult = await db.select({ count: count() })
  .from(appointments)
  .where(and(
    eq(appointments.shopId, shop.id),
    eq(appointments.depositSkipped, "connect_not_complete")
  ));

// NEW: no-show count (voided appointments)
const noShowCountResult = await db.select({ count: count() })
  .from(appointments)
  .where(and(
    eq(appointments.shopId, shop.id),
    eq(appointments.financialOutcome, "voided")
  ));

// NEW: total booking count
const bookingCountResult = await db.select({ count: count() })
  .from(appointments)
  .where(eq(appointments.shopId, shop.id));

// NEW: unique customer count
const customerCountResult = await db.select({ count: countDistinct(appointments.customerId) })
  .from(appointments)
  .where(eq(appointments.shopId, shop.id));

// NEW: trial day calculation
const trialDay = shop.trialEndsAt
  ? Math.max(0, 14 - Math.ceil((shop.trialEndsAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
  : 0;
```

### Props passed to ConnectCard

```typescript
const connectCardProps = {
  stripeOnboardingStatus: shop.stripeOnboardingStatus,
  hasServices: !!hasServicesResult,
  hasAvailability: !!hasAvailabilityResult,
  unprotectedBookingCount: unprotectedCountResult[0]?.count ?? 0,
  noShowCount: noShowCountResult[0]?.count ?? 0,          // NEW
  bookingCount: bookingCountResult[0]?.count ?? 0,        // NEW
  customerCount: customerCountResult[0]?.count ?? 0,      // NEW
  trialDay,                                                // NEW
};
```

## Performance note

These are simple indexed queries on `shopId`. Run in parallel with existing queries if needed.

## Test plan

- [ ] Verify noShowCount returns correct count for shop with voided appointments
- [ ] Verify trialDay calculates correctly (day 1 on signup, day 14 on expiry)
- [ ] Verify customerCount deduplicates by customerId
