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
