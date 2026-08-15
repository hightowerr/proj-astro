# Friction: Deferred Connect Verification Flags

**Source:** Wave-all verification (2026-08-15)
**Severity:** Low (3) + Medium (1)

## 1. Duplicated `getTrialDay()` utility

`getTrialDay(trialEndsAt: Date | null): number` is defined identically in:
- `src/app/app/dashboard/page.tsx:17-20`
- `src/app/app/appointments/page.tsx:85-88`

Should be extracted to `src/lib/trial.ts` or similar. The `extract-for-testability` pattern applies — pure function, easily shared, maintenance risk if trial duration changes from 14 days.

## 2. Hardcoded hex colours in connect-card amber variant

`connect-card.tsx` uses `#7a4715` and `#8a5a2a` for amber text. Code standards require `--al-*` tokens. These values come from the design prototype (spec 04 explicitly lists them) but no matching tokens exist in `globals.css`. Low risk unless the palette changes.

## 3. Type assertion instead of runtime validation

`connect-prompt-event/route.ts` uses `body as { eventType, triggerType }` instead of Zod or manual enum validation. Invalid enum values return 500 (Postgres constraint) instead of 400. Not a security issue but violates the "validate before logic" standard.

## 4. Bare catch swallows NEXT_REDIRECT (Medium)

`connect-prompt-event/route.ts:46` `catch {}` catches all errors including `NEXT_REDIRECT` from `requireAuth()`. Unauthenticated requests return 500 instead of redirect. Zero practical impact (client `.catch(() => {})`), but masks auth failures. Fix: re-throw redirect errors or move `requireAuth()` above the try/catch. Logged to `docs/context/current-issues.md` as fix issue.
