# Wave 2 — Spec 12: Dashboard + Appointment Detail Visibility Plan

## Slice: 2d

## Summary

Surface Sooner Alert activity on the appointment detail page and dashboard. New timeline block component. Badge variants for sooner_swap and vacated appointments. Recovery card swap count pill.

## Acceptance Criteria

1. Swapped-in appointments show "⚡ SOONER SWAP" green badge beside customer name (state 1A).
2. Vacated appointments show grey "VACATED · SWAPPED" badge (state 1B).
3. Vacated appointment status reads "Cancelled · swapped", deposit reads "£25 · moved".
4. Timeline block renders between Customer and Messages sections with dot + line layout.
5. Swapped-in timeline shows 3 entries: swap context, SMS offer, deposit carried over — with timestamps and cross-link.
6. Vacated timeline shows 2 entries: swap destination with link, slot reopened to waitlist.
7. Dashboard recovery card shows "⚡ {count} Sooner Swaps" pill in count line when count > 0.
8. Swap count pill uses mono font (`--al-font-mono`) and bolt icon.
9. Swap count hidden when zero (no visual noise — card unchanged).
10. Optional row-level "⚡ SWAP" tag on recovery table rows filled by a swap.
11. Vacated appointments stay visible in ledger as greyed cancelled rows with "New booking →" link (option 2A).
12. Vacated appointments show "View new appointment →" link to the swapped-to appointment.

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/app/app/appointments/[id]/page.tsx` | Add Sooner Swap badge + timeline block |
| `src/app/app/dashboard/page.tsx` | Add swap count pill to recovery card count line |
| `src/components/settings/confirmation-status-badge.tsx` | Add `sooner_swap` variant (bolt icon, green) and `vacated_swap` variant (grey) |
| `src/components/timeline-block.tsx` | New — generic timeline component (dot + line + text + optional link + mono timestamp) |

## Dependencies

- Spec 01 (schema — `sooner_swap` appointment source must exist for conditional rendering)

## Implementation Notes

- Timeline block is generic: it accepts an array of entries with `{ text, timestamp, link?, dotStyle: 'filled' | 'unfilled' }`.
- Badge variants follow `modifier-over-enum` pattern — add `sooner_swap` and `vacated_swap` cases to existing badge component.
- Dashboard swap count query: count `slotOffers` where `source = 'sooner_alert'` and `status = 'accepted'` for the current period.
- The timeline block is a new component scoped to spec 12 but designed for reuse (future: created, reminder, payment events).
- Use Material Symbols `bolt` icon for swap badge and pill. Use `arrow_forward` icon for cross-links.
