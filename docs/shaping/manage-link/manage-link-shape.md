# Shaping — manage link reaches the cancel control (#164)

**Status:** SHAPED 2026-11-21. **Shape B selected by the owner. D1 to D4 answered 2026-11-21.** UC-9 and the
V1 plan are written. The gate line in the loop contract reads `shape:pending`, so IMPLEMENT does not start.

**Rigor:** spec-anchored. A manage token is a bearer credential (`auth` in the Project Profile), and the link
opens the refund path (payment state). **Use case:** UC-9 (written once D1 to D4 are answered).
**Spike:** [spike.md](./spike.md). **A3:** [a3-manage-link.md](./a3-manage-link.md).
**Brief:** [feature-brief.md](./feature-brief.md).

## Source

- GitHub issue **#164**, found 2026-11-12 during UC-8 TC5 (#156) on staging.
- Owner ruling, 2026-11-13: "#164 (manage link): blocks launch, but not the #151 merge."
- Issue acceptance draft: reach cancel from the message, at any time, with tokens hashed at rest.

## Frame

### Problem

- The confirmation email and SMS link to the booking page, which carries no cancel control.
- Cancel lives at `/manage/<token>`. Only the page shown at booking time links there.
- A customer who closes that page cannot cancel, so cannot claim a refund before the cutoff.
- Three of the four message paths run where no raw token has ever existed (spike S3 to S5).

### Outcome

- A customer cancels from the confirmation email or SMS, on any device, at any time before the appointment.
- Nothing raw is stored. Validation, expiry and revocation keep working.

## Requirements (R) — negotiated 2026-11-21

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | A customer reaches a cancel control from the confirmation email or SMS | Core goal |
| R1 | The link works at any time before the appointment, not only in the first session | Must-have |
| R2 | Manage tokens stay hashed at rest | Must-have |
| R3 | A sender outside the booking request produces a link that reaches cancel | Must-have |
| R4 | A link already delivered keeps working after a later message sends | Must-have |
| R5 | A leaked link acts on one appointment only | Must-have |
| 🟡 R6 | The link stops working when the appointment ends | Must-have (D2 answered) |
| 🟡 R7 | Every message that offers "Manage" reaches the manage page: confirmation, both reminders, confirmation request | Must-have (D3 answered) |
| 🟡 R8 | The customer takes no extra step before cancelling | Must-have |

**Notes:**
- R3 is the requirement CURRENT fails. A paid booking confirms from the Stripe webhook, and both reminders
  run from cron (spike S4, S5).
- R4 keeps a delivered reminder link alive when the next reminder sends.

## CURRENT: single-use token handed to the caller

| Part | Mechanism |
|------|-----------|
| CURRENT1 | `createManageToken` inserts one row per appointment, stores the SHA-256 hash, returns the raw token once |
| CURRENT2 | Both booking-create routes call it beside the message sends and keep the raw token in the response |
| CURRENT3 | The confirmation page renders a Manage booking control from that response |
| CURRENT4 | Every message template builds its link from `appointment.bookingUrl`, the public booking page |
| CURRENT5 | `validateToken` hashes the input, looks the hash up, and checks `expiresAt` |

## A: Stateless signed link, no stored row

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | `manageToken(appointmentId)` returns an HMAC-SHA256 of the appointment id under a server secret | |
| A2 | The URL carries both parts, `/manage/<appointmentId>.<mac>`; validation recomputes and compares in constant time | |
| A3 | Senders call `manageUrl(appointmentId)`, which builds an absolute URL from `NEXT_PUBLIC_APP_URL` | |
| A4 | `booking_manage_tokens` stays for legacy links; new bookings write no row | |
| A5 | Expiry needs a timestamp inside the signed payload, fixed at send time | ⚠️ |

## B: Derived token, row kept for expiry and revocation

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | `deriveManageToken(appointmentId)` returns an HMAC-SHA256 of the appointment id under a server secret, as 64 hex characters | |
| B2 | `ensureManageToken(appointmentId)` upserts the row with that token's hash and a fresh `expiresAt`, then returns the raw token. The upsert is idempotent, so a legacy random row converts on first use | |
| B3 | `manageUrl(appointmentId)` in `src/lib/booking-url.ts` calls B2 and builds the absolute URL | |
| B4 | Each message surface replaces its `bookingUrl` manage link with B3: confirmation email, confirmation SMS, and the surfaces D3 settles | |
| B5 | `validateToken` is unchanged. The hash lookup and the expiry check keep working, and revocation stays a row delete | |
| B6 | The booking-create routes and the resume route call B2, so the confirmation page control and the message link are the same token | |

## C: Re-issue on identity proof

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C1 | The booking page shows a Manage booking control for the appointment in the query string | |
| C2 | The customer enters the phone number or email address on the booking | |
| C3 | The system sends a short code by SMS or email, and stores it | ⚠️ |
| C4 | The code exchanges for a fresh random token, which rotates the row | ⚠️ |
| C5 | Attempt limits and code expiry guard the exchange | ⚠️ |

## D: Store the raw token

| Part | Mechanism | Flag |
|------|-----------|:----:|
| D1 | `booking_manage_tokens` gains a raw token column, which senders read | |

## Fit Check

| Req | Requirement | Status | A | B | C | D |
|-----|-------------|--------|---|---|---|---|
| R0 | A customer reaches a cancel control from the confirmation email or SMS | Core goal | ✅ | ✅ | ❌ | ✅ |
| R1 | The link works at any time before the appointment, not only in the first session | Must-have | ✅ | ✅ | ✅ | ✅ |
| R2 | Manage tokens stay hashed at rest | Must-have | ✅ | ✅ | ✅ | ❌ |
| R3 | A sender outside the booking request produces a link that reaches cancel | Must-have | ✅ | ✅ | ✅ | ✅ |
| R4 | A link already delivered keeps working after a later message sends | Must-have | ✅ | ✅ | ❌ | ✅ |
| R5 | A leaked link acts on one appointment only | Must-have | ✅ | ✅ | ✅ | ✅ |
| R6 | The link stops working when the appointment ends | Must-have | ❌ | ✅ | ✅ | ✅ |
| R7 | Every message that offers "Manage" reaches the manage page | Must-have | ✅ | ✅ | ✅ | ✅ |
| R8 | The customer takes no extra step before cancelling | Must-have | ✅ | ✅ | ❌ | ✅ |

**Notes:**
- A fails R6: part A5 is flagged. A stateless link cannot expire unless the signed payload carries a
  timestamp, which fixes the lifetime at send time and changes what the link means.
- C fails R0: parts C3 to C5 are flagged. No code store, expiry or attempt limit exists, and each attempt
  costs an SMS.
- C fails R4: rotation kills the link in the message the customer already holds.
- C fails R8: the customer enters a code before reaching cancel.
- D fails R2: a raw column contradicts the issue's own acceptance line.

**Selected shape: B**, subject to D1. B leaves `validateToken`, the table, expiry and revocation untouched.
Only issuance and the message templates change.

## Detail B: affordances

### UI affordances

| ID | Affordance | Place | Wires out |
|----|-----------|-------|-----------|
| U1 | Manage your booking link | Confirmation email | N3 |
| U2 | "Manage:" link | Confirmation SMS | N3 |
| U3 | Manage your booking control | Confirmation page | N3 |
| U4 | Cancel control | Manage page | N4 |

### Non-UI affordances

| ID | Affordance | Place | Wires out |
|----|-----------|-------|-----------|
| N1 | `deriveManageToken(appointmentId)` | `src/lib/manage-tokens.ts` | — |
| N2 | `ensureManageToken(appointmentId)` | `src/lib/manage-tokens.ts` | N1, booking_manage_tokens |
| N3 | `manageUrl(appointmentId)` | `src/lib/booking-url.ts` | N2 |
| N4 | `validateToken(raw)` | `src/lib/manage-tokens.ts` | booking_manage_tokens |

### Wiring

```mermaid
flowchart TB
    subgraph senders["PLACE: message senders"]
        N5["N5: sendBookingConfirmationSMS"]
        N6["N6: sendBookingConfirmationEmail"]
        N7["N7: reminder senders (D3)"]
    end
    subgraph lib["PLACE: src/lib"]
        N3["N3: manageUrl"]
        N2["N2: ensureManageToken"]
        N1["N1: deriveManageToken"]
        N4["N4: validateToken"]
    end
    subgraph store["PLACE: database"]
        DB["booking_manage_tokens"]
    end
    subgraph customer["PLACE: customer surfaces"]
        U1["U1: email link"]
        U2["U2: SMS link"]
        U4["U4: cancel control"]
    end
    N5 --> N3
    N6 --> N3
    N7 --> N3
    N3 --> N2
    N2 --> N1
    N2 --> DB
    N3 -.-> U1
    N3 -.-> U2
    U1 --> U4
    U2 --> U4
    U4 --> N4
    N4 -.-> DB
    classDef ui fill:#ffb6c1,stroke:#d87093,color:#000
    classDef nonui fill:#d3d3d3,stroke:#808080,color:#000
    class U1,U2,U4 ui
    class N1,N2,N3,N4,N5,N6,N7,DB nonui
```

## Decisions — answered 2026-11-21 (owner)

| # | Decision | Answer |
|---|----------|--------|
| D1 | Which shape | **B**: derive the token, keep the row for expiry and revocation |
| D2 | Link lifetime (R6) | **Until the appointment ends.** `expiresAt` holds the appointment's `endsAt`, so the link dies with the booking it manages |
| D3 | Which message surfaces change (R7) | **Confirmation SMS and email, both reminders, and the confirmation-request SMS.** Slot recovery and Sooner Alert stay out |
| D4 | Does #157 join this wave | **Follow-up wave.** This wave fixes the route to cancel |

### Defaults taken, owner may override

| # | Decision | Default |
|---|----------|---------|
| D5 | Secret source for the HMAC | A new `MANAGE_TOKEN_SECRET`, required in production by `checkEnv` |
| D6 | Rate limits on `/api/manage/[token]/*` (JSM audit B6) | Follow-up. A 64-character token is not guessable |
| D7 | The resume route `GET /api/bookings/[bookingId]` | Returns the derived token every time, so the Manage control returns for a returning customer |
| D8 | A token write that fails during a send | The send fails, the dedup key releases, and the next run retries. BR-9 and AC-87 pin this, so no message carries a link the System cannot validate |
| D9 | Template placeholders | Keep the existing names and change the values only. Merchants edit template rows, and a version bump would strand those edits |

**D2 consequence.** A merchant who moves an appointment later extends the link's life on the next send,
because `ensureManageToken` refreshes `expiresAt`. Reminders send before the appointment, so the link heals.

## Outputs

- Use case: [UC-9](../../use-cases/UC-9-manage-link.md) — BR-1 to BR-9, AC-73 to AC-87, TC1 to TC3.
- Plan: [V1-plan.md](./V1-plan.md).

## Non-goals

| Non-goal | Reason |
|----------|--------|
| Cancellation and refund messages (#157) | This wave fixes the route to cancel, not the silence after it |
| Self-serve reschedule | No requirement asks for it, and the manage page does not offer it today |
| Rate limits on the manage routes | D6. Separate concern, tracked by JSM audit B6 |
| A customer login | CONTEXT.md states the model: no account, managed by link |

## Risks

| Risk | Mitigation |
|------|-----------|
| A leaked secret forges a link for any appointment id | The id is a UUID v4, so forging needs both the secret and the id. Rotation invalidates every derived link, which is why the row keeps the hash |
| Secret rotation breaks delivered links | B2 upserts on next send, so the next message heals the link. Record this in the environment notes |
| The upsert adds a write per message send | One small write per message. The senders already write `messageLog` rows |
