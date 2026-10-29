# Drift Audit — booking error banner (UC-6, #84)

**Date**: 2026-10-23
**Feature**: the booking form's error banner tells the truth (V1 + V2)
**Verdict under audit**: V1 **VERIFY FAIL on coverage**, 2026-10-23. V2 **VERIFY PASS WITH FLAGS**,
2026-10-24 (independent fresh session, AC-39 to AC-46).
**Evolution/shortcut ratio**: PLAN 1/2, SPEC 1/0, DOC 1/0. **Shortcuts 40% (2 of 5).**

> **Amended 2026-10-24.** This audit was first written ahead of VERIFY, at the owner's instruction, and said
> it would be amended rather than closed if the fresh-session VERIFY found more. It did not find a sixth
> divergence: 8 of 8 criteria at exit 0, 4 of 4 gates, 7 of 7 adversarial checks, 4 of 4 browser checks, 0
> behaviour deviations, 0 decisions owed, 4 non-blocking trajectory flags. The amendments below close D3's
> open item and record the verifier's ruling on D4. The classifications and the ratio are unchanged.

---

## Divergences

### D1 — V1 left `submitAttempted` un-reset, so flow 3a and R4 went unmet (PLAN)

- Layer: **PLAN**
- What diverged: UC-6 flow 3a requires the System to stop reporting the previous attempt's error after a date
  change, and R4 was a must-have the owner created by answering D2 "yes". V1 set `submitAttempted` in the
  submit guard and reset it nowhere, so the derived condition `submitAttempted && !selectedSlot` stayed true
  through a date change and the message stayed on screen. On that path the implemented shape C behaved exactly
  like the shape B the shaping document had rejected in writing for that reason.
- Classification: **SHORTCUT**
- Why not EVOLUTION: the spec did not move and nothing was re-approved. The code delivered less than the
  approved spec required, and the loop returned the slice to IMPLEMENT. Rule 8 names that path SHORTCUT.
- Not an oversight in transcription — **the V1 plan argued for it**: "`submitAttempted` is deliberately **not**
  reset here. The derived value already goes false the moment a slot is selected." True only when the customer
  selects a slot; false for every other way the selection goes away. The plan and the code agreed with each
  other and both disagreed with the spec, which is why no gate caught it.
- Returned to IMPLEMENT: closed by V2 (`clearSlotSelection`), with AC-45 and AC-46 added.

### D2 — V1's verification commands did not isolate their criterion (PLAN)

- Layer: **PLAN**
- What diverged: the V1 plan stated "Each test name starts with its AC ID so `-t "AC-39"` selects exactly one."
  The describe block was named `UC-6 booking error banner (AC-39 to AC-44)`, so `-t "AC-39"` and `-t "AC-44"`
  matched the **block** and ran all six tests. Both commands exited 0 only when every test passed. The criteria
  registry promises one criterion per command, and for two of six it did not hold.
- Classification: **SHORTCUT**
- Why not EVOLUTION: the registry's contract is that an exit code is evidence for one criterion. Two commands
  silently carried six. Nothing was re-approved; the defect was simply wrong and was fixed.
- Returned to IMPLEMENT: closed by V2 (block renamed). All eight commands now report `1 passed | 7 skipped`,
  checked per command rather than inferred from the rename.

### D3 — UC-6 gained BR-7, flow 6a, an amended BR-4, and two criteria (SPEC)

- Layer: **SPEC**
- What diverged: BR-4 said "an error **stored** by a previous attempt", which the derived message escaped.
  BR-4 now reads "whether the System stored it or derived it". BR-7 and flow 6a were added for the fresh form
  reached by booking again. AC-45 and AC-46 were registered.
- Classification: **EVOLUTION**
- Re-approval: D4, answered by the owner 2026-10-23 — "yes, flow 3a governs". Recorded in the shaping doc's
  decision table and in `verify.md`.
- Re-verification: **done, 2026-10-24.** The independent verifier reverted the component by ref and
  confirmed AC-45 and AC-46 each exit non-zero against V1 (`1 failed | 7 skipped`) and exit 0 here, so both
  criteria indict the code they were written for. Browser TC2 and TC2b passed against the real form. No
  criterion the implementer called discriminating turned out vacuous. This audit has no open items.

### D4 — The reset became one chokepoint at four sites, not two named ones (PLAN)

- Layer: **PLAN**
- What diverged: D4's wording authorised resetting the flag "in the date `onChange` and in `handleBookAgain`".
  V2 instead routed the reset through `clearSlotSelection`, a `useCallback` with no dependencies, called at
  every site that clears `selectedSlot`: the availability-reload effect, `handleBookAgain`,
  `handleCancelBooking` and the 409 conflict. The date `onChange` also resets explicitly, per D4's letter.
- Classification: **EVOLUTION**
- Why: patching the two named sites would have left the latch, with correctness contingent on every future
  author remembering the others. That is the failure mode the fit check used to reject **shape A on R3** —
  "correct only while every site that invalidates it remembers to clear it" — reappearing one level up, in
  the mechanism chosen to fix it. The chokepoint contradicts no business rule and satisfies BR-7 on one more
  path.
- `handleCancelBooking` was **not** named in D4. Flagged at implementation time rather than absorbed quietly,
  and referred to the verifier to rule on whether a criterion was owed.
- **Verifier's ruling, 2026-10-24: no criterion is owed, and my framing of this site was wrong.** I recorded
  that `handleCancelBooking` "did produce the screen BR-7 forbids". It cannot. The cancel path is reachable
  only from the payment step, which requires a prior slot-bearing successful submit, so `submitAttempted` is
  already false by the time cancel runs. Routing it through `clearSlotSelection` changes no banner any
  customer can see — it is a defensive consistency change with no observable behaviour, and there is no
  reachable behaviour to anchor a criterion to. The change stays; the justification I gave for it was
  overstated. Recorded here because an audit that quietly drops its own wrong claim is worth less than one
  that keeps it.

### D5 — The verifier prompt's discrimination method could not work (DOC)

- Layer: **DOC**
- What diverged: the prompt told the verifier to `git stash push` the component to re-run the criteria against
  unfixed code. The fix was committed, not sitting in the working tree, so stash returned "No local changes to
  save" and the suite then ran against the fixed code and passed 6/6 — which reads as "every criterion is
  vacuous". The verifier noticed, substituted `git checkout 4f8bc09^ -- <path>`, and got the real result.
- Classification: **EVOLUTION** (instruction corrected)
- Action: the prompt now reverts by ref, restores from a copy, and requires `git diff --stat` to confirm the
  tree is byte-identical. Logged as friction `verify-prompt-stash-method-on-committed-fix.md`, root cause
  **LOOP**, so RETRO copies it to the vault upstream.

---

## Shortcut ratio

2 of 5 divergences are shortcuts — **40%**, under rule 8's 50% systemic-drift threshold but the highest this
project has recorded (prior waves: 0%, 0%, 0%, 20%). Both shortcuts came from the same wave and the same
cause: **the V1 plan asserted two things that were not true**, and the gates could not contradict a plan.
`pnpm check`, the blocklist and 45 green tests all passed over both.

What actually caught them was an independent verifier who re-derived the behaviour from the spec instead of
from the plan. That is the loop's rule 1 earning its keep, and it is worth stating plainly: on this slice,
self-verification would have shipped the defect.

## What held

- The SPEC layer moved only once, with owner re-approval (D3). No silent spec change.
- BR-6 held through both slices: submit, conflict, payment and resume behaviour unchanged, every
  `logBookingDiagnostic` call intact (D3 of the decision table: keep all).
- Adversarial checks 2 to 6 passed at VERIFY — one slot-message site, one guidance site, six hint-free
  `setError` sites, correct `??` precedence, eight edits and nothing else, no hallucinated dependency.
- The derived-banner mechanism itself was never in question. The failure was in the latch feeding it.

## Trajectory flags from VERIFY (2026-10-24)

Four, all non-blocking, none a divergence. Handled in RETRO rather than returned to IMPLEMENT (rule 6):

1. **The anchored tests bypass native form validation.** `fireEvent.submit(form)` skips the browser's
   constraint check, so the suite exercises a submission the customer cannot make — in a browser the
   `required` details must be filled before the handler runs at all. Behaviour under test is correct either
   way. Logged as friction `anchored-component-tests-bypass-native-validation.md` (CODEBASE).
2. **`handleCancelBooking`** — ruled on above under D4.
3. **Stale line numbers in the verify prompt** (the hint-free `setError` sites moved between V1 and V2).
   Corrected, and the prompt now tells the verifier to grep rather than trust the numbers.
4. **The prompt's `git stash` method** — already corrected in b98930b, before this run; the verifier read the
   earlier text. Covered by the existing LOOP friction signal.

## Context files

Both of UC-6's queued architecture updates were applied in RETRO on 2026-10-23: invariant 36 in
`architecture-context.md` §10, and the `code-standards.md` §User-Facing Messages section. VERIFY added no
further architecture update. No update owed by this slice.
