# Build Order: Booking Confirmation Email

**Source:** `docs/output/a3-booking-confirmation-email.md`

## Dependency Graph

```
01-confirmation-email-function ──────────────────┐
                                                 │
                          ┌──────────────────────┼──────────────────────┐
                          ▼                      ▼                      │
              02-wire-free-booking    03-wire-paid-booking              │
                          │                      │                      │
                          ▼                      ▼                      │
                          └──────────┬───────────┘                      │
                                     │                                  │
                                     │         04-unit-tests ◄──────────┘
                                     │              │
                                     ▼              ▼
                              05-staging-verification
```

---

## Phase 1 — Foundation (no dependencies)

| Spec | Description | Type | Effort | Designer? |
|------|-------------|------|--------|-----------|
| `01` | `sendBookingConfirmationEmail()` function with standard + virtual HTML templates | Code | 30 min | No |

**Phase 1 total: ~30 min, 1 spec**

---

## Phase 2 — Wiring + tests (depends on Phase 1)

| Spec | Description | Depends on | Effort | Designer? |
|------|-------------|------------|--------|-----------|
| `02` | Wire email to free booking path (`bookings/create/route.ts`) | `01` | 10 min | No |
| `03` | Wire email to paid booking path (`stripe/webhook/route.ts`) | `01` | 10 min | No |
| `04` | Unit tests for `sendBookingConfirmationEmail` | `01` | 30 min | No |

**Phase 2 total: ~30 min elapsed (parallel), 3 specs**

---

## Phase 3 — Verification (depends on Phase 2)

| Spec | Description | Depends on | Effort | Designer? |
|------|-------------|------------|--------|-----------|
| `05` | Staging verification — 7 manual test cases | `02`, `03`, `04` | 30 min | No |

**Phase 3 total: ~30 min, 1 spec**

---

## Critical Path

```
01-confirmation-email-function (30 min)
  → 02-wire-free-booking (10 min)
    → 05-staging-verification (30 min)

Total: 70 min sequential
```

Phase 2 specs `02`, `03`, `04` run in parallel — the critical path goes through whichever finishes last. In practice `04` (unit tests, 30 min) is the longest Phase 2 item, making the alternative critical path:

```
01 (30 min) → 04 (30 min) → 05 (30 min) = 90 min
```

---

## Designer Brief

### No designer mockups needed

The confirmation email uses bare `<p>` tags matching the existing reminder email style (decision Q4/Q11). No new visual design is required.

If a future design pass standardises all transactional email styling (branded header, CTA buttons, dark mode), this email would be updated as part of that initiative — not independently.

### Email content preview (standard booking)

```
Subject: Confirmed: Men's Haircut on Aug 27, 2026 at 2:00 PM

Hi Sarah,

Your Men's Haircut is confirmed.

Date: Aug 27, 2026
Time: 2:00 PM - 2:45 PM (Europe/London)
Duration: 45 minutes
Paid £10.00.

Manage your booking: [link]

Need to change or cancel? Use the link above.
```

### Email content preview (virtual booking)

```
Subject: Confirmed: Strategy Consultation on Aug 27, 2026 at 3:00 PM

Hi James,

Your Strategy Consultation is confirmed.

Date: Aug 27, 2026
Time: 3:00 PM - 4:00 PM (Europe/London)
Duration: 60 minutes

Join your video call: [Meet link]

Manage your booking: [link]

Need to change or cancel? Use the link above.
```

---

## Document Updates Needed (do not apply yet)

These updates should be applied to context docs during Phase 5 (RETRO) of the feature loop:

| File | Update |
|------|--------|
| `docs/context/architecture-context.md` | Add booking confirmation email to the messaging flows section — document that bookings now trigger both SMS and email confirmations independently |
| `docs/context/progress-tracker.md` | Add "Booking confirmation email" to completed work |
| `docs/context/project-overview.md` | Update features list — email confirmations are now part of the notification system, not just reminders |

---

## Total Effort Summary

| Phase | Specs | Code time | Blocked by |
|-------|-------|-----------|------------|
| 1 | 1 | ~30 min | Nothing |
| 2 | 3 | ~30 min (parallel) | Phase 1 |
| 3 | 1 | ~30 min (manual) | Phase 2 |
| **Total** | **5** | **~90 min** | **Sequential phases** |
