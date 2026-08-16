# Spec: Connect Card Visibility Gate

## Summary

Change the dashboard ConnectCard to be hidden until a trigger fires: first no-show event OR trial day >= 7. Replace the current visibility condition (services + availability) with the trigger-aware condition.

## Prerequisites

- **02-trigger-data-queries** — needs `noShowCount`, `trialDay` props

## Changes

### `src/components/dashboard/connect-card.tsx`

**Current visibility logic** (line ~30):
```typescript
// Currently shows when: hasServices && hasAvailability && status !== "complete"
```

**New visibility logic:**
```typescript
interface ConnectCardProps {
  stripeOnboardingStatus: string;
  hasServices: boolean;
  hasAvailability: boolean;
  unprotectedBookingCount: number;
  noShowCount: number;       // NEW
  bookingCount: number;      // NEW
  customerCount: number;     // NEW
  trialDay: number;          // NEW
}

// Trigger condition: show Connect card when...
const triggerFired =
  noShowCount > 0 ||          // Primary: merchant had a no-show
  trialDay >= 7;              // Fallback: trial midpoint reached

// Only show card when trigger has fired AND setup prerequisites exist
const shouldShow =
  stripeOnboardingStatus !== "complete" &&
  hasServices &&
  hasAvailability &&
  triggerFired;

if (!shouldShow) return null;
```

**Tier logic update:**
- Tier 1 (day-7 fallback, no no-shows): blue, lighter copy
- Tier 2 (post-no-show): amber, includes no-show count in copy
- Tier 2b (pending/resumed): amber, "Continue setup" CTA — unchanged
- Complete/Suspended: unchanged

### Nav dot remains visible

Per wayfinder #53 decision: "Nav dot + settings page still accessible for merchants who seek it out." The `app-nav.tsx` dot is NOT changed — it stays visible when Connect is incomplete, providing a passive discovery path.

## Design

**Prototype (v2):** [`design/Dashboard No Connect Card.dc (1).html`](<design/Dashboard No Connect Card.dc (1).html>)

Three-state ConnectCard toggle: "Gated · null", "No-show · amber", "Day 7 · navy". Separate TransferHeld toggle.

Design note: "Page region only — `app/layout.tsx` owns the sidebar nav, unchanged by this spec. Section rhythm is the route's `space-y-16` (64px)."

### Dashboard layout

- Max-width container: `1280px`, centered, padding `32px 48px 96px`
- Section gap: `64px` (`space-y-16`)
- Render order: Header → Search → Tabs → **ConnectCard slot** → **TransferHeldCard slot** → SummaryCards (4-col grid) → Attention Required + Tier Distribution (2:1 grid) → All Upcoming Appointments
- Tables (Attention Required, All Upcoming) have column headers — but these are **approximations** in the prototype, not shipped truth (`attention-required-table.tsx` and `all-appointments-table.tsx` are outside the mount)

### Gated state (trial days 1–6, 0 no-shows)

- ConnectCard returns `null` — no card rendered
- Dashboard flows directly: header/search/tabs → TransferHeldCard slot → stat cards
- No empty gap, no layout shift
- The 4 stat cards (Total Upcoming, High-risk Customers, Deposits at Risk, This Month) remain visible regardless of trigger state

### No-show trigger state (Tier 2, amber)

- Amber card with data-driven copy (see spec 04 for copy details)
- Card appears between tabs and TransferHeldCard slot
- Full-width, `border-radius: 20px`, amber gradient background with 4px left accent bar
- `role="region"` with `aria-label="Payment setup required"`

### Day-7 fallback state (Tier 1, navy)

- Navy card with 2-line copy (no no-show line)
- Same position as amber card
- `role="region"` with `aria-label="Payment setup"`
- No left accent bar (differs from amber variant)

### TransferHeldCard slot

The v2 prototype reveals a `<TransferHeldCard />` component that renders between ConnectCard and SummaryCards. This component is **outside the deferred-connect mount** and is not changed by this spec, but its slot position matters for layout:

- When held count = 0: returns null (annotated as dashed slot placeholder in prototype)
- When held count > 0: renders `al-card` with `pause_circle` icon, "TRANSFERS HELD" eyebrow, "{count} payouts are held pending outcome", "Review →" link
- Card styling: 42×42px icon container (12px radius), `rgba(0,30,64,.06)` background, single-line flex layout

### Nav dot

Per wayfinder #53: sidebar nav dot stays visible when Connect is incomplete. Sidebar is owned by `app/layout.tsx`, unchanged by this spec.

## Test plan

- [ ] New shop with 0 bookings → no Connect card on dashboard
- [ ] Shop with 3 bookings, 0 no-shows, trial day 3 → no Connect card
- [ ] Shop with 1 no-show on trial day 2 → Connect card appears (amber, Tier 2)
- [ ] Shop on trial day 7 with 0 no-shows → Connect card appears (blue, Tier 1)
- [ ] Shop with `complete` status → no Connect card (existing behaviour)
- [ ] Nav dot still visible when card is hidden
