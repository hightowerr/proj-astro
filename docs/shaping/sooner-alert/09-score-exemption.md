# Spec 09: Score Exemption for Sooner Swaps

**Wave:** 2 | **Depends on:** 01 (schema)

## What

Modify the reliability scoring pipeline to exclude Sooner Swap cancellations from negatively impacting a customer's reliability score. A Sooner Swap is system-initiated, not customer-initiated — it should be score-neutral.

## Why

CONTEXT.md: "Not a customer-initiated cancellation — does not impact Reliability Score, does not count as a late cancel or void."

Without this exemption, accepting a Sooner Alert would paradoxically punish the customer: their original appointment gets cancelled (system-initiated), which would reduce their score, potentially dropping them from top tier — the very tier that gave them access to the feature.

## Changes

### Scoring pipeline (`recompute-scores` cron)

When aggregating appointment history, exclude appointments where:
- The appointment was cancelled AND
- An appointment event of type `sooner_swap_vacated` exists for that appointment

These cancelled appointments should not increment `refunded_count` or `cancelled_no_refund_count`.

### Cancellation module

When cancelling an appointment as part of a Sooner Swap (spec 08), do NOT:
- Increment `customerNoShowStats.noShowCount`
- Record a negative scoring event

### Distinguish by source

The `sooner_swap_vacated` event type (from spec 01/08) is the canonical signal. The scoring query filters on this:

```sql
WHERE NOT EXISTS (
  SELECT 1 FROM appointmentEvents ae 
  WHERE ae.appointmentId = a.id 
  AND ae.type = 'sooner_swap_vacated'
)
```

## Files

| File | Change |
|------|--------|
| `src/lib/scoring.ts` | Add exclusion filter for `sooner_swap_vacated` appointments |
| `src/app/api/jobs/recompute-scores/route.ts` | No change (scoring logic lives in `scoring.ts`) |
| `src/app/api/jobs/resolve-outcomes/route.ts` | Ensure outcome resolver skips sooner-swap-cancelled appointments (they already have `status=cancelled`, but verify no-show stats exclusion) |

## Acceptance criteria

- [ ] Sooner Swap cancellation does not reduce customer's reliability score
- [ ] Sooner Swap cancellation does not increment no-show count
- [ ] Customer retains top-tier status after accepting a Sooner Alert
- [ ] Regular customer-initiated cancellations still impact score normally
- [ ] Score recomputation is deterministic (same inputs → same output)
