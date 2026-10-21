# VERIFY — BR-5 history floor (UC-4, #128)

**Verdict: PASS.** Independent fresh session, 2026-10-20.

## Acceptance criteria (exit 0)

| AC | Result | Notes |
|----|--------|-------|
| AC-29 | PASS | DB-backed, ran ~600ms (not skipped). resolve-outcomes floors `endsAt >= floor`. |
| AC-30 | PASS | DB-backed, ran ~350ms. `findExpiredConfirmationAppointments` floors `confirmationDeadline >= floor`. |
| AC-31 | PASS | Both routes return 500 and do no work when the floor is unset. |
| AC-24 | PASS | vercel.json holds exactly ten scheduled paths. |

POSTGRES_URL loaded via `.env.local` (dotenv in `vitest.config.mts`); `requirePostgresUrl` throws rather than skips, so a silent skip cannot pass. Confirmed running, not BLOCKED.

## Regression + gates

- `resolve-outcomes/route.test.ts` + `expire-confirmations/route.test.ts`: 11/11 pass (real routes, floor env set).
- `pnpm test:anchored`: 5 files / 32 tests pass.
- `pnpm check`: 0 errors (2 pre-existing import/order warnings only). `pnpm blocklist`: pass.

## Adversarial checks (all PASS)

- Fail-closed guard returns 500 before any `db.execute`/advisory lock in both routes.
- `resolve-outcomes` floors both the candidate select and the orphaned-cancellation backfill.
- `findExpiredConfirmationAppointments` requires the floor and applies `gte(confirmationDeadline, floor)`.
- vercel.json ↔ AC-24 expected array ↔ docs: zero drift. `connect-reengagement` not scheduled.
- Architecture §4 Scheduled (10) / Held (1), invariant 35 present. background-jobs.md and env-setup.md agree.
- No hallucinated imports or symbols.

## Flags (non-blocking)

- AC-29/AC-30 isolation: resolve-outcomes selects globally, but the seeding is isolation-safe (pre-floor row dated 2019 below every suite's floor; post-floor rows paid → settled, never a no-show; confirmation rows end in the future so resolve-outcomes ignores them). `fileParallelism: false` serializes files in-run. Residual risk only from a separate concurrent `pnpm` against the same DB — well mitigated.
- Pre-existing cosmetic vite dynamic-import warning in `uc-2-cron-execution.test.ts`.
