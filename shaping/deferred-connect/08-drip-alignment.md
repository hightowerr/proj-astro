# Spec: Onboarding Drip Alignment

## Summary

Update the Day 3 onboarding drip email to respect the deferred prompting strategy. Currently it pushes "Connect Stripe to start collecting deposits" on day 3 — before the deferred trigger has fired.

## Prerequisites

- **03-connect-card-visibility-gate** — must know the trigger logic to align the drip

## Changes

### `src/lib/onboarding-drips.ts` (line ~54)

**Option A: Suppress the Day 3 Connect drip entirely**

```typescript
{
  day: 3,
  key: "connect-stripe",
  subject: "Connect Stripe to start collecting deposits",
  // ...
  skipIf: async (ctx) => true,  // Always skip — deferred prompting handles this
},
```

**Option B (preferred): Replace with a value-reinforcement drip**

```typescript
{
  day: 3,
  key: "value-check-in",
  subject: "How's your first week with ShowUp?",
  ctaLabel: "View your dashboard",
  ctaUrl: (appUrl) => `${appUrl}/app/dashboard`,
  skipIf: async (ctx) => ctx.stripeOnboardingStatus === "complete",
  body: (ctx) =>
    `Hi ${ctx.firstName},\n\nYou've been on ShowUp for a few days. Your booking page is live and customers can book directly.\n\nCheck your dashboard to see your bookings, customer profiles, and reliability scores.\n\n-- ShowUp`,
},
```

**Rationale for Option B:** Instead of pushing Connect (which we're deliberately deferring), reinforce the value the merchant is already getting — CRM, booking management, customer profiles. This aligns with the endowment-building strategy from wayfinder #53.

### Day 3 drip with Connect should be moved to the trigger moment

Consider: when the Connect card trigger fires (no-show or day 7), send a one-time email echoing the dashboard card's data-driven copy. This replaces the premature Day 3 drip with a contextually timed notification.

This is an optional enhancement — the dashboard card alone may be sufficient. Note as a potential follow-up.

## Design impact

None — email copy only.

## Test plan

- [ ] Day 3 of trial → value check-in email sent (not Connect push)
- [ ] Merchant who completed Connect before day 3 → email skipped
- [ ] Email CTA links to dashboard (not Stripe Account Link)
