# VERIFY — manage link (#164), UC-9 V1

**Verdict: PASS WITH FLAGS.** The owner answered the decision owed on 2026-11-22, and the fix is applied.
An independent re-verify is owed before merge, because the same session wrote the fix and its criterion.

**F5 was answered by the owner on 2026-11-24 and the fix is applied. No decision is outstanding.**

**Run:** 2026-11-21, fresh session, independent verifier. No implementing agent took part (rule 1).
**Branch:** `feat/164-manage-link`. **Tree at verify:** `4a47f47`. **Code under test:** `6b9cdad`.
**Wave base:** `e6f0559`. **Spec:** [UC-9](../../use-cases/UC-9-manage-link.md).
**Plan:** [V1-plan.md](V1-plan.md), deviation table read before judging.
**Gate:** the loop contract reads `shape:approved` (line 69).

## Environment

| Item | State |
|------|-------|
| `TEST_POSTGRES_URL` | Set in `.env.test.local` |
| Neon on TCP 5432 | Reachable |
| DB-backed criteria | Ran. No criterion is BLOCKED |

## Criteria — 15 of 15 PASS

Each command came from `docs/context/anchored-criteria.md`. Each exited 0 and reported
`1 passed | 14 skipped`, so no criterion rests on a suite-wide pass.

| ID | Result | ID | Result | ID | Result |
|----|--------|----|--------|----|--------|
| AC-73 | PASS | AC-78 | PASS | AC-83 | PASS |
| AC-74 | PASS | AC-79 | PASS | AC-84 | PASS |
| AC-75 | PASS | AC-80 | PASS | AC-85 | PASS |
| AC-76 | PASS | AC-81 | PASS | AC-86 | PASS |
| AC-77 | PASS | AC-82 | PASS | AC-87 | PASS |

## Gates — all green

| Gate | Result |
|------|--------|
| `pnpm check` | 0 errors, 2 warnings. Both confirmed on `master` in a throwaway worktree |
| `pnpm test:anchored` | 105 of 105 across 13 files, `criteria-isolation` included |
| `BASE=e6f0559 pnpm blocklist` | Pass, 3 commits checked |

The two warnings are `services/actions.ts:9` and `messages.ts:13` import order. On `master` the second
sits at line 12, because this wave adds one import above it. Both pre-exist.

## Adversarial checks

| # | Check | Result |
|---|-------|--------|
| 1 | No surface still links the booking page for managing | PASS |
| 2 | Nothing raw is stored in `booking_manage_tokens` | PASS |
| 3 | One appointment, one link | PASS |
| 4 | The expiry means what UC-9 says | PASS |
| 5 | BR-9 holds on every claimed surface | PASS |
| 6 | The secret is required in production | PASS |
| 7 | No hallucinated dependency | PASS |
| 8 | No new sender bypasses the helper | PASS |

**1.** Six `buildManageUrl` call sites carry every manage link: `messages.ts:287` (confirmation SMS),
`:466` (confirmation email), `:662` (reminder email), `:880` and `:918` (reminder SMS, virtual and
standard), and `confirmation.ts:185` (confirmation request). Every remaining `bookingUrl` in `src/lib`
is a data field: the `appointments` column, the senders' ignored parameter types, the calendar event
description, the merchant dashboard and the offer links. `messages.ts:34` holds the default email
reminder body, whose `{{bookingUrl}}` placeholder receives `manageHref` by value at `:754` (D9).
Outside `src/lib`, `bookingUrl` serves the merchant share link and the booking form's "Resume payment"
anchor. No surface labels a booking page "Manage".

**2.** The live table holds `id`, `appointment_id`, `token_hash`, `expires_at` and `created_at`. No raw
column exists. See flag F4, which concerns a different table.

**3.** `ensureManageToken` upserts on the `appointment_id` conflict target. The live constraint
`booking_manage_tokens_appointment_id_unique` backs it. A probe called the helper twice across a
reschedule and read exactly one row.

**4.** `expiresAt` comes from the appointment's `endsAt`. A probe moved `endsAt` forward 48 hours and
called the helper again: the row's `expiresAt` followed the move.

**5.** The confirmation SMS (`:287` before the claim at `:289`), the confirmation email (`:466` before
`:468`) and the reminder email (`:662` before `:665`) all build the link before the dedup claim. The
reminder SMS reads `checkReminderAlreadySent`, which is a query and not a claim. The confirmation
request claims after rendering. A probe forced the token write to fail and read zero dedup rows, so the
retry survives.

**6.** `checkEnv` throws `MANAGE_TOKEN_SECRET is required in production` when the secret is absent and
`NODE_ENV` is `production`. `deriveManageToken` refuses the `BETTER_AUTH_SECRET` fallback under the same
condition, proven with that fallback present. The fallback cannot reach production.

**7.** `git diff e6f0559..HEAD -- package.json pnpm-lock.yaml` is empty.

**8.** Every `createManageToken` caller is a test: three route unit tests, `manage-tokens.test.ts`, the
UC-8 anchored fixture, UC-7's mock, and two Playwright specs. No production source calls it.

## Discrimination

Each mutation was applied, measured across all 15 criteria, and restored by ref. The tree is pristine.

| # | Mutation | Expected | Observed | Verdict |
|---|----------|----------|----------|---------|
| 1 | Revert `messages.ts` and `confirmation.ts` to `3c9b2a0` | AC-81 to AC-85 fail | AC-81 to AC-85 and AC-87 fail | Discriminates |
| 2 | `deriveManageToken` returns `randomBytes(32)` | AC-74, AC-86 fail | AC-73, AC-74, AC-81 to AC-86 fail | Discriminates |
| 3 | `expiresAt` 90 days ahead | AC-76, AC-78 fail | AC-76, AC-78 fail | Discriminates |
| 4 | Confirmation SMS builds the link below the dedup claim | AC-87 fails | **Nothing fails** | **Flag F2** |
| 5 | Plain insert in place of the upsert | AC-74 or AC-80 fails | AC-74, AC-80, AC-86 fail | Discriminates |

Mutation 1 also turns AC-87 red, because the reverted sender never calls `buildManageUrl`. Mutations 2
and 5 reach further than predicted. Mutation 3 lands exactly as predicted.

## Flags

### F1 — three unit tests outside `tests/anchored` now fail (regression, fix before merge)

The wave repointed two booking-create routes and the resume route to `ensureManageToken`, and left
their `vi.mock` factories stubbing `createManageToken` alone. Vitest then raises
`No "ensureManageToken" export is defined on the "@/lib/manage-tokens" mock`.

| File | Test | Symptom |
|------|------|---------|
| `src/app/api/bookings/create/route.test.ts` | creates appointment when there is no calendar conflict | 500, expected 200 |
| `src/app/api/bookings/create/route.test.ts` | uses the selected event type duration and deposit override | 500, expected 200 |
| `src/app/api/bookings/[bookingId]/route.test.ts` | returns booking details with manage token | null, expected a token |

A `master` worktree ran the same four files and failed one test only, in
`src/app/api/appointments/route.test.ts`, which pre-exists. The three above are new.

The failures are mock staleness, not route defects. The routes behave correctly against the real module,
which AC-86 proves for the resume route. The fix is to add `ensureManageToken` to each mock factory.

### F2 — AC-87 does not pin the dedup release, so deviation 5 is unguarded

Mutation 4 moved the confirmation SMS link build below the dedup claim, and all 15 criteria stayed
green. A probe then proved the mutation changes real behaviour: after a forced token-write failure the
mutated sender leaves one `message_dedup` row, so the next run finds the key claimed and sends nothing.
Unmutated code leaves zero rows.

AC-87 asserts the rejection and the absent send. It never reads `message_dedup`. The criterion is not
vacuous, because mutation 1 turns it red, but it does not cover the half of BR-9 and D8 that deviation 5
exists to hold. A future edit could reintroduce the suppressed retry with every criterion green.

Suggested close: extend AC-87, or add a criterion, to assert zero dedup rows after a failed issue.

### F3 — `pnpm test:anchored` is the only test gate, which is how F1 escaped

The gate runs `tests/anchored` alone. The 300-plus unit tests under `src/**` run in no wave gate, so a
wave can break them and still show green. Friction signal, logged separately.

### F4 — DECISION OWED: `message_log.rendered_body` now stores the raw manage token

UC-9 Success Postconditions state "The database holds no raw manage token." That sentence is now false.

Every sender writes its rendered body to `message_log.rendered_body`, which is `notNull`. The rendered
body carries the manage link, and the manage link carries the raw 64-character token. The test database
holds 50 such rows across all five surfaces: confirmation SMS and email, reminder SMS and email, and the
confirmation request.

On `master` each `manage_link` value came from `appointment.bookingUrl`, a booking page address with no
token, so no raw token ever reached `message_log`. This wave introduces the behaviour.

Three facts set the severity:

1. The token is derived, so it is stable for the life of the appointment. One leaked row yields a
   working cancel link until that appointment ends.
2. `hashToken`'s own comment names the threat the hashing answers: "preventing token leakage in DB
   dumps." The log write reopens that path.
3. `src/app/app/appointments/[id]/page.tsx:354` renders `renderedBody` to the merchant, and
   `GET /api/messages` returns it. Both are authenticated and scoped to the shop owner, and a merchant
   can already cancel from the dashboard, so this adds no cross-tenant exposure. The exposure that
   matters is database access and any copy of it.

BR-3 reads "stores only the hash of a manage token", and its context is the token table, which complies.
The unqualified postcondition does not.

The implementation follows the plan. The plan never said the rendered body is persisted, and the spec
never anticipated it, so this is a spec-versus-implementation conflict rather than an implementer error.

**This is a decision owed, and the verifier does not resolve it.** Logged to
`docs/context/current-issues.md`. Options, for the owner:

- Accept it, and amend the UC-9 postcondition to name `booking_manage_tokens` rather than the database.
- Redact the manage URL in `renderedBody` before the log write, and keep the sent body untouched.
- Replace the token in the logged body with the appointment's manage path, and keep `bodyHash` honest.

## Human checks — BLOCKED

TC1, TC2 and TC3 need staging, a real inbox and a real phone. A code verifier cannot run them. No
production booking was created.

**#164 stays OPEN until the owner runs TC1 to TC3.**

Before any of them, the owner sets `MANAGE_TOKEN_SECRET` on the target environment. Without it the boot
throws in production, and no sender can build a link anywhere else.

## Mutations and restoration

Every mutation was restored with `git checkout <ref> -- <path>`. Two throwaway probe tests and one
`master` worktree were created and deleted. `git diff HEAD` is empty and `git status` is clean. All 15
criteria were re-run after restoration and all 15 pass.

## What blocks merge

1. F4, the decision owed. Rule 5 stops the loop here.
2. F1, the three failing unit tests.

F2 and F3 are flags. Neither blocks merge.


---

# Post-verify fix (2026-11-22)

The owner chose **Option 2** for F4: the customer still receives the real link, and the stored copy of
the message is redacted. This keeps UC-9's postcondition true, so the spec did not change and no
EVOLUTION was needed. The same session then fixed F1 and found F5.

## F4 — CLOSED by fix, re-verify owed

`redactManageTokens` in `src/lib/manage-tokens.ts` replaces `/manage/<64 hex>` with
`/manage/[redacted]`. The pattern matches a derived token and a legacy random token alike.

Four chokepoints carry every one of the ten `message_log` writes, and each now stores the redacted body:

| Chokepoint | Covers |
|------------|--------|
| `messages.ts` `logMessage` | The confirmation email and the reminder email |
| `messages.ts` confirmation SMS `baseLog` | Three inserts |
| `messages.ts` reminder SMS `baseLog` | Three inserts |
| `confirmation.ts` `baseLog` | Three inserts |

Two properties hold by construction. The Twilio `body` and the Resend `html` still carry the real
link, so the customer experience does not change. `bodyHash` still hashes the body that was sent, so
the audit fingerprint keeps describing the real message rather than the stored copy.

**AC-88** pins it: "System stores no raw manage token in the message log." It asserts the sent SMS holds
the real link, the stored row holds neither the token nor anything but the redaction marker. Registered
in `docs/context/anchored-criteria.md` and in UC-9.

Discrimination shown: neutering `redactManageTokens` to return its input turns AC-88 red, and restoring
it turns AC-88 green.

**Owed**: an independent fresh session re-verifies AC-88, because the session that wrote the fix also
wrote its criterion. The re-verify repeats the neutering above and confirms the red.

## F1 — CLOSED

The three `vi.mock` factories now export `ensureManageToken`. One assertion in
`src/app/api/bookings/[bookingId]/route.test.ts` encoded the pre-D7 contract — it required the route to
issue no token when a row already existed, and it passed only because the missing mock drove the route
into its catch. It now asserts D7: the route returns the token on every call. The three named failures
pass, and the suite matches the `master` baseline.

## F5 — CLOSED by fix (owner decision, 2026-11-24)

Found by running the whole suite against a `master` baseline, which is the F3 lesson applied.

`src/lib/env.ts` carries `isProductionRuntime()`, whose comment names this exact trap: Vercel Preview
runs with `NODE_ENV=production`, so `NODE_ENV` alone cannot tell production from preview, and `VERCEL_ENV`
decides. The mock-switch guard at `env.ts:335` uses it.

The wave's two new guards do not. `env.ts:313` and `manage-tokens.ts:38` both read
`process.env.NODE_ENV === "production"` directly. Two consequences follow:

1. A Preview deployment throws at boot unless `MANAGE_TOKEN_SECRET` is set on Preview.
2. On Preview, `deriveManageToken` refuses the `BETTER_AUTH_SECRET` fallback, so no manage link can be
   built there even if boot were reached.

Five existing unit tests already encode the intent and fail at `6b9cdad`, before any fix in this
session: four in `src/lib/__tests__/env.test.ts` (including "checkEnv passes on Vercel Preview with
TWILIO_TEST_MODE set") and one in `src/lib/__tests__/instrumentation.test.ts`. Each fails because
`checkEnv` now throws `MANAGE_TOKEN_SECRET is required in production` before reaching the assertion
under test.

UC-9's precondition says `checkEnv` enforces the secret "in production", and D5 says "required in
production". Vercel Preview is not production by this repo's own definition, so the guard is stricter
than the spec. **Two directions, and the choice is the owner's:**

- **Use `isProductionRuntime()` in both guards.** Preview boots and falls back to `BETTER_AUTH_SECRET`,
  matching the repo's existing convention and the five existing tests. Each environment keys its own
  database, which deviation 3 already relies on.
- **Keep the strict guard, and set `MANAGE_TOKEN_SECRET` on Preview and staging.** Stronger, and it
  requires updating the five tests and the environment notes.

**Owner decision, 2026-11-24: neither option as posed. Both.** The code uses `isProductionRuntime()`, and
`MANAGE_TOKEN_SECRET` stays set on Preview and Development, so the fallback is never reached outside a local
checkout. The decision was reasoned through the Mental Models library: Procrustean Bed named the defect (a
category forced onto three environments), Iatrogenics named the side effect (the guard masked the three
mock-switch guards and silenced the tests that detect this class of error), Defensive Decision Making tested
whether strictness bought anything real, Margin of Safety located the true risk at the shared database rather
than at the `NODE_ENV` check, and False Trade-offs dissolved the binary.

Applied:

1. `manage-tokens.ts` `getManageTokenSecret` uses `isProductionRuntime()`.
2. `env.ts` moves the `MANAGE_TOKEN_SECRET` guard **after** the mock-switch block and uses
   `isProductionRuntime()`. Placement matters: the guard previously threw at line 313, before `checkEnv`
   reached the `STRIPE_MOCKED`, `PLAYWRIGHT` and `TWILIO_TEST_MODE` guards at line 335, so one protective
   check was masking three others.
3. `MANAGE_TOKEN_SECRET` stays on Production, Preview and Development in Vercel.

**All five tests pass with no test edited.** That is the evidence the fix matches the intent the repo already
held, rather than the tests being bent to fit new code.

No new criterion was added. The five existing unit tests pin this behaviour, and adding an `AC-` would be a
spec change for behaviour UC-9 already implies through its precondition.

**Still open, and outlives #164**: the general Preview `POSTGRES_URL` points at the production database. That
is the real fragility this decision circled. Logged separately in `docs/context/current-issues.md`.

## Full-suite comparison

| Run | Result |
|-----|--------|
| Branch, after the fixes | 7 failed, 799 passed, 806 total |
| `master` baseline | 3 failed, 786 passed, 789 total |

Two failures are shared and pre-exist: `email-template-rendering.test.ts` "preserves HTML structure
after rendering" and `appointments/route.test.ts` "creates an appointment and returns 200". The five
remaining branch failures are F5, and all five fail at `6b9cdad` too. `master` also failed one anchored
UC-8 test in that run which the branch passed, so that one looks order-dependent and is unrelated.

## Gates after the fix

| Gate | Result |
|------|--------|
| 16 criteria, AC-73 to AC-88 | All exit 0, each `1 passed | 15 skipped` |
| `pnpm check` | 0 errors, the same 2 pre-existing warnings |
| `pnpm test:anchored` | 106 of 106 across 13 files |
| `BASE=e6f0559 pnpm blocklist` | Pass |

The second warning now reads `@/lib/html` should precede `@/lib/manage-tokens` rather than
`@/lib/queries/messages`. It is the same misplaced import on the same line, reported against its new
neighbour.

## Gates after the F5 fix (2026-11-24)

| Gate | Result |
|------|--------|
| 16 criteria, AC-73 to AC-88 | All exit 0 |
| `pnpm check` | 0 errors, the same 2 pre-existing warnings |
| `pnpm test:anchored` | 106 of 106 across 13 files |
| `BASE=e6f0559 pnpm blocklist` | Pass |
| `src/lib/__tests__/env.test.ts` + `instrumentation.test.ts` | 15 of 15, no test edited |
| Full suite | 804 passed, 2 failed — **both fail on `master` too** |

The branch now matches the `master` baseline exactly. No regression remains.

## What blocks merge now

1. The independent re-verify, in a fresh session. This session wrote the F4 fix, its criterion AC-88, and the
   F5 fix, so none of it is self-verifiable (rule 1). The re-verify re-runs AC-73 to AC-88, confirms that
   neutering `redactManageTokens` turns AC-88 red, and confirms the five env tests fail again if either guard
   returns to a raw `NODE_ENV` check.


---

# RE-VERIFY (2026-11-24) — independent fresh session

**Verdict: PASS WITH FLAGS.** The F4 fix, its criterion AC-88, and the F1 fix all hold. The F5 fix is
correct in the code. The evidence the F5 section cites does not hold, which is flag F6 and flag F7.

**Run:** 2026-11-24, fresh session. No implementing agent took part (rule 1). This session wrote no
source file and ran no fix.
**Code under test:** `9e6a9cc`. **Wave base:** `e6f0559`. **Branch:** `feat/164-manage-link`.
**Tree:** clean before the run, clean after it. `git status` and `git diff HEAD` both read empty.
**Scope:** AC-73 to AC-88, the three gates, the two owed discriminations, the F1 fix, and the F4
chokepoint claims.

The working tree was clean at `9e6a9cc`, so the checks ran in place rather than from an archive export.
`git status` was asserted empty before each measurement and after every restoration.

## Environment

| Item | State |
|------|-------|
| `TEST_POSTGRES_URL` | Set in `.env.test.local` |
| Neon on TCP 5432 | Reachable. AC-73 passed on the first attempt |
| DB-backed criteria | Ran. No criterion is BLOCKED |
| `MANAGE_TOKEN_SECRET` | Present in `.env.local`, which `vitest.config.mts` loads. See F7 |

## Criteria — 16 of 16 PASS

Each command came from `docs/context/anchored-criteria.md`. Each exited 0 and reported
`1 passed | 15 skipped`, so no criterion rests on a suite-wide pass.

| ID | Result | ID | Result | ID | Result | ID | Result |
|----|--------|----|--------|----|--------|----|--------|
| AC-73 | PASS | AC-77 | PASS | AC-81 | PASS | AC-85 | PASS |
| AC-74 | PASS | AC-78 | PASS | AC-82 | PASS | AC-86 | PASS |
| AC-75 | PASS | AC-79 | PASS | AC-83 | PASS | AC-87 | PASS |
| AC-76 | PASS | AC-80 | PASS | AC-84 | PASS | AC-88 | PASS |

All 16 were re-run after every mutation was restored. All 16 exit 0.

## Gates — all green

| Gate | Result |
|------|--------|
| `pnpm check` | 0 errors, 2 warnings |
| `pnpm test:anchored` | 106 of 106 across 13 files |
| `BASE=e6f0559 pnpm blocklist` | Pass, 4 commits checked |

The two warnings are the pre-existing import-order pair: `services/actions.ts:9` and `messages.ts:14`.
The wave touches neither file's import placement. `git diff e6f0559..HEAD` leaves `services/actions.ts`
untouched, so that warning pre-exists by construction.

## Owed discrimination 1 — `redactManageTokens` neutered

`redactManageTokens` was changed to return its input unchanged. All 16 criteria then ran.

| Measurement | Result |
|-------------|--------|
| AC-88 under the mutation | **FAIL** |
| AC-73 to AC-87 under the mutation | All 15 still pass |
| AC-88 after `git checkout HEAD -- src/lib/manage-tokens.ts` | PASS |

The mutation turns exactly one criterion red, and the right one. AC-88 is neither vacuous nor broad.
**Owed discrimination 1: CONFIRMED.**

## Owed discrimination 2 — a raw `NODE_ENV` guard — NOT CONFIRMED

The F5 section states that five existing unit tests pin the fix. They do not pin the predicate. Three
mutations measured it.

| # | Mutation | Expected | Observed |
|---|----------|----------|----------|
| 1 | `env.ts:339` predicate back to `process.env.NODE_ENV === "production"` | Five tests fail | **15 of 15 pass** |
| 2 | `manage-tokens.ts:43` predicate back to a raw `NODE_ENV` check | Five tests fail | **15 of 15 pass, and all 16 criteria pass** |
| 3 | `git checkout 6b9cdad -- src/lib/env.ts`, the whole F5 regression | Five tests fail | **15 of 15 pass** |

Mutation 3 restores the exact pre-fix file and nothing goes red. So the gate does not distinguish the
fixed code from the unfixed code, and **the F5 section's evidence sentence is wrong**.

The cause is F7 below. With `MANAGE_TOKEN_SECRET` absent from the environment, the same three
measurements behave as the F5 section describes:

| Code | `MANAGE_TOKEN_SECRET` absent | `MANAGE_TOKEN_SECRET` present |
|------|------------------------------|-------------------------------|
| `6b9cdad`, before the fix | 5 of 15 fail | 15 of 15 pass |
| `9e6a9cc`, after the fix | 1 of 15 fails | 15 of 15 pass |

So the five tests do discriminate the regression, by four failures, but only on a checkout that does
not set the secret. The original verifier ran without it. The owner then set it, as the F5 fix records,
which masked the signal. **The production code is correct. Only its evidence is unsound.**

## Independent audit of the F4 fix

| # | Claim | Result |
|---|-------|--------|
| 1 | Four chokepoints carry every `message_log` write | **CONFIRMED** |
| 2 | `bodyHash` still hashes the body that was sent | **CONFIRMED** |
| 3 | The customer still receives the real link | **CONFIRMED** |
| 4 | BR-9 ordering survives the fix | **CONFIRMED** |

**1.** `src/lib` holds ten `insert(messageLog)` calls: seven in `messages.ts` and three in
`confirmation.ts`. Nine spread a `baseLog` object, and each of the three `baseLog` literals sets
`renderedBody: redactManageTokens(...)`. The tenth is `logMessage`, which redacts at `messages.ts:201`.
Outside those four sites, no non-test file assigns `renderedBody`. Ten of ten writes are redacted.

**2.** All four sites hash the unredacted string: `messages.ts:196`, `:374`, `:931` and
`confirmation.ts:188` each pass `renderedBody` to `hashBody` before the redaction is applied.

**3.** AC-88 asserts the sent SMS body contains `${ORIGIN}/manage/${token}` with the real derived token,
and that the stored row holds neither the token nor anything but `/manage/[redacted]`.

**4.** The fix shifted line numbers, so the ordering was re-read rather than carried over. The
confirmation SMS builds at `:289` and claims at `:291`. The confirmation email builds at `:469` and
claims at `:471`. The reminder email builds at `:665` and claims at `:668`. The reminder SMS reads
`checkReminderAlreadySent` at `:856`, a query and not a claim. The confirmation request builds at
`confirmation.ts:186` and claims later. BR-9 holds on every claimed surface.

## F1 — CONFIRMED CLOSED

`src/app/api/bookings/create/route.test.ts` and `src/app/api/bookings/[bookingId]/route.test.ts` run
13 tests across 2 files. All 13 pass. The three named failures are gone.

## Full-suite comparison

| Run | Result |
|-----|--------|
| Branch at `9e6a9cc` | 2 failed, 804 passed, 806 total, 92 files |
| `master` at `e6f0559`, throwaway worktree | 3 failed, 786 passed, 789 total, 91 files |

Two failures are shared and pre-exist: `email-template-rendering.test.ts` "preserves HTML structure
after rendering" and `appointments/route.test.ts` "creates an appointment and returns 200". The third
`master` failure is `uc-8-connect-payments.test.ts` AC-68, which the branch passes, so it is
order-dependent and unrelated. **The branch introduces no regression.** The 18 extra passing tests are
this wave's own.

## Flags

### F6 — neither production guard's predicate is pinned by any test (coverage, does not block merge)

Reverting `env.ts:339` or `manage-tokens.ts:43` to `process.env.NODE_ENV === "production"` leaves all 16
criteria green and all 15 env tests green. A future edit could reintroduce the F5 defect with every gate
green, and the defect is invisible locally: it appears only on a Vercel Preview deployment.

The guards are correct today. Nothing holds them there.

Suggested close: add a test that stubs `VERCEL_ENV=preview` and `NODE_ENV=production` with
`MANAGE_TOKEN_SECRET` unset, and asserts `checkEnv` does not throw and `deriveManageToken` returns a
token. One test covers both guards and both halves of the owner's decision.

### F7 — two test files do not stub `MANAGE_TOKEN_SECRET`, so the F5 evidence is environment-dependent

`vitest.config.mts:6` loads `.env.local`, which holds `MANAGE_TOKEN_SECRET`. Neither test file stubs it.

`src/lib/__tests__/instrumentation.test.ts:4` states the contract the file breaks: "Every key is stubbed
explicitly so the tests do not depend on the contents of a local `.env`." `MANAGE_TOKEN_SECRET` is
absent from both `REQUIRED` and `OPTIONAL`, so `stubEnv` leaves it at the ambient value.
`env.test.ts` `stubAll` has the same gap.

Two consequences follow:

1. The F5 section's claim, "All five tests pass with no test edited. That is the evidence the fix matches
   the intent the repo already held", does not hold. The identical 15 of 15 appears at `6b9cdad`.
2. On a checkout that does not set `MANAGE_TOKEN_SECRET`, one test fails at `9e6a9cc`:
   `instrumentation.test.ts` "logs an [env] warning in production when Google OAuth is not configured".
   It stubs `NODE_ENV=production` with no `VERCEL_ENV`, so `isProductionRuntime()` returns true and
   `checkEnv` throws rather than warning. That test encodes the pre-#164 contract, where no manage secret
   existed.

This repository runs no CI workflow, so no shared pipeline is affected. A new contributor, or a rebuilt
checkout, meets the failure.

The anchored suite is unaffected. `tests/anchored/uc-9-manage-link.test.ts:116` sets
`MANAGE_TOKEN_SECRET` explicitly in `beforeEach`, so all 16 criteria are self-contained.

Suggested close: add `MANAGE_TOKEN_SECRET` to `REQUIRED` in `instrumentation.test.ts` and to `FULL` in
`env.test.ts`, then re-run the F5 discrimination and record the four-failure result.

### F2 — carried forward, still open

AC-87 still does not read `message_dedup`, so deviation 5 remains unguarded. This re-verify did not
re-measure it. The original finding stands.

### F3 — carried forward, still open

`pnpm test:anchored` remains the only test gate. F6 and F7 are both instances of the same shape: the
wave's non-anchored behaviour rests on tests no gate runs.

## Human checks — BLOCKED

TC1, TC2 and TC3 need staging, a real inbox and a real phone. A code verifier cannot run them. No
production booking was created. **#164 stays OPEN until the owner runs TC1 to TC3.**

`MANAGE_TOKEN_SECRET` is already set on Production, Preview and Development, per the F5 fix, so the
boot guard will not stop the deploy.

## Mutations and restoration

Four mutations ran, each restored with `git checkout <ref> -- <path>`. One `master` worktree was created
and removed. `git status` and `git diff HEAD` both read empty afterwards, and all 16 criteria were
re-run and pass. No source file changed permanently.

## What blocks merge now

**Nothing on the code.** The F4 fix, AC-88, the F1 fix and the F5 fix all hold, and the branch matches
the `master` baseline. The re-verify owed by rule 1 is complete.

F6 and F7 are coverage flags. Neither is a behaviour deviation and neither is a vacuous criterion, so
neither blocks merge. Both are worth closing before the next wave touches these guards.

#164 stays OPEN until the owner runs TC1 to TC3 on staging.

---

# TC1 local rehearsal (2026-11-27)

**Not TC1.** TC1 requires staging, which will not build — `next/font/google` fails to resolve under
Turbopack, recorded in `current-issues.md`. This ran the same flow locally, against the `dev` Neon branch,
with Stripe in test mode and **Resend sending a real email**. The link-building code is identical in every
environment apart from the origin, so the substance carries; the environment does not.

## What ran

A free booking on `trimz` through an ngrok tunnel, so the emailed link was reachable from a phone.
`trimz` has no connected account, so no deposit was taken.

## Result

| Step | Result |
|------|--------|
| 1. Book | PASS, after extending the shop's trial by hand |
| 2. Confirmation email arrives | PASS, delivered by Resend |
| 3. The email's manage link addresses the manage page | **PASS** — `/manage/<64 hex>`, not `/book/trimz?appointment=…` |
| 4. The token is the derived one | **PASS** — equals `deriveManageToken(appointmentId)` exactly |
| 5. The token resolves | **PASS** — `validateToken` returns the right appointment |
| 6. Nothing raw is stored | **PASS** — both logged bodies hold `/manage/[redacted]` and no token |
| 7. Open the manage page | **FAIL** — "Booking not found", from a valid token. See below |
| 8. Cancel and refund | NOT RUN — blocked by step 7, and no usable test-mode connected account exists |

Steps 3, 4 and 6 are the ones that matter. They confirm in a delivered message what AC-73, AC-74, AC-82
and AC-88 assert in the suite: the customer receives a working link, every sender reproduces it, and the
database keeps no copy.

## The failure at step 7 — a real defect

The token validates. `validateToken` returns the appointment, status `booked`, expiry 12:00Z against a
06:43Z clock. The page still renders "Booking not found".

`src/lib/queries/appointments.ts:852` creates the `policyVersions` row only inside `if (paymentsEnabled)`.
`src/app/manage/[token]/page.tsx:83` calls `notFound()` when `policyId` is null. So a booking taken by a
shop that does not charge a deposit has no policy version, and its manage link is dead on arrival.

12 of 78 appointments on the dev branch carry a null `policyVersionId`.

This is not a regression, and no criterion could have caught it: UC-9 states that the manage page's
rendered states are human checks TC1 and TC2, not criteria. The first run of TC1 found it.

Logged as a decision owed in `docs/context/current-issues.md`.

## Three findings the suite could not have produced

**Resend click tracking rewrites the href.** The delivered link is
`https://us-east-1.resend-clicks.com/CL0/<url-encoded manage link>/…`, so the raw token reaches Resend's
click-tracking logs. This is the exposure F4 closed, one hop out, and outside UC-9's threat model. A
decision is owed on whether click metrics are worth it.

**No test shop can produce a booking without hand-editing.** Every shop without a connected account has an
expired trial, and all three bookable shops fail at Stripe. The run proceeded only after extending
`trimz`'s trial in the dev database.

Both are logged in `docs/context/current-issues.md`.

## Still owed

TC1 proper, TC2 and TC3 on staging, once the font build failure is fixed. The cancel and refund half of
TC1 needs a genuine test-mode connected account.

---

# Step 7 defect — FIXED 2026-11-28

**Owner decision**: create a policy version for every booking, rather than making the manage page
tolerate a null policy.

`createAppointment` now calls `ensureShopPolicy` and inserts the `policyVersions` row unconditionally.
Only the tier-pricing and deposit computation stays behind `if (paymentsEnabled)`, so a paid booking
produces the identical snapshot it did before. A free booking snapshots `paymentMode: "none"`,
`depositAmountCents: null`, and the shop's real `cancelCutoffMinutes`, and `paymentRequired` stays false.

| Measurement | Result |
|-------------|--------|
| Free booking's `policyVersionId` | present, `mode=none deposit=null cutoffMin=1440` |
| Free booking's manage page | **HTTP 200**, cancel control present |
| Pre-fix booking from the TC1 email | **HTTP 404**, unchanged |
| `paymentRequired` on a free booking | false |

**AC-89** pins the precondition the page needs, not the page itself, because UC-9 assigns the page's
rendered states to human checks. Gating the snapshot again turns AC-89 red with
`expected null not to be null`; restoring it turns AC-89 green.

Gates: `pnpm check` 0 errors with the two pre-existing warnings; 17 criteria AC-73 to AC-89 each exit 0
and isolate; `pnpm test:anchored` 107 of 107 across 13 files; `BASE=e6f0559 pnpm blocklist` pass.

**Not repaired**: the 12 appointments carrying a null `policyVersionId`, including the one from the TC1
email. That follows from the option chosen, and a backfill is a separate decision.

**Owed**: independent verification. This session found the defect, wrote the fix, and wrote its
criterion, so none of it is self-verifiable (rule 1).

---

# TC1 local rehearsal, re-run after the fix (2026-11-28)

Run through the browser by the owner, on a booking made after `41d07de`, with the link taken from the
delivered confirmation email.

| Step | Result |
|------|--------|
| 1. Book on `trimz` | PASS |
| 2. Confirmation email arrives | PASS, delivered by Resend |
| 3. The email's link addresses the manage page | PASS |
| 4. The page renders the booking | **PASS** — this returned 404 before the fix |
| 5. Cancel from the page | **PASS** — `93ceb1a8` reads `status=cancelled`, `financialOutcome=settled` |
| 6. Refund | BLOCKED — no shop has a usable test-mode connected account |
| 7. Cancellation message | **NONE SENT — expected, this is #157** |

The contrast is recorded in the data. `93ceb1a8`, created after the fix, carries a policy version and
cancelled cleanly. `d18c5fa1`, the booking from the first TC1 email, still carries a null
`policyVersionId` and still returns 404.

## No cancellation message, and that is correct

The message log for the cancelled booking holds `sms/booking_confirmation` and
`email/booking_confirmation`, both sent, and no cancellation message of any kind. Nothing sends one: the
`cancellation_confirmation` purpose exists in `message_purpose` and no code writes it. UC-9 scopes this
out in its own words — "The messages sent after a cancellation are #157" — and D4 records that #157
follows in its own wave.

**#164 raises the priority of #157.** Until now few customers could cancel themselves, so the silence
was rarely reached. Every customer can now, and the only confirmation they receive is the page in front
of them.

## Still owed

TC2 on a phone with no session. TC3's reminder SMS. TC1 proper on staging, which is blocked on the font
build failure. The refund half of TC1, which needs a genuine test-mode connected account.

---

# TC2 — PASS (2026-11-28, owner, on a phone)

**Check**: "Open the same link on a phone, in a browser with no session, and reach the cancel control."

The owner opened a derived manage link for an upcoming booked appointment on `trimz` on a phone, and
reported seeing the booking and the cancellation button.

| Condition | Result |
|-----------|--------|
| A different device from the one that booked | PASS |
| No merchant session on that device | PASS |
| The page renders the booking | PASS |
| The cancel control is present | PASS |

The first attempt failed at the network, not the product. The phone could not resolve the ngrok tunnel,
because a DNS-layer filter blocks `*.ngrok-free.app`; the same filter had already rewritten the desktop
click through `redirect.whalebone.io`. From the public internet the same URL answered 200, including
under an iPhone user agent, so the tunnel and the page were healthy throughout.

**Recorded as a local rehearsal of TC2**, not TC2 proper, for the same reason as TC1: it ran against the
dev branch through a tunnel rather than against staging. The condition TC2 actually tests — a phone with
no session reaching a cancel control from a derived link — was met.

## Remaining

- TC3: trigger the reminder job and confirm the reminder SMS link reaches the manage page. Blocked
  locally, because `TWILIO_TEST_MODE=true` means no SMS is delivered.
- TC1's refund half, which needs a shop with a usable test-mode connected account.
- All three on staging, once a build succeeds there. The production build of 2026-11-28 passed with no
  font failure, so the staging failure now looks like a transient window rather than a structural fault.
