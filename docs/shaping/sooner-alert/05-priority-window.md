# Spec 05: Priority Window + General Loop Guard

**Wave:** 3 | **Depends on:** 04 (cancellation matching)

## What

When a Sooner Alert is matched, the general slot recovery offer loop is delayed for 30 minutes. The alert holder gets exclusive first crack at the slot. If they don't respond, the slot falls through to general recovery.

## Why

ADR-0001: "The feature plugs into existing slot recovery via a 30-minute priority window before general offers begin." Without this guard, the general loop would immediately offer the slot to other customers, defeating the priority.

## Mechanism

### Option A: `priorityExpiresAt` on slot opening (preferred)

Add a nullable `priorityExpiresAt` timestamp to `slotOpenings`. When a Sooner Alert matches:
- Set `priorityExpiresAt = now + 30 minutes`
- General offer loop checks: if `priorityExpiresAt > now`, skip this opening

### General offer loop guard

In `src/lib/slot-recovery.ts` (`getEligibleOpenings` or equivalent):
- Filter out openings where `priorityExpiresAt IS NOT NULL AND priorityExpiresAt > now()`
- Once expired, the opening is eligible for general recovery as normal

### Edge cases

- **Alert holder responds YES within 30 min:** slot filled, general loop never sees it
- **Alert holder doesn't respond within 30 min:** `priorityExpiresAt` lapses, expiry job sets alert to `expired`, general loop picks up the opening
- **Alert holder cancels their alert during the window:** alert set to `cancelled`, clear `priorityExpiresAt`, general loop can proceed immediately

## Files

| File | Change |
|------|--------|
| `src/lib/schema.ts` | Add `priorityExpiresAt` nullable timestamp to `slotOpenings` |
| `drizzle/XXXX_sooner_alerts.sql` | Include in same migration as spec 01 (or separate if already applied) |
| `src/lib/slot-recovery.ts` | Add priority window filter to opening eligibility query |

## Acceptance criteria

- [ ] Matched Sooner Alert sets `priorityExpiresAt` on the slot opening
- [ ] General offer loop skips openings with active priority window
- [ ] General offer loop includes openings with expired priority window
- [ ] Cancelling a Sooner Alert during priority window clears `priorityExpiresAt`
- [ ] Priority window is 30 minutes (configurable constant)
