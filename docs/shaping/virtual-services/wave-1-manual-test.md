# Wave 1 — Manual Test Steps

## Prerequisites

1. Stop the dev server if running.
2. In `.env`, change `BETTER_AUTH_URL` to `http://localhost:3000`.
3. Start the dev server: `pnpm dev`.
4. Register a new account at `localhost:3000/register`.
5. Log in at `localhost:3000/login`.
6. Complete onboarding (create a shop) — note your shop slug.

## Settings page (`/app/settings/services`)

7. Navigate to `localhost:3000/app/settings/services`.
8. Click a service, expand **More options**.
9. Verify: **"Virtual service"** toggle is visible below the buffer row.
10. Verify subtitle reads **"Appointment via Google Meet instead of in-person."**
11. **Without Calendar connected:**
    - Toggle is disabled with `link_off` icon.
    - Helper text links to `/app/settings/calendar`.
    - If toggled on (from a prior connected state): amber warning reads **"This service stays virtual but is hidden from your booking page until Calendar is reconnected."**
12. **With Calendar connected:**
    - Toggle is enabled.
    - When checked: info line with `videocam` icon reads **"A Meet link is generated per booking and sent with the confirmation."**
    - Save the service — verify `isVirtual = true` persists (reload the page, re-select the service, confirm toggle is still on).
13. In the left pane, verify virtual services show a `videocam` icon + **"Virtual"** chip.
14. **Disconnection banner** (disconnect Calendar with virtual services present):
    - Amber banner appears above service list: **"Calendar disconnected"** with warning icon.
    - Body shows count: **"N virtual services are hidden from your booking page..."**
    - CTA link: **"Reconnect Google Calendar"** points to `/app/settings/calendar`.
    - Affected rows drop to 72% opacity; chip flips from "Virtual" to "Hidden".

## Booking page (`/book/<slug>`)

15. Navigate to `localhost:3000/book/<your-slug>`.
16. Verify virtual service cards show **"Virtual"** indicator with `videocam` icon inline with duration.
17. Verify physical service cards show no virtual indicator.
18. **With Calendar disconnected:** virtual services are not visible (filtered server-side).

## Teardown

19. Restore the original `BETTER_AUTH_URL` in `.env`.
