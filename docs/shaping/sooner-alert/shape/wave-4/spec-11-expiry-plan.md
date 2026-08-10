# Wave 4 — Spec 11: Sooner Alert Expiry Plan

## Slice: 4b

## Summary

Two expiry paths: (1) matched alerts expire after 30 minutes, clearing the priority window; (2) active alerts expire when the original appointment date passes.

## Acceptance Criteria

1. Matched alerts expire after 30 minutes if unanswered.
2. Expired matched alerts clear `priorityExpiresAt` on the slot opening.
3. Active alerts expire when their appointment date passes.
4. General offer loop proceeds after matched alert expiry.
5. Expiry is idempotent (safe to run multiple times).
6. Advisory lock prevents concurrent expiry runs (reuse existing lock pattern).

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/app/api/jobs/expire-offers/route.ts` | Add Sooner Alert expiry logic alongside existing slot offer expiry |
| `src/lib/queries/sooner-alerts.ts` | Add `expireMatchedAlerts()` and `expireStaleAlerts()` |

## Dependencies

- Spec 05 (priority window — `priorityExpiresAt` must be set by matching)

## Implementation Notes

- Extend existing `expire-offers` cron (lock ID 482174, runs daily 01:00 UTC).
- Path 1: Find `soonerAlerts` where `status = 'matched'` AND `matchedAt + 30min < now()`. Set `expired`, clear `priorityExpiresAt`.
- Path 2: Find `soonerAlerts` where `status = 'active'` AND appointment `startsAt < now()`. Set `expired`.
- Reuse existing advisory lock. No new lock ID needed.
