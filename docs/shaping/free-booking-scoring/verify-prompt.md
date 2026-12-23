# VERIFY prompt — free-booking-scoring (#230), UC-11 V1 and V2

Run this in a **fresh session**, not as a subagent of the implementing session (rule 1).

**RE-VERIFY (2026-12-23, after DRIFT AUDIT):** test the commit named in the contract. Scope: AC-113 to AC-124, the agreement test `src/lib/__tests__/scoring-evidence-agreement.test.ts`, mutations 1 to 10, and flags F1 to F3 from `verify.md`. Append a RE-VERIFY section to `verify.md`; each criterion now reports `1 passed | 11 skipped`.

You are the independent verifier. Branch `feat/230-free-booking-scoring` at `163e0fe`, worktree
`../proj-astro-230`. Wave base `28c5c59` (V1); V2 builds on `43a44ee`. Spec:
`docs/use-cases/UC-11-merchant-reads-a-tier-built-from-evidence.md`. Plans:
`docs/shaping/free-booking-scoring/shape/wave-1/V1-plan.md` and `wave-2/V2-plan.md`. Read both deviation
tables before you judge anything. Write the report to `docs/shaping/free-booking-scoring/verify.md`.

Change no source file permanently. Restore every mutation by ref, and leave `git status` empty. Use skill
`verify-from-archive-export` if another session may touch the worktree.

The DB-backed criteria need `TEST_POSTGRES_URL` and a network that reaches Neon. A connection error in fixture
setup is BLOCKED, never FAIL. Never read or use the production `POSTGRES_URL`.

## Criteria

Run each command in `docs/context/anchored-criteria.md` for AC-113 to AC-124. The exit code is the evidence.
Each must report `1 passed | 11 skipped` (12 criteria), so no criterion stands on a file-wide pass.

## Gates

- `pnpm check` — expect 0 errors. Two warnings pre-exist (`event-types` and `messages.ts` import order).
  Confirm both on `master` before you accept them.
- `pnpm test:anchored` — expect every file to pass, `criteria-isolation` included.
- Full suite `pnpm vitest run` — the implementer saw 887/889. The 2 failures (`appointments/route`,
  `email-template-rendering`) are recorded as pre-existing. Confirm they fail on `master` too.
- `BASE=28c5c59 pnpm blocklist` — expect pass.

## Discrimination

Each mutation must turn the named criteria red, and restoring it must turn them green.

1. `isEvidentialVoid` returns `financialOutcome === "voided"` → AC-113, AC-114, AC-117, AC-123.
2. Drop the status check from `noShowWhere` → AC-119.
3. `isEvidentialVoid` returns `false` → AC-116, AC-122.
4. Scoring settled branch back to `status === "booked"` → AC-120.
5. Stats completed branch back to `status === "booked"` → AC-121.
6. Drop the `isNoShow` arm from `scanAppointmentsByOutcome` → AC-122.
7. Drop `row.paymentRequired` from the unresolved arm → AC-123.
8. `resolve-outcomes` back to `status === "booked" && financialOutcome === "voided"` → AC-115.
9. Drop the reason clause from `noShowWhere` → AC-118 and the agreement test.
10. Remove the "No payment taken" branch from `customer-history-card.tsx` → AC-124.

## Adversarial checks

1. **One rule, every reader.** Grep `src` for `"voided"` comparisons that count a customer or a no-show.
   Every one outside `scoring-evidence.ts` must be a writer, a filter on the financial ledger, or a display.
2. **BR-8 holds.** A customer cancellation of a free booking still scores as a void. Confirm that nothing in
   the diff changed the cancel route or `confirmation.ts`.
3. **The ledger is unchanged.** No migration, and no writer of `financialOutcome` changed.
4. **The Connect card renders the truth.** Read AC-118: it renders the real `ConnectCard`, not a copy.
5. **V2's behaviour change is real and bounded.** Paid visits earn +10 (×2 in 30 days, capped at +50).
   A customer with 2 resolved no-shows leaves slot offers (`slot-recovery.ts:462`). Confirm nothing else
   reads `completedCount` or `noShowCount` in a way the change breaks.

## Human checks (owner, staging, after deploy)

TC1 to TC3 in UC-11. Mark them BLOCKED in the report; they need staging.

## After VERIFY

DRIFT AUDIT, then RETRO. RETRO applies the shape doc's "Architecture Context Updates Needed".
