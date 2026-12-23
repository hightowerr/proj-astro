# VERIFY — free-booking-scoring (#230), UC-11 V1 and V2

**Verdict: PASS WITH FLAGS.** Every criterion passes, every gate passes, and every criterion is
discriminated. Two flags name readers of the old rule that the spike missed. Neither breaks a criterion.

| Field | Value |
|---|---|
| Date | 2026-12-23 |
| Verifier | Independent session (rule 1). No implementing context. |
| Commit under test | `163e0fe` on `feat/230-free-booking-scoring` |
| Wave base | `28c5c59` (V1), `43a44ee` (V2) |
| Spec | `docs/use-cases/UC-11-merchant-reads-a-tier-built-from-evidence.md` |
| Plans | `shape/wave-1/V1-plan.md`, `shape/wave-2/V2-plan.md` (both deviation tables read) |
| Criteria | AC-113 to AC-123, 11 of 11 PASS |
| Gates | 4 of 4 PASS |
| Discrimination | 9 mutations, 9 of 9 discriminate; 2 of the prompt's 8 predictions were wrong |
| Adversarial | 5 checks: 3 PASS, 2 PASS WITH FLAGS |
| Human checks | TC1 to TC3 BLOCKED (staging) |

## Method — archive export

Another session could rebuild the worktree during the run, so every check ran from a git-archive export of
`163e0fe`, never the worktree (skill `verify-from-archive-export`).

- Export: `/tmp/claude-1000/s/520746066617/scratchpad/exp-230`, the full tree of `163e0fe`.
- The export carries its own `.git` with `HEAD` at `163e0fe` and an alternates pointer to
  `/home/yunix/learning-agentic/ideas/proj-astro/.git/objects`, so history-reading checks work.
- `node_modules` is a symlink to the worktree's. `.env` and `.env.local` are symlinks; `.env.test.local` is
  a copy. No secret was copied out of the repo.
- A baseline export of `master` (`ecc021f`) at `exp-master` confirmed the pre-existing failures.
- `git status` read empty in the export and in the worktree, before and after the run. No source file in the
  repository changed.

**One method note.** The first `pnpm test:anchored` run failed AC-71 (`uc-8-connect-payments`) because the
export had no `.env.local`, and `vitest.config.mts` loads it. AC-71 failed the same way on the `master`
export, so the failure was the export's, not the wave's. With `.env` and `.env.local` symlinked the suite
passes whole. Every result below is from the complete environment.

## Criteria — 11 of 11 PASS

Each command ran alone. Each reports `1 passed | 10 skipped`, so no criterion rests on a file-wide pass.

| ID | Exit | Report |
|---|---|---|
| AC-113 | 0 | 1 passed \| 10 skipped (11) |
| AC-114 | 0 | 1 passed \| 10 skipped (11) |
| AC-115 | 0 | 1 passed \| 10 skipped (11) |
| AC-116 | 0 | 1 passed \| 10 skipped (11) |
| AC-117 | 0 | 1 passed \| 10 skipped (11) |
| AC-118 | 0 | 1 passed \| 10 skipped (11) |
| AC-119 | 0 | 1 passed \| 10 skipped (11) |
| AC-120 | 0 | 1 passed \| 10 skipped (11) |
| AC-121 | 0 | 1 passed \| 10 skipped (11) |
| AC-122 | 0 | 1 passed \| 10 skipped (11) |
| AC-123 | 0 | 1 passed \| 10 skipped (11) |

No hallucinated dependency. Every import in the anchored file resolves, and `tsc --noEmit` passes.

## Gates — 4 of 4 PASS

| Gate | Result |
|---|---|
| `pnpm check` | PASS. 0 errors, 2 warnings. Both warnings reproduce on the `master` export: `settings/services/actions.ts:9` and `messages.ts:14`, both `import/order`. Pre-existing, accepted. |
| `pnpm test:anchored` | PASS. 17 files, 155 tests, all pass, `criteria-isolation` included. |
| `pnpm vitest run` | 887 passed, 2 failed, matching the implementer's count. Both failures reproduce on the `master` export: `email-template-rendering` ("preserves HTML structure after rendering") and `appointments/route` ("creates an appointment and returns 200"). Pre-existing, accepted. |
| `BASE=28c5c59 pnpm blocklist` | PASS, "2 commits checked against 28c5c59". The guard saw the wave's own two commits and nothing later (rules 14, 15). |

## Discrimination — 9 of 9 mutations discriminate

Each mutation was applied to the export, the named criteria run, then the file restored with
`git checkout -- .` and the criteria rerun. `git status` read empty after every restore.

| # | Mutation | Predicted red | Observed red | Observed green after restore |
|---|---|---|---|---|
| 1 | `isEvidentialVoid` returns `financialOutcome === "voided"` | 113, 114, 117, 118, 123 | 113, 114, 117, 123 — **118 stayed green** | all |
| 2 | Drop the status check from `noShowWhere` | 119 | 119 | 119 |
| 3 | `isEvidentialVoid` returns `false` | 116, 119, 122 | 116, 122 — **119 stayed green** | all |
| 4 | Scoring settled branch back to `status === "booked"` | 120 | 120 | 120 |
| 5 | Stats completed branch back to `status === "booked"` | 121 | 121 | 121 |
| 6 | Drop the `isNoShow` arm from `scanAppointmentsByOutcome` | 122 | 122 | 122 |
| 7 | Drop `row.paymentRequired` from the unresolved arm | 123 | 123 | 123 |
| 8 | `resolve-outcomes` back to `status === "booked" && financialOutcome === "voided"` | 115 | 115 | 115 |
| 9 | **Added by the verifier.** Drop the resolution-reason clause from `noShowWhere` | 118 | 118 (119 stays green, correctly) | 118, 119 |

**Why two predictions were wrong.** `scoring-evidence.ts` states the rule twice: once as the TypeScript
predicate `isEvidentialVoid`, and once as the Drizzle condition inside `noShowWhere()`. The two share the
`NO_PAYMENT_REQUIRED_REASON` constant but share no logic. AC-118 and AC-119 read only `countShopNoShows`,
which runs the SQL form, so mutations 1 and 3 — which touch only the predicate — cannot reach them.

Mutation 9 closes the gap: dropping the reason clause from the SQL form turns AC-118 red, and restoring it
turns it green. AC-119 correctly stays green under mutation 9, because its fixture turns on the status
clause (mutation 2), not the reason clause. **Every criterion is therefore discriminated**, and the two
wrong predictions are errors in the plan's and the prompt's discrimination lists, not gaps in the tests.

Flag F3 below records the duplication itself.

## Adversarial checks

### 1. One rule, every reader — PASS WITH FLAGS

Grepped `src` for every `"voided"` comparison outside tests. Seventeen hits. Fourteen are sound: writers
(`outcomes.ts`, `confirmation.ts:449`, `manage/[token]/cancel/route.ts:314`, `sooner-swap.ts:69`), type and
enum declarations (`schema.ts:136`, `billing.ts:37`, `appointments-table.tsx:12`), ledger filters and
displays (`appointments/page.tsx:245`, `appointments-table.tsx:30,123`), and the rule module itself.

Two hits count a customer or a no-show outside `scoring-evidence.ts`. See flags F1 and F2.

### 2. BR-8 holds — PASS

Neither `src/app/api/manage/[token]/cancel/route.ts` nor `src/lib/confirmation.ts` appears in
`git diff --name-only 28c5c59 163e0fe`. A customer cancellation of a free booking still writes `voided` with
reason `cancelled_no_payment_captured`, which `isEvidentialVoid` still counts. AC-119 pins the other half:
that same cancelled void is excluded from the dashboard no-show count by the status clause (gate decision D3).

### 3. The ledger is unchanged — PASS

No migration and no schema change: `git diff --name-only 28c5c59 163e0fe` names no file under `drizzle/` and
not `src/lib/schema.ts`. `resolve-outcomes/route.ts` is the only changed writer, and its only changed lines
are the `isNoShow` import and the `shouldRecordNoShow` computation; no write of `financialOutcome` or
`resolutionReason` changed. AC-115 asserts the row still reads `voided` / `no_payment_required` after the job.

### 4. The Connect card renders the truth — PASS

`tests/anchored/uc-11-free-booking-scoring.test.tsx` imports `ConnectCard` from
`@/components/dashboard/connect-card` — the production component, which the wave did not change — and renders
it with `renderToStaticMarkup`. AC-118 asserts the real markup: empty at trial day 3, present at day 7 with
no `/no-show/i` match and no "Deposits at risk" amber variant.

### 5. V2's behaviour change is real and bounded — PASS

`src/lib/scoring.ts:26-28` confirms the arithmetic: base 50, `settledPoints` 10, `settledCap` 50, doubled
inside 30 days (`:71`), capped at `:77`. AC-120's expected 70 is 50 + 10 x 2.

Only two readers of `customerNoShowStats.noShowCount` or `completedCount` do anything with them, both named
in the V2 plan: the offer gate at `slot-recovery.ts:462` and the ordering at `:478`. Both sit behind shop
flags (`excludeHighNoShowFromOffers`, `excludeRiskFromOffers`), so the change is bounded by a shop setting.
`appointments.ts:1347-1348` selects both columns into a row shape that nothing consumes — dead, pre-existing,
unaffected. `resolve-outcomes/route.ts:343-353` writes them.

One improvement the V2 plan did not claim: before V2, `recompute-no-show-stats` reset `noShowCount` to 0 for a
resolved no-show, wiping the increment that `resolve-outcomes` had written the night before. The two writers
now agree.

## Flags

### F1 — a fifth reader counts every void as a no-show (`appointments/page.tsx:144-154`)

`src/app/app/appointments/page.tsx` runs a query commented "Deferred Connect: no-show count for trigger
condition": the same `financialOutcome = 'voided'` count the wave removed from `dashboard/page.tsx`. It feeds
`triggerFired = noShowCount > 0 || trialDay >= 7` (`:161`), which gates the inline "bookings have no deposit"
prompt at `:263`.

The spike's S2 table claims "every reader a free appointment reaches (four)". This is a fifth, and
`scoring-evidence.ts` was built to be the one place the rule lives. Effect for a free shop: the inline Connect
nudge appears as soon as one free appointment resolves, instead of at trial day 7.

Not a FAIL. BR-4 names "the outcome job, its total and the dashboard", and this page is none of those. No
criterion covers it, and the page shows the Merchant no no-show figure — only a nudge, earlier than intended.
The fix is one line: call `countShopNoShows(shop.id)`, as `dashboard/page.tsx:101` now does. **DRIFT AUDIT
should rule whether this is in UC-11's scope or belongs with #232.**

### F2 — customer history labels every void "No-show" (`customer-history-card.tsx:40`)

`getOutcomeDisplay` returns the label "No-show" for any appointment with `financialOutcome === "voided"`,
whatever the reason. The appointment detail page (`appointments/[id]/page.tsx:226`) renders it, so a Merchant
opening a free appointment sees "No-show" against a visit the customer attended.

Not a FAIL: BR-4 governs counts, and UC-11's scope defers Merchant outcome records to a later use case. The
spike's S3 display list does not mention this component. **Raise with the owner**, since it contradicts
UC-11's goal that what the Merchant reads rests on evidence, even though no criterion asserts it.

### F3 — the rule is written twice inside its own module

`isEvidentialVoid` and `noShowWhere()` encode the same rule in two forms, TypeScript and SQL, sharing only the
reason constant. Nothing pins them together, which is why mutations 1 and 3 left AC-118 and AC-119 green. Both
forms are correct today and each is discriminated (mutations 1, 3, 2, 9). The risk is future drift: a change to
one form will not fail a test that covers the other. A unit case asserting that `noShowWhere()` and `isNoShow`
agree on the spike's S1 reason table would close it. Advisory, no action required for this wave.

## Human checks — BLOCKED

TC1 to TC3 in UC-11 need a staging deploy and a manual job run. BLOCKED, owed to the owner after deploy.

| # | Check | State |
|---|---|---|
| TC1 | Scoring job by hand, then the customers page: "Attended Once" and "Attended Twice" show neutral | BLOCKED |
| TC2 | Recorder journey J6: the outcome job reports no detected no-show for free bookings | BLOCKED |
| TC3 | After both nightly jobs, a customer with two paid visits shows 90 and the top tier | BLOCKED |

## Next

DRIFT AUDIT, then RETRO. DRIFT AUDIT owes a ruling on F1. RETRO applies the shape doc's "Architecture Context
Updates Needed".

---

# RE-VERIFY — free-booking-scoring (#230), UC-11 V1 and V2, at `7a54350`

**Verdict: PASS WITH FLAGS.** All 12 criteria pass and isolate. All 4 gates pass. All 10 mutations
discriminate. F1, F2 and F3 are closed. One new flag, F4, names an evidence gap, not a defect.

| Field | Value |
|---|---|
| Date | 2026-12-23 |
| Verifier | Independent session (rule 1). No implementing context. |
| Commit under test | `7a54350` on `feat/230-free-booking-scoring` |
| Wave base | `28c5c59` (V1), `43a44ee` (V2) |
| Spec | `docs/use-cases/UC-11-merchant-reads-a-tier-built-from-evidence.md` (BR-11 and AC-124 included) |
| Plans | `shape/wave-1/V1-plan.md`, `shape/wave-2/V2-plan.md` (both deviation tables read) |
| Criteria | AC-113 to AC-124, 12 of 12 PASS, each `1 passed \| 11 skipped` |
| Gates | 4 of 4 PASS |
| Discrimination | 10 prompt mutations, 10 of 10 discriminate. All 10 predictions correct. |
| Adversarial | 5 checks: 4 PASS, 1 PASS WITH FLAG (F4) |
| Human checks | TC1 to TC3 BLOCKED (staging) |

## Method — archive export

Every check ran from a git-archive export of `7a54350`, never the worktree (skill
`verify-from-archive-export`). The worktree stayed on `3bd41a9` and read clean throughout.

- Export: `/tmp/claude-1000/s/242790527434/scratchpad/exp-7a54350`, the full tree of `7a54350`.
- The export carries its own `.git` with `HEAD` at `7a54350` and an alternates pointer to
  `/home/yunix/learning-agentic/ideas/proj-astro/.git/objects`, so history-reading checks work.
- `node_modules`, `.env`, `.env.local` and `.env.test.local` are symlinks to the worktree. No secret left the
  repository. The production `POSTGRES_URL` was never read.
- `origin` was added as the local path `/home/yunix/learning-agentic/ideas/proj-astro`, because
  `scripts/blocklist-grep.sh` calls `git fetch -q origin`.
- A baseline export of `master` (`ecc021f`) at `exp-master` confirmed the pre-existing warnings and failures.
- `git status` read empty in the export before the run, after every mutation restore, and at the end.

## Criteria — 12 of 12 PASS

Each command came from `docs/context/anchored-criteria.md`. Each exits 0 and reports `1 passed | 11 skipped`,
so no criterion rests on a file-wide pass.

| ID | Exit | Report |
|---|---|---|
| AC-113 | 0 | 1 passed, 11 skipped |
| AC-114 | 0 | 1 passed, 11 skipped |
| AC-115 | 0 | 1 passed, 11 skipped |
| AC-116 | 0 | 1 passed, 11 skipped |
| AC-117 | 0 | 1 passed, 11 skipped |
| AC-118 | 0 | 1 passed, 11 skipped |
| AC-119 | 0 | 1 passed, 11 skipped |
| AC-120 | 0 | 1 passed, 11 skipped |
| AC-121 | 0 | 1 passed, 11 skipped |
| AC-122 | 0 | 1 passed, 11 skipped |
| AC-123 | 0 | 1 passed, 11 skipped |
| AC-124 | 0 | 1 passed, 11 skipped |

The rule agreement test `src/lib/__tests__/scoring-evidence-agreement.test.ts` passes: 1 file, 1 test.

## Gates — 4 of 4 PASS

| Gate | Result | Baseline |
|---|---|---|
| `pnpm check` | 0 errors, 2 warnings | Both warnings reproduce on `master` (`services/actions.ts:9`, `messages.ts:14`) |
| `pnpm test:anchored` | 17 files, 156 tests, all pass, `criteria-isolation` included | Was 155 at `163e0fe`; AC-124 adds one |
| `pnpm vitest run` | 889 passed, 2 failed, 99 files | Both failures reproduce on `master`: `email-template-rendering`, `appointments/route` |
| `BASE=28c5c59 pnpm blocklist` | pass, 5 commits checked | The 5 commits are the wave's own (rule 14) |

## Discrimination — 10 of 10

Each mutation ran against its named criteria, then `git checkout -- .` restored the export. Every criterion
returned green afterwards, and the export read clean after each restore.

| # | Mutation | Criteria | Red under mutation | Green on restore |
|---|---|---|---|---|
| 1 | `isEvidentialVoid` returns `financialOutcome === "voided"` | AC-113, 114, 117, 123 | yes (4 of 4) | yes |
| 2 | Drop the status check from `noShowWhere` | AC-119 | yes | yes |
| 3 | `isEvidentialVoid` returns `false` | AC-116, 122 | yes (2 of 2) | yes |
| 4 | Scoring settled branch back to `status === "booked"` | AC-120 | yes | yes |
| 5 | Stats completed branch back to `status === "booked"` | AC-121 | yes | yes |
| 6 | Drop the `isNoShow` arm from `scanAppointmentsByOutcome` | AC-122 | yes | yes |
| 7 | Drop `row.paymentRequired` from the unresolved arm | AC-123 | yes | yes |
| 8 | `resolve-outcomes` back to the old booked-and-voided predicate | AC-115 | yes | yes |
| 9 | Drop the reason clause from `noShowWhere` | AC-118, agreement test | yes (2 of 2) | yes |
| 10 | Remove the "No payment taken" branch from `customer-history-card.tsx` | AC-124 | yes | yes |

The previous run reported two wrong predictions. The prompt now carries the corrected criterion sets, and all
10 predictions held.

## Adversarial checks

**1. One rule, every reader — PASS WITH FLAG (F4).** A grep of `src` for `"voided"` finds 17 lines outside
tests. Every one is a writer (`outcomes.ts`, `confirmation.ts`, the cancel route, `sooner-swap.ts`), a type or
enum (`schema.ts`, `billing.ts`, `appointments-table.tsx`), a filter or tile on the financial ledger
(`appointments-table.tsx:123`, `appointments/page.tsx:238`), a display (`customer-history-card.tsx`), or the
rule itself. Both Connect no-show counts now call `countShopNoShows`, which calls `noShowWhere()`. No reader of
the old rule survives. The flag is about the evidence, not the code: see F4.

**2. BR-8 holds — PASS.** The wave diff touches neither `src/app/api/manage/[token]/cancel/route.ts` nor
`src/lib/confirmation.ts`. A customer cancellation writes reason `cancelled_no_payment_captured`, and
confirmation expiry writes `confirmation_expired`. Neither equals `no_payment_required`, so `isEvidentialVoid`
still counts both as voids. A cancelled free booking still scores as a void.

**3. The ledger is unchanged — PASS.** The wave diff contains no migration and no `drizzle/` path. No writer of
`financialOutcome` changed. The one changed job file, `resolve-outcomes/route.ts`, changes only its
`shouldRecordNoShow` predicate; its `resolveFinancialOutcome` write is untouched.

**4. The Connect card renders the truth — PASS.** The AC-118 test imports `ConnectCard` from
`@/components/dashboard/connect-card` and renders it with `renderToStaticMarkup`. It is the real component, not
a copy. The test asserts an empty render before day 7, and a day-7 card with no no-show text and no amber
variant.

**5. V2's behaviour change is real and bounded — PASS.** `SCORING_CONSTANTS` confirms the arithmetic:
`settledPoints` 10, `settledCap` 50, `last30Days` multiplier 2. Two visits in 30 days give 50 plus 40, which is
the 90 that TC3 expects. Three readers of the stats exist outside the writers: `slot-recovery.ts:462` gates
offers on `noShowCount < 2`, behind the `excludeHighNoShowFromOffers` setting; `slot-recovery.ts:478` orders
candidates by `completedCount`; `queries/appointments.ts:1347` displays both. Only the gate changes behaviour,
and it changes it in the intended direction: resolved real no-shows now count, and free bookings no longer do.
`connect-card.tsx` reads a different value, the shop count from `countShopNoShows`.

## Flags

### F1 — CLOSED

`src/app/app/appointments/page.tsx` now calls `countShopNoShows(shop.id)`. The inline voided count is gone.
The spike's reader table is corrected.

### F2 — CLOSED

`customer-history-card.tsx` returns "No payment taken" for an ended free appointment, and keeps "No-show" for a
cancelled void (BR-8). BR-11 and AC-124 pin it. Mutation 10 discriminates.

### F3 — CLOSED

`src/lib/__tests__/scoring-evidence-agreement.test.ts` seeds 28 rows, 4 statuses by 7 outcome and reason pairs,
and asserts that `noShowWhere()` selects exactly the rows `isNoShow` calls no-shows. It also asserts the table
is not trivial. Mutation 9 turns it red.

### F4 — NEW: no criterion pins either Connect page to the shared count

The verifier added two mutations the prompt does not list.

- Mutation 11: revert `src/app/app/appointments/page.tsx` to the inline voided count (the F1 defect).
- Mutation 12: revert `src/app/app/dashboard/page.tsx` to the inline voided count (the V1 defect).

Under each, all 12 criteria exit 0 and the whole anchored suite passes, 17 files and 156 tests. No test reads
either page. AC-118 pins `countShopNoShows` and the card, never the two call sites that wire them together.

Not a FAIL. The code at `7a54350` is correct, the rule module is fully discriminated, and BR-4 is satisfied in
behaviour. The gap is the same shape as manage-link F5: correct code, missing evidence. A reader can silently
return to an inline query without turning a criterion red.

Suggested close: one criterion that renders each page's Connect branch, or a lint rule that forbids an
`appointments.financialOutcome` comparison outside `scoring-evidence.ts` and the ledger views. **DRIFT AUDIT
owes a ruling on whether F4 closes in this wave or becomes a follow-up.**

## Human checks — BLOCKED

| # | Check | State |
|---|---|---|
| TC1 | Scoring job by hand, then the customers page: "Attended Once" and "Attended Twice" show neutral | BLOCKED |
| TC2 | Recorder journey J6: the outcome job reports no detected no-show for free bookings | BLOCKED |
| TC3 | After both nightly jobs, a customer with two paid visits shows 90 and the top tier | BLOCKED |

## Next

DRIFT AUDIT, then RETRO. DRIFT AUDIT owes a ruling on F4. RETRO applies the shape doc's "Architecture Context
Updates Needed".
