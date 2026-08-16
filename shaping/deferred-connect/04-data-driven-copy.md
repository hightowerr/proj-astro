# Spec: Data-Driven Copy

## Summary

Replace generic Connect card copy with endowment-then-loss structure using real merchant data. Two variants based on trigger type.

## Prerequisites

- **02-trigger-data-queries** — needs all 4 data props
- **03-connect-card-visibility-gate** — card must be visible to show copy

## Changes

### `src/components/dashboard/connect-card.tsx`

**No-show trigger variant (Tier 2, amber):**
```
You've managed {bookingCount} bookings and built profiles for {customerCount} customers.
{unprotectedBookingCount} bookings had no deposit protection.
You had {noShowCount} no-shows with no deposit collected.

[Enable deposit protection →]
```

**Day-7 fallback variant (Tier 1, blue):**
```
You've managed {bookingCount} bookings and built profiles for {customerCount} customers.
{unprotectedBookingCount} bookings had no deposit protection.

[Enable deposit protection →]
```

**Copy structure rationale (wayfinder #53):**

| Layer | Mental model | Data point |
|-------|-------------|------------|
| 1. Endowment | Endowment Effect | bookingCount, customerCount |
| 2. Loss | Loss Aversion | unprotectedBookingCount |
| 3. Near-miss (if applicable) | Deprival Super Reaction | noShowCount |

No revenue amounts (counts motivate; money pressures).

### Edge cases

- `bookingCount === 0` on day-7 fallback: use "Your booking page is live — enable deposits before your first customer books." (eyebrow: "0 BOOKINGS")
- `customerCount === 1`: use "built a profile for 1 customer" (not "built profiles for 1 customers")
- `unprotectedBookingCount === 0` (all bookings pre-Connect were free): omit the unprotected line

## Design

**Copy variants:** [`design/Dashboard Connect Card Data Copy.dc.html`](design/Dashboard%20Connect%20Card%20Data%20Copy.dc.html)
**In-context (v2 dashboard):** [`design/Dashboard No Connect Card.dc (1).html`](<design/Dashboard No Connect Card.dc (1).html>)

Copy variants prototype shows all variants at dashboard content width (max-width 1180px). The v2 dashboard prototype confirms both amber and navy cards render correctly in full dashboard context with correct section rhythm (64px gaps).

### Visual structure (both tiers)

```
┌──────────────────────────────────────────────────────────────────┐
│ [4px accent bar]                                                │
│  ┌────────┐                                                     │
│  │ icon   │  EYEBROW LABEL                                      │
│  │ 46×46  │  Endowment line (17px, font-weight 800)             │
│  │ r:13px │  Loss line (14.5px)                                 │
│  └────────┘  Near-miss line (14.5px, Tier 2 only)               │
│                                                    [CTA Button] │
│                                    (faded watermark icon, r:150px)│
└──────────────────────────────────────────────────────────────────┘
```

### Tier 2 — No-show trigger (amber)

- Background: `linear-gradient(180deg, rgba(201,122,42,.11), rgba(201,122,42,.06))`
- Border: `1px solid rgba(201,122,42,.3)`, `border-radius: 20px`
- Left accent: 4px solid `var(--al-status-caution)`
- Icon: `warning` (filled) in amber, 46×46px container with `rgba(201,122,42,.16)` background
- Eyebrow: "DEPOSITS AT RISK" in `var(--al-status-caution)`
- Watermark: `warning` icon at 150px, 7% opacity, vertically centered right
- Text colours: headings `#7a4715`, body `#8a5a2a`, counts use `var(--al-status-caution)` or `font-weight: 700`

### Tier 1 — Day-7 fallback (navy)

- Background: `linear-gradient(180deg, rgba(0,30,64,.045), rgba(0,30,64,.025))`
- Border: `1px solid rgba(0,30,64,.13)`, `border-radius: 20px`
- No left accent bar
- Icon: `account_balance_wallet` (filled) in `var(--al-primary)`, 46×46px container with `rgba(0,30,64,.08)` background
- Eyebrow: "NEXT STEP" in `var(--al-primary)` at 62% opacity
- Watermark: `account_balance_wallet` icon at 150px, 5% opacity
- Text colours: headings and counts in `var(--al-primary)`, body in `var(--al-on-surface-variant)`

### Edge case variants (navy, compact)

- Smaller icon container (40×40px, 12px radius)
- Single-line layout (`align-items: center` instead of `flex-start`)
- Reduced padding: `22px 28px`
- Eyebrow shows contextual state: "0 BOOKINGS" or "1 CUSTOMER · 0 UNPROTECTED"

### CTA button (all variants)

- Design system `Button` component: `size="lg"`, `icon-right="arrow_forward"`
- Label: **"Enable deposit protection"** (not "Connect now" — this is the canonical CTA text)
- Approximate rendered size: auto width × 48px height

## Test plan

- [ ] No-show variant shows correct counts from actual appointment data
- [ ] Day-7 variant omits no-show line
- [ ] Zero-booking edge case renders fallback copy
- [ ] Pluralization correct for all data points
