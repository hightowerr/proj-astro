# Spec 11: Sooner Alert Expiry

**Wave:** 4 | **Depends on:** 05 (priority window)

## What

Two expiry paths: (1) matched alerts that go unanswered within the 30-minute priority window, and (2) active alerts whose original appointment date passes without a match.

## Why

Without expiry, matched alerts would block the general offer loop indefinitely, and stale active alerts would accumulate in the database.

## Expiry paths

### Path 1: Matched alert — 30-min window expires

**Trigger:** `expire-offers` cron (existing, runs daily 01:00 UTC) or on-demand check.

Logic:
1. Find `soonerAlerts` where `status = 'matched'` AND `matchedAt + 30min < now()`
2. Set alert `status = 'expired'`, `expiredAt = now()`
3. Clear `priorityExpiresAt` on the associated slot opening (spec 05)
4. The general offer loop will now pick up the opening on its next run

**Note:** The existing `expire-offers` cron already handles slot offer expiry. Extend it to also check Sooner Alert matched-state expiry.

### Path 2: Active alert — original appointment date passes

**Trigger:** Same cron job or a dedicated sweep.

Logic:
1. Find `soonerAlerts` where `status = 'active'` AND `appointment.startsAt < now()`
2. Set alert `status = 'expired'`, `expiredAt = now()`

This is housekeeping — an alert for a past appointment can never match.

## Files

| File | Change |
|------|--------|
| `src/app/api/jobs/expire-offers/route.ts` | Add Sooner Alert expiry logic alongside existing slot offer expiry |
| `src/lib/queries/sooner-alerts.ts` | Add `expireMatchedAlerts()` and `expireStaleAlerts()` |

## Acceptance criteria

- [ ] Matched alerts expire after 30 minutes if unanswered
- [ ] Expired matched alerts clear `priorityExpiresAt` on the slot opening
- [ ] Active alerts expire when their appointment date passes
- [ ] General offer loop proceeds after matched alert expiry
- [ ] Expiry is idempotent (safe to run multiple times)
- [ ] Advisory lock prevents concurrent expiry runs (reuse existing lock pattern)
