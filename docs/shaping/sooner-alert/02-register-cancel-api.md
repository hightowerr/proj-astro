# Spec 02: Register / Cancel Sooner Alert API

**Wave:** 2 | **Depends on:** 01 (schema)

## What

Two manage-token-authenticated endpoints for creating and cancelling a Sooner Alert on an existing appointment.

## Why

ADR-0001: "registration happens post-booking on the manage page." End-customers need an API to express the preference. Tier gate ensures only top-tier customers can register.

## Endpoints

### `POST /api/manage/[token]/sooner-alert`

1. Validate manage token → get appointment
2. Load customer score/tier for that shop
3. **Gate:** tier must be `top`. Return 403 if not.
4. **Gate:** appointment must be `status=booked` and `startsAt > now`. Return 400 if not.
5. **Gate:** no existing active alert for this appointment. Return 409 if exists.
6. Look up `eventTypeId` from the appointment
7. Insert `soonerAlerts` row (status: `active`)
8. Return 201 with alert ID and status

### `DELETE /api/manage/[token]/sooner-alert`

1. Validate manage token → get appointment
2. Find active alert for this appointment
3. Set status to `cancelled`
4. Return 200

## Files

| File | Change |
|------|--------|
| `src/app/api/manage/[token]/sooner-alert/route.ts` | New file — POST + DELETE handlers |
| `src/lib/queries/sooner-alerts.ts` | New file — `createSoonerAlert()`, `cancelSoonerAlert()`, `getActiveSoonerAlert()` |

## Acceptance criteria

- [ ] POST creates alert for top-tier customer with valid booked appointment
- [ ] POST returns 403 for non-top-tier customers
- [ ] POST returns 400 for cancelled/past appointments
- [ ] POST returns 409 if active alert already exists
- [ ] DELETE sets status to `cancelled`
- [ ] DELETE returns 404 if no active alert
- [ ] Both endpoints validate manage token (same pattern as cancel route)
