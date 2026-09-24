# V1: Save Outcome — Plan

**Use case:** [UC-1](../../use-cases/UC-1-save-availability-hours.md), AC-1 to AC-11. **Shape parts:** C1, C2, C4.1, C4.3, C4.4.
**Design:** [DESIGN-BRIEF.md](./DESIGN-BRIEF.md) sets copy, tokens, placement and ARIA. Follow it exactly.
**Demo:** save valid hours → "Saved". Save 17:00–09:00 → the day shows the server error. A refresh shows the old hours.

## Files

| File | Change |
|------|--------|
| `src/lib/availability-hours.ts` (new) | C1. `CLOSE_BEFORE_OPEN_MESSAGE = "Close time must be after open time"`. `validateDayHours(days)` takes `{ dayOfWeek, isClosed, openTime, closeTime }[]` and returns `Record<number, string>`, one entry per invalid open day. Malformed time → "Use HH:MM". Imports only `parseTimeToMinutes` from `@/lib/booking` (client-safe: `date-fns-tz` only). |
| `src/app/app/settings/availability/actions.ts` | C2. Return `AvailabilityActionResult` = `{ ok: true }` \| `{ ok: false; fieldErrors: Record<number, string> }` \| `{ ok: false; error: string }`. Read all 7 days into the C1 shape, call `validateDayHours`, return `fieldErrors` before the transaction when not empty. Invalid timezone, slot length or buffer → `{ ok: false, error }`. Auth and ownership failures keep throwing. Transaction and `revalidatePath` calls stay as they are. |
| `src/components/settings/availability-settings-form.tsx` | C4. `action` prop returns `Promise<AvailabilityActionResult>`. Replace `isSubmitting` with `useTransition`. Add `status: "idle" \| "saved" \| "failed"` and `serverErrors: Record<number, string>`. `<form onChange>` sets status to idle (AC-9). Render `serverErrors[day]` under each row with `id="day-N-error"`, `aria-invalid` and `aria-describedby` on both inputs. "Saved" markup copied from `reminder-timings-form.tsx:359-366`. Failure text `role="alert"`, `var(--al-error)`. A rejected promise → `failed`. |
| `src/app/app/settings/availability/actions.test.ts` | Update the buffer test: expect `{ ok: false, error }`, not a throw. Auth tests keep `rejects.toThrow`. |
| `vitest.config.mts` | Add `tests/anchored/**/*.test.{ts,tsx}` to `include`. Narrow the `tests/**` exclude so it still excludes Playwright specs and recorder folders, but not `tests/anchored/`. Check with `pnpm vitest list tests/anchored`. |
| `package.json` | Add `"test:anchored": "vitest run tests/anchored"`. |
| `tests/anchored/uc-1-save-availability.test.ts` (new) | AC-1 to AC-7. Node environment. Mock `db`, `requireShopAuth` and `revalidatePath` as `actions.test.ts` does. AC-2 asserts `db.transaction` is not called. Each test name starts with its AC ID. |
| `tests/anchored/uc-1-availability-form.test.tsx` (new) | AC-8 to AC-11. `// @vitest-environment jsdom`, Testing Library as in `stripe-connect-card.test.tsx`. Pass a stub `action`. |

## Order

1. C1 module and a server test for AC-1 (fails first).
2. Action result type and the server tests AC-1 to AC-7.
3. Form outcome state and the form tests AC-8 to AC-11.
4. `pnpm check`, `pnpm blocklist`, `pnpm test:anchored`, `pnpm vitest run src/app/app/settings/availability`.

## Risks

- `onChange` on the form clears "Saved" for any input, including the radio pills. That is the intended AC-9 behaviour.
- Next.js 16 Server Actions: a returned plain object serialises. No `Date` or class values in the result.
