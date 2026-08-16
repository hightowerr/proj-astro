# Spec: Appointments Banner Alignment

## Summary

Defer the appointments page amber banner ("N bookings have no deposit. Connect Stripe") to match the dashboard card's trigger logic. Without this, the appointments page nudges about Connect while the dashboard deliberately hides the card — contradictory UX.

## Prerequisites

- **03-connect-card-visibility-gate** — needs the same trigger condition

## Changes

### `src/app/app/appointments/page.tsx` (line ~241)

**Current:** Banner shows whenever `unprotectedBookingCount > 0` and Connect is not complete.

**New:** Banner shows only when the Connect card trigger has also fired (noShowCount > 0 OR trialDay >= 7). Same condition as the dashboard card.

```typescript
// Add noShowCount and trialDay to page loader (same queries as dashboard)
const triggerFired = noShowCount > 0 || trialDay >= 7;
const showBanner = unprotectedBookingCount > 0
  && stripeOnboardingStatus !== "complete"
  && triggerFired;
```

### Query reuse

**Deviation (D4 — SHORTCUT):** The noShowCount and trialDay queries are duplicated inline in both dashboard and appointments pages. Spec recommended extracting to `getConnectTriggerState(shopId)` shared helper. `getTrialDay()` pure function is also duplicated. Accepted as-is — only 2 consumers, different query contexts.

## Design

**Prototype:** [`design/Appointments No Banner.dc.html`](design/Appointments%20No%20Banner.dc.html)

Interactive toggle between "Not fired · no banner" and "Fired · banner shown" states. Note at top: "Page region only — `app/layout.tsx` owns the sidebar nav and its Connect dot, which are unchanged by this spec."

### No-banner state

- Appointments page flows directly: header → stat cards (Settled/Voided/Unresolved) → ledger table
- No empty gap or layout shift where the banner would be

### Banner-shown state

- Position: between stat cards grid and "Recent appointments" ledger section
- Styling: `border-radius: 12px`, `padding: 12px 16px`
- Background: `rgba(201,122,42, 0.08)`, border: `1px solid rgba(201,122,42, 0.25)`
- Layout: flex row, `justify-content: space-between`, `align-items: center`
- Copy (left): `"{unprotectedBookingCount} bookings have no deposit."` — 14px, colour `#7a4715`
- CTA (right): `"Connect Stripe →"` — 14px, `font-weight: 600`, colour `var(--al-status-caution)`, links to Settings > Billing (not directly to Stripe Account Link)
- Thin inline element — minimal vertical impact (~44px total height including padding)

## Test plan

- [ ] Appointments page with unprotected bookings but no trigger → no banner
- [ ] Appointments page after no-show → banner appears
- [ ] Appointments page on trial day 7 → banner appears
