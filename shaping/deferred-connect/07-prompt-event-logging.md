# Spec: Prompt Event Logging

## Summary

Log `shown` and `clicked` events when the Connect card becomes visible and when the merchant clicks the CTA.

## Prerequisites

- **03-connect-card-visibility-gate** — determines when card is visible
- **06-prompt-events-schema** — table must exist

## Changes

### New API route: `src/app/api/connect-prompt-event/route.ts`

```typescript
export async function POST(request: NextRequest) {
  // Auth required (merchant must be logged in)
  // Accept: { eventType: "shown" | "clicked", triggerType: "no_show" | "day_7_fallback" }
  // Insert into connect_prompt_events
  // Dedup: for "shown", only insert if no prior "shown" for this shop (log once per trigger)
}
```

### Client components (D5 — EVOLUTION: connect-card.tsx is a Server Component)

Instead of inline hooks, logging uses two client components composed into the Server Component:
- `ConnectPromptLogger` — renders `null`, fires "shown" on mount via `useEffect`
- `ConnectPromptCta` — wraps the CTA `<Link>`, logs "clicked" on click

**On mount (shown event via ConnectPromptLogger):**
```typescript
useEffect(() => {
  if (shouldShow) {
    fetch("/api/connect-prompt-event", {
      method: "POST",
      body: JSON.stringify({
        eventType: "shown",
        triggerType: noShowCount > 0 ? "no_show" : "day_7_fallback",
      }),
    }).catch(() => {}); // Fire and forget — logging should never block UX
  }
}, [shouldShow]);
```

**On CTA click (clicked event):**
```typescript
const handleConnectClick = async () => {
  fetch("/api/connect-prompt-event", {
    method: "POST",
    body: JSON.stringify({
      eventType: "clicked",
      triggerType: noShowCount > 0 ? "no_show" : "day_7_fallback",
    }),
  }).catch(() => {});

  // ... existing redirect to Stripe Account Link
};
```

### Dedup logic

- `shown`: Insert only if no prior `shown` event exists for this shopId. Prevents logging on every dashboard page load.
- `clicked`: No dedup — log every click (merchant may click, abandon Stripe form, return, click again).

## Test plan

- [ ] First dashboard load after trigger → one `shown` event logged
- [ ] Second dashboard load → no duplicate `shown` event
- [ ] Click CTA → `clicked` event logged with correct trigger type
- [ ] Logging failure does not block page render or redirect
