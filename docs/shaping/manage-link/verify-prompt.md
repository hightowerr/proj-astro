# VERIFY prompt — manage link (#164), UC-9 V1

Run this in a **fresh session**, not as a subagent of the implementing session (rule 1).

You are the independent verifier. Branch `feat/164-manage-link` at `6b9cdad`. Wave base `e6f0559`.
Spec: `docs/use-cases/UC-9-manage-link.md`. Plan: `docs/shaping/manage-link/V1-plan.md`, whose deviation table
you read before you judge anything. Write the report to `docs/shaping/manage-link/verify.md`.

Change no source file permanently. Restore every mutation by ref, and leave `git status` empty.

The DB-backed criteria need a network that reaches Neon on TCP 5432, and `TEST_POSTGRES_URL` must be set.
Confirm that first: a connection error in fixture setup is a BLOCKED criterion, never a FAIL.

## Criteria

Run each command in `docs/context/anchored-criteria.md` for AC-73 to AC-87. The exit code is the evidence.
Each must report `1 passed | 14 skipped`, so no criterion stands on a suite-wide pass.

## Gates

- `pnpm check` — expect 0 errors. Two warnings are pre-existing: `services/actions.ts` import order and
  `messages.ts:13`. Confirm both on `master` before you accept them.
- `pnpm test:anchored` — expect 105 of 105 across 13 files, `criteria-isolation` included.
- `BASE=e6f0559 pnpm blocklist` — expect pass.

## Adversarial checks

1. **No surface still links the booking page for managing.** Grep `src/lib` for `bookingUrl` and confirm every
   remaining use is a data field, never a manage link. `messages.ts:34` holds the default email reminder body,
   whose `{{bookingUrl}}` placeholder now receives the manage link by value (D9).
2. **Nothing raw is stored.** Read the `booking_manage_tokens` columns and confirm the row holds a hash alone.
3. **One appointment, one link.** Confirm `ensureManageToken` upserts on the `appointment_id` conflict target,
   so a second call cannot insert a second row or throw.
4. **The expiry means what UC-9 says.** Confirm `expiresAt` comes from the appointment's `endsAt`, and that a
   rescheduled appointment refreshes it on the next send.
5. **BR-9 holds on every claimed surface.** Confirm the confirmation SMS, the confirmation email and the
   reminder email build the link **before** the dedup claim, and that the reminder SMS and the confirmation
   request claim nothing before rendering. A claim before a failed write would suppress the retry.
6. **The secret is required in production.** Confirm `checkEnv` throws when `MANAGE_TOKEN_SECRET` is absent and
   `NODE_ENV` is `production`, and that the non-production fallback to `BETTER_AUTH_SECRET` cannot reach
   production.
7. **No hallucinated dependency.** Confirm no new package entered `package.json` or the lockfile.
8. **No new sender bypasses the helper.** Grep for `createManageToken` and confirm its only callers are the
   legacy tests.

## Discrimination

Each mutation must turn the right criteria red, and each restores with `git checkout <ref> -- <path>`.

| # | Mutation | Expect |
|---|----------|--------|
| 1 | `git checkout 3c9b2a0 -- src/lib/messages.ts src/lib/confirmation.ts` | AC-81 to AC-85 FAIL; AC-73 to AC-80 and AC-86 stay green |
| 2 | Make `deriveManageToken` return `randomBytes(32).toString("hex")` | AC-74 and AC-86 FAIL, because the token stops being reproducible |
| 3 | Set `expiresAt` to 90 days ahead instead of the appointment end | AC-76 and AC-78 FAIL |
| 4 | Move the confirmation SMS link build back below the dedup claim | AC-87 FAIL |
| 5 | Replace the upsert with a plain insert | AC-74 or AC-80 FAIL on the conflict |

A mutation that changes nothing means the criterion is vacuous. Report it as a coverage flag.

## Human checks

TC1 to TC3 in UC-9 need staging and a real inbox, so they are BLOCKED for a code verifier. State that, and do
not create a real production booking. **#164 stays OPEN until the owner runs them.** The owner must set
`MANAGE_TOKEN_SECRET` on the target environment before any of them, or the boot fails on production and the
link cannot be built anywhere else.

## Verdict

PASS, PASS WITH FLAGS, or FAIL. A behaviour deviation from UC-9 is a decision owed: log it to
`docs/context/current-issues.md` and stop. Coverage gaps are flags, not failures, unless a criterion is
vacuous.
