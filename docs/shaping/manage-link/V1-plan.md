# V1 plan — manage link (#164)

**Implements:** UC-9 flows main, 2a, 2b, 2c, 2d, 3a, 3b. **Shape:** B. **Wave base:** `e6f0559`.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

One slice. Every part serves one link, and no part demos alone.

## Decisions carried in

| # | Decision | Answer (owner, 2026-11-21) |
|---|----------|----------------------------|
| D1 | Shape | B: derive the token, keep the row |
| D2 | Lifetime | The token expires when the appointment ends |
| D3 | Surfaces | Confirmation SMS and email, both reminders, the confirmation request |
| D4 | #157 | Follows in its own wave |
| D5 | Secret | A new `MANAGE_TOKEN_SECRET`, required in production |
| D7 | Resume route | Returns the derived token on every call |
| D8 | A failed token write | Sends no message, releases the dedup key, and retries on the next run (BR-9, AC-87) |
| D9 | Template placeholders | Keep the existing names and change the values only |

**D9 reason.** Merchants edit template rows through `src/app/app/settings/reminders/actions.ts`. A version bump
would strand those edits, so the reminder email keeps its `{{bookingUrl}}` placeholder and receives the manage
URL as its value. A code comment records why.

## Files to create

| File | Content |
|------|---------|
| `tests/anchored/uc-9-manage-link.test.ts` | AC-73 to AC-87. The file header lists the criteria. Describe blocks carry no AC identifier, so each `-t` selects one test (`criteria-isolation` enforces this) |

## Files to modify

| File | Change |
|------|--------|
| `src/lib/manage-tokens.ts` | Add `deriveManageToken(appointmentId)`: HMAC-SHA256 of the appointment id under `MANAGE_TOKEN_SECRET`, as 64 hex characters. Add `ensureManageToken(appointmentId)`: derive, read the appointment's `endsAt`, upsert `booking_manage_tokens` on the `appointment_id` conflict target with the derived hash and `expiresAt = endsAt`, return the raw token. `validateToken` and `hashToken` are unchanged. Keep `generateToken` only if a caller still needs it |
| `src/lib/booking-url.ts` | Add `buildManageUrl(appointmentId)`: await `ensureManageToken`, return `<origin>/manage/<token>` from `NEXT_PUBLIC_APP_URL`, matching the normalisation the file already uses |
| `src/lib/env.ts` | Add `MANAGE_TOKEN_SECRET` to the zod schema and the server env map. Extend `checkEnv` to throw in production when it is absent, beside the existing production guards |
| `src/lib/messages.ts` | Replace five `bookingUrl`-derived manage links with `buildManageUrl(appointmentId)`: the confirmation SMS `manage_link` value (~:312, :358), the confirmation email's inline anchor and text line (~:502, :533), the reminder email template's `bookingUrl` variable value and the virtual reminder's inline anchor and text line (~:700, :724, :748), and the reminder SMS `manage_link` value (~:874, :912) |
| `src/lib/confirmation.ts` | Replace the confirmation-request SMS `manage_link` value (~:183) with `buildManageUrl(appointmentId)` |
| `src/app/api/bookings/create/route.ts` | Call `ensureManageToken` in place of `createManageToken` (~:219). The response shape does not change |
| `src/app/api/appointments/route.ts` | The same change (~:123) |
| `src/app/api/bookings/[bookingId]/route.ts` | Return `ensureManageToken(appointmentId)` on every call, replacing the issue-only-when-absent branch (~:78) |
| `docs/context/anchored-criteria.md` | Add the AC-73 to AC-88 rows |
| `src/lib/manage-tokens.ts` | Also add `redactManageTokens(body)`, which replaces `/manage/<64 hex>` with `/manage/[redacted]`. Added at VERIFY for flag F4 |
| `src/app/api/bookings/create/route.test.ts`, `src/app/api/appointments/route.test.ts`, `src/app/api/bookings/[bookingId]/route.test.ts` | Each `vi.mock` factory exports `ensureManageToken`. One assertion moves from the pre-D7 contract to D7. Added at VERIFY for flag F1 |
| `src/lib/__tests__/env.test.ts`, `src/lib/__tests__/instrumentation.test.ts` | Stub `MANAGE_TOKEN_SECRET` and `VERCEL_ENV`, and pin both production guards. Added at RE-VERIFY for flags F6 and F7 |
| `env.example` | A documented `MANAGE_TOKEN_SECRET` row |

## Data shapes

No schema change and no migration. `booking_manage_tokens` keeps its columns. `expiresAt` now holds the
appointment's `endsAt` instead of a date 90 days ahead.

```ts
// src/lib/manage-tokens.ts
export function deriveManageToken(appointmentId: string): string;
export async function ensureManageToken(appointmentId: string): Promise<string>;

// src/lib/booking-url.ts
export async function buildManageUrl(appointmentId: string): Promise<string>;
```

## Order of work

1. `env.ts`, then `manage-tokens.ts`, then `booking-url.ts`. The senders depend on all three.
2. The two booking-create routes and the resume route.
3. The five message surfaces.
4. The anchored test file and the registry rows.

## Dependencies on other slices

None. The wave holds one slice.

## Risks

| Risk | Handling |
|------|----------|
| A sender now writes to the database before it sends | One upsert per send, beside the `messageLog` write each sender already makes |
| Secret rotation invalidates every derived link | The next send heals the link, because `ensureManageToken` upserts. Record this in the environment notes |
| A rescheduled appointment moves its own expiry | The next send refreshes `expiresAt`. Reminders send before the appointment, so the link heals in time |
| `buildManageUrl` is async, while the current call sites build a string | Each call site already runs inside an async sender |

## Architecture context updates needed (apply in RETRO)

1. `docs/context/architecture-context.md` §10: a new invariant. A customer-facing manage link is derived from
   the appointment identifier, so every sender produces the same link, and no raw token is stored.
2. `docs/production/env-setup.md`: a `MANAGE_TOKEN_SECRET` row, with the note that rotation invalidates
   delivered links until the next send.
3. `docs/app-breadboard.md`: `GET /api/bookings/[bookingId]` returns a manage token on every call.
   `docs/context/api-context.md` does not exist in this repository.

## Not in this plan

- Cancellation and refund messages (#157).
- Rate limits on `/api/manage/[token]/*` (JSM audit B6).
- Slot-recovery and Sooner Alert messages, which carry `bookingUrl` as an offer link, not a manage link.
- Self-testing. VERIFY runs in a separate fresh session.

---

## Deviations recorded at IMPLEMENT (2026-11-21)

All are structural. No business rule and no criterion moved, so the gate stands.

| # | Deviation | Why |
|---|-----------|-----|
| 1 | The helper is `buildManageUrl`, not `manageUrl` | It matches `buildBookingBaseUrl` in the same file, and `messages.ts` already held a local variable named `manageUrl`, which the export would have shadowed |
| 2 | `createManageToken` stays, marked legacy in its JSDoc | `src/lib/__tests__/manage-tokens.test.ts` and the UC-8 fixture both issue a pre-#164 random token. Invariant 40 and the comment direct new senders to `ensureManageToken` |
| 3 | Outside production, the HMAC key falls back to `BETTER_AUTH_SECRET` | A local checkout and the test suite then need no extra setup. Production still throws at boot through `checkEnv`, and each environment keys its own database |
| 4 | The manage link is now unconditional | Each surface previously omitted the link when `bookingUrl` was null, which left a customer with no route to cancel. BR-1 wants the link present |
| 5 | Three senders build the link before they claim the dedup key | BR-9 needs a failed write to leave no claim behind. The confirmation SMS, the confirmation email and the reminder email all claimed the key before rendering, so a later failure would have suppressed the retry |
| 6 | `bookingUrl` left the two reminder senders' destructuring, and stays in their parameter types | The field is now unused inside both senders, which lint rejects. Keeping the type property leaves all three callers unchanged, and a comment records why it is ignored |
| 7 | `MANAGE_TOKEN_SECRET` is optional in the zod schema | `checkEnv` carries the production guard, which is the `STRIPE_CONNECT_WEBHOOK_SECRET` precedent |
| 8 | The queued RETRO update for the resume route targets `docs/app-breadboard.md` | `docs/context/api-context.md` does not exist in this repo. The breadboard holds the route rows |

## Gates run at IMPLEMENT

- `pnpm check`: 0 errors, 2 pre-existing warnings (`services/actions.ts`, `messages.ts:13`), both on master too.
- `pnpm test:anchored`: 105 of 105 across 13 files, which includes `criteria-isolation`.
- `BASE=e6f0559 pnpm blocklist`: pass, 1 commit checked.
- AC-73 and AC-87 each report `1 passed | 14 skipped`, so the commands isolate.
- The implementer did not self-verify (rule 1). VERIFY runs in a fresh session.
