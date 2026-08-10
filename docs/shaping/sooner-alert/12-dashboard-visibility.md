# Spec 12: Dashboard + Appointment Detail Visibility

**Wave:** 2 | **Depends on:** 01 (schema)
**Design:** [`design/Sooner Swap Visibility (standalone).html`](design/Sooner%20Swap%20Visibility%20(standalone).html) — states 1A–1B + dashboard card
**Design (extended):** [`design/Sooner Swap Visibility (standalone) (1).html`](design/Sooner%20Swap%20Visibility%20(standalone)%20(1).html) — ledger views 2A–2B + timeline scope note

## What

Surface Sooner Alert activity in the merchant dashboard and on individual appointment detail pages. Minimal — just enough for the merchant to see that swaps are happening.

## Why

The merchant needs to understand why appointments are appearing and disappearing. Without visibility, Sooner Swaps look like unexplained cancellations and mystery bookings.

## Appointment detail page (`/app/appointments/[id]`)

### Swapped-in appointment (design state **1A**)

When an appointment has `source: 'sooner_swap'`:

- **Badge:** "⚡ SOONER SWAP" (bolt icon `bolt` + uppercase label) — green pill, same position as existing "Slot Recovery" badge, beside customer name. The merchant reads the provenance before the times.
- **Status:** Booked (normal)
- **Deposit:** "£25 · paid" (normal)
- **Timeline entries** (new block, labelled "TIMELINE", between Customer and Messages sections):
  1. **"Customer swapped from Thu 21 Aug booking"** + "View vacated appointment →" link (`arrow_forward` icon) — timestamp `12 Aug · 18:42`
  2. **"Earlier slot offered by SMS"** — timestamp `12 Aug · 18:39`
  3. **"Deposit carried over — no new charge"** — timestamp `12 Aug · 18:42`

Timeline entries use a dot + vertical line layout. First two entries have a filled dot (`--al-primary`), third entry has an unfilled/grey dot.

### Vacated appointment (design state **1B**)

When an appointment was vacated by a Sooner Swap:

- **Badge:** "VACATED · SWAPPED" in grey (`--al-status-neutral` / `--al-outline`) — not green. Nothing was recovered here, the slot just moved.
- **Status:** "Cancelled · swapped"
- **Deposit:** "£25 · moved"
- **Timeline entries:**
  1. **"Customer swapped to earlier Tue 19 Aug slot (Sooner Swap)"** + "View new appointment →" link (`arrow_forward` icon) — timestamp `12 Aug · 18:42` — filled dot
  2. **"Slot reopened to the waitlist"** — timestamp `12 Aug · 18:42` — grey/unfilled dot

The vacated appointment reads as an explained move rather than a cancellation: greyed time, grey badge, and a link forward. Without this the merchant sees a cancellation and a mystery booking on the same day.

### Timeline block (new component — scope confirmed)

The detail-page timeline in 1A/1B is a **new component**, confirmed in scope for spec 12. It's generic: dot + vertical line + text + optional link + mono timestamp. Once built it can absorb created / reminder / payment events beyond swaps — the swap lines are just its first tenants. **Messages table stays untouched.**

## Dashboard overview

### Slot recovery card (with swaps)

Swap count integrates into the existing recovery card count line — it's a subset of recovery, not a peer metric:

- **Count line:** "3 of 4 recovered" + "⚡ 2 Sooner Swaps" pill (bolt icon `bolt`, mono font `--al-font-mono`, green background matching filled status)
- **Row-level tag (optional):** "⚡ SWAP" tag in the Recovery column on rows filled by a swap, beside the "View booking →" link. Same green + bolt icon. Drop if the header count is sufficient.
- **Table columns:** Slot time | Duration | Status | Recovery
- **Status pills:** "Filled" (green) for recovered slots, "Open" (orange/caution) for awaiting recovery
- **Zero state:** Card is unchanged — no "0 Sooner Swaps", no empty state. The pill and row tags are absent entirely. Card is byte-for-byte what shops see today.

## Ledger / appointment list views

### Option 2A: Vacated row stays — greyed, linked forward (RECOMMENDED)

Each day's rows record what actually happened on that day:

| Day | Time | Customer | Status | Deposit |
|-----|------|----------|--------|---------|
| Tue 19 Aug | 14:00 | Priya Raman · Boiler service & safety check | Booked + ⚡ SWAP tag | £25 |
| Tue 19 Aug | 16:30 | Dan Whitfield · EICR inspection | Booked | £40 |
| Thu 21 Aug | 09:00 | Priya Raman · Boiler service & safety check | Cancelled · swapped | £25 + "New booking →" link |

Thursday still shows the departure, greyed with a forward link, and the deposit trail stays attached to the appointment it was taken on. Filters for cancellations keep working, and the pair is walkable in both directions.

### Option 2B: Collapsed — one row carries the move (NOT RECOMMENDED)

Tuesday row carries the strikethrough of the old date + "moved by Sooner Swap". Thursday section shows only a footnote ("No appointments — a Sooner Swap freed 09:00 (see Slot recovery)."). Tidier, but the freed slot's story lives outside the ledger, and "cancelled" filters and exports lose the event entirely.

**Resolved: ship 2A.** The ledger is the audit surface — a cancellation that hides itself undermines it.

### Design decisions

- Swap count rides in the recovery card's existing count line rather than becoming a separate stat tile — it's a subset of recovery, not a peer metric, and disappears cleanly at zero.
- On the vacated appointment the badge is grey, not green: nothing was recovered there, the slot just moved.
- The row-level SWAP tag is optional — drop it if the header count is enough.
- Vacated row stays visible in the ledger (option 2A) — the ledger is Astro's audit surface and a cancellation that hides itself undermines it.
- Timeline block is a new generic component scoped to spec 12. Messages table stays untouched.

### Resolved open questions

1. **Timeline block scope → In scope for spec 12.** It's a new generic component (dot + line + text + optional link + mono timestamp). Swap lines are its first tenants; it can absorb created / reminder / payment events later. Messages table stays untouched.
2. **Vacated appointment in ledger → Stays visible as a greyed cancelled row (option 2A).** Each day's rows record what actually happened. The deposit trail stays attached to the appointment it was taken on. Cancellation filters and exports keep working.

## Files

| File | Change |
|------|--------|
| `src/app/app/appointments/[id]/page.tsx` | Add Sooner Swap badge + timeline block |
| `src/app/app/dashboard/page.tsx` | Add swap count pill to recovery card count line |
| `src/components/settings/confirmation-status-badge.tsx` | Add `sooner_swap` variant (bolt icon, green) and `vacated_swap` variant (grey) |
| `src/components/timeline-block.tsx` | New — generic timeline component (dot + line + text + optional link + mono timestamp) |

## Acceptance criteria

- [ ] Swapped-in appointments show "⚡ SOONER SWAP" green badge beside customer name (state 1A)
- [ ] Vacated appointments show grey "VACATED · SWAPPED" badge (state 1B)
- [ ] Vacated appointment status reads "Cancelled · swapped", deposit reads "£25 · moved"
- [ ] Timeline block renders between Customer and Messages sections with dot + line layout
- [ ] Swapped-in timeline shows 3 entries: swap context, SMS offer, deposit carried over — with timestamps and cross-link
- [ ] Vacated timeline shows 2 entries: swap destination with link, slot reopened to waitlist
- [ ] Dashboard recovery card shows "⚡ {count} Sooner Swaps" pill in count line when count > 0
- [ ] Swap count pill uses mono font (`--al-font-mono`) and bolt icon
- [ ] Swap count hidden when zero (no visual noise — card unchanged)
- [ ] Optional row-level "⚡ SWAP" tag on recovery table rows filled by a swap
- [ ] Vacated appointments stay visible in ledger as greyed cancelled rows with "New booking →" link (option 2A)
- [ ] Vacated appointments show "View new appointment →" link to the swapped-to appointment
