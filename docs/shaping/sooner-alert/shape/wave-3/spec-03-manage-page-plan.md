# Wave 3 — Spec 03: Manage Page UI Plan

## Slice: 3a

## Summary

Add "Get seen sooner" section to the manage booking page. 10 states. Tier-gated visibility. Optimistic toggle with inline error. Matched state replaces toggle with SMS icon. Swap states (4A/4B) handle in-progress and landed transitions.

## Acceptance Criteria

1. Section hidden for non-top-tier customers (state 1D — no trace).
2. Section hidden for cancelled appointments (state 3A).
3. Section hidden for past/settled appointments (state 3B).
4. Toggle creates/cancels alert via API (states 1A ↔ 1B).
5. Active state shows "WATCHING FOR EARLIER SLOTS" green status indicator with dot prefix.
6. Matched state replaces toggle with SMS icon + "Sent" pill (state 1C).
7. Matched state subtitle reads "Check your texts".
8. Matched state copy includes "Reply to the text to take it — this booking stays as it is until you do."
9. No mention of tiers, scoring, or other customers in any copy.
10. Optimistic update: toggle flips instantly and locks, "Saving…" with spinner (state 2A).
11. Error rolls back toggle and shows inline error: "Couldn't save that just now. Try again." (state 2B).
12. Swap-in-progress shows confirmation takeover block with old time struck through and new time (state 4A).
13. Swap landed shows dismissible green note "Moved from {date}" and deposit reads "carried over" (state 4B).
14. After swap lands, alert section resets to OFF state (1A), ready for reuse.
15. Section positioned below appointment details, above action row, using `--al-hairline` separator.

## Files to Create/Modify

| File | Change |
|------|--------|
| `src/app/manage/[token]/page.tsx` | Pass tier + alert data to view component |
| `src/components/manage-booking-view.tsx` | Add Sooner Alert section (conditionally rendered) |

## Dependencies

- Spec 02 (register/cancel API must exist)

## Implementation Notes

- Design prototypes: `Manage Sooner Alert (standalone).html` (core 1A–1D) + `(2).html` (2A–2C, 3A–3B, 4A–4B).
- Toggle track colour: Navy (`--al-primary`) when on.
- Matched state: SMS icon from Material Symbols (`sms`), "Sent" pill with green background.
- Status indicator: uppercase "WATCHING FOR EARLIER SLOTS" with green dot prefix (`--al-status-positive`).
- Error: inline rose under the switch, `--al-error` tokens.
- Use shadcn Switch component.
- Swap in-progress (4A): check icon (`check_circle`), old time struck through, new time, "Updating your booking…" spinner.
- Swap landed (4B): dismissible green note with close button (`close`), "Moved from {originalDate}".
