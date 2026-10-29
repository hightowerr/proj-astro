# Booking Error Banner — VERIFY

**Use case:** [UC-6](../../use-cases/UC-6-booking-error-banner.md). **Issue:** #84. **Slice:** V1.
**Branch:** `fix/84-booking-error-banner` at `637ee5d`. **Component commit:** `4f8bc09`.
**Verified:** 2026-10-23, fresh session. The verifier did not implement this slice and changed no source file.

---

## Verdict: **FAIL**

All six acceptance criteria exit 0. All three gates pass. All six adversarial checks pass.

The slice fails on coverage, not on a criterion. UC-6 alternate flow 3a and shape requirement R4 are unmet.
The derived slot-required banner survives a date change. No acceptance criterion covers that path, so the
suite stays green while the spec is unmet. Section "Behaviour deviation" states the decision owed.

The three defects the slice set out to fix are genuinely fixed. Shape findings S2, S3 and S5/S6 are each
closed, and each is guarded by a criterion that fails against the pre-fix component.

**D4 answered 2026-10-23 (owner): flow 3a governs.** The derived message must clear on a date change, and the
book-again finding is fixed with it. The verdict stands at FAIL, and the slice returns to IMPLEMENT as V2.
UC-6 is amended under that approval: BR-4 now covers a derived error, BR-7 and flow 6a are added, and AC-45
and AC-46 are registered. V1 does not merge alone; V1 and V2 merge together once a fresh session verifies V2.

---

## Acceptance criteria — exit codes

Each command ran as written in UC-6. The exit code is the evidence.

| AC | Criterion | Exit code | Result |
|----|-----------|-----------|--------|
| AC-39 | System hides the slot-selection error when the Customer selects a slot. | 0 | PASS |
| AC-40 | System shows the slot-selection error when the Customer confirms with no slot selected. | 0 | PASS |
| AC-41 | System shows no slot guidance beneath an error that is not about slots. | 0 | PASS |
| AC-42 | System shows the pick-another guidance when a slot is already taken. | 0 | PASS |
| AC-43 | System clears a stored error when the Customer changes the date. | 0 | PASS |
| AC-44 | System submits the booking when the Customer confirms with a slot selected. | 0 | PASS |

**Filter defect in two commands.** The describe block is named `UC-6 booking error banner (AC-39 to AC-44)`.
The `-t` filter matches that name, so `-t "AC-39"` and `-t "AC-44"` run all six tests, not one.

| Command | Tests run |
|---------|-----------|
| `-t "AC-39"` | 6 passed (6) |
| `-t "AC-40"` | 1 passed, 5 skipped |
| `-t "AC-41"` | 1 passed, 5 skipped |
| `-t "AC-42"` | 1 passed, 5 skipped |
| `-t "AC-43"` | 1 passed, 5 skipped |
| `-t "AC-44"` | 6 passed (6) |

AC-39 and AC-44 do not isolate their criterion. Both exit 0 only when every test passes, so a failure
elsewhere reports against them. Per-test results below resolve each criterion individually.

---

## Gates

| Gate | Expected | Observed | Result |
|------|----------|----------|--------|
| `pnpm check` | 0 errors | 0 errors, 2 warnings | PASS |
| `pnpm blocklist` | pass | `pass (4 commits checked against origin/master)` | PASS |
| `pnpm test:anchored` | 45/45 across 7 files | 45 passed (45), 7 files | PASS |

Both warnings are the declared pre-existing import-order warnings, in
`src/app/app/settings/services/actions.ts:9` and `src/lib/messages.ts:12`. Neither comes from this slice.
`BASE` was unset, confirmed before the run, so the blocklist gate ran rather than exiting 2.

---

## Adversarial checks

### 1. Do the criteria discriminate? PASS, after correcting the method

**The prompt's stash method does not work.** The fix is committed in `4f8bc09`, not held in the working tree.
`git stash push src/components/booking/booking-form.tsx` returned `No local changes to save`, and the suite
then ran against the fixed component and passed 6/6. That result proves nothing. A verifier who trusted it
would have reported all six criteria vacuous.

The verifier reverted the component to its pre-fix state instead:

```
git checkout 4f8bc09^ -- src/components/booking/booking-form.tsx
pnpm vitest run tests/anchored/uc-6-booking-error-banner.test.tsx
git checkout HEAD -- src/components/booking/booking-form.tsx
```

Per-test results against the pre-fix component:

| AC | Pre-fix | Post-fix | Role |
|----|---------|----------|------|
| AC-39 | FAIL | PASS | Discriminating. Closes S2. |
| AC-40 | PASS | PASS | BR-6 regression guard. |
| AC-41 | FAIL | PASS | Discriminating. Closes S5 and S6. |
| AC-42 | PASS | PASS | BR-6 regression guard. |
| AC-43 | FAIL | PASS | Discriminating. Closes S3. |
| AC-44 | PASS | PASS | BR-6 regression guard. |

`Tests 3 failed | 3 passed (6)`. The implementer's claim is confirmed exactly: AC-39, AC-41 and AC-43 fail
pre-fix, one per defect, and AC-40, AC-42 and AC-44 pass against both versions as deliberate guards. No
criterion the implementer called discriminating is vacuous.

AC-39's pre-fix failure is the reported #84 symptom:

```
expected document not to contain element, found <p>Please select a time slot before confirming.</p>
```

The tree was restored and confirmed byte-identical to `HEAD`. `pnpm test:anchored` returned 45/45 afterwards.

### 2. Is the slot message reachable as stored state? PASS

`grep -n "select a time slot" src/` returns exactly one hit:

```
src/components/booking/booking-form.tsx:72:  message: "Please select a time slot before confirming.",
```

That hit is the `SLOT_REQUIRED` constant. No `setError` call carries the message, so the slot-required text
exists only as a derived value. The defect cannot return behind a passing suite.

### 3. Does the conflict still beat the derived message? PASS

```ts
const bannerError =
  error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null);
```

The stored error is the left operand of `??`, so a stored error wins whenever one exists. The 409 branch
clears `selectedSlot`, which makes both conditions true at once, and the conflict still renders. AC-42
asserts the slot-required text is absent in that state, and AC-42 passes. Precedence runs the correct way.

### 4. Is the guidance confined to the conflict? PASS

`grep -n "select a different time slot" src/` returns exactly one hit:

```
src/components/booking/booking-form.tsx:844:  hint: "Please select a different time slot and try again.",
```

That hit sits inside the 409 branch. The six remaining `setError({...})` sites set no `hint`:

| Line | Site | Hint |
|------|------|------|
| 634 | resume failed response | none |
| 672 | payment cannot be resumed | none |
| 688 | resume failed | none |
| 865 | booking creation failed | none |
| 915 | payment could not be initialized | none |
| 933 | booking creation threw | none |

Payment, resume and creation failures render no slot advice. The prompt's line numbers (620, 658, 674, 850,
900, 918) are stale by roughly 14 lines, but all six sites exist and all six are hint-free.

### 5. Was BR-6 actually held? PASS

`git show 4f8bc09 -- src/components/booking/booking-form.tsx` contains eight edits and nothing else:

1. `hint?: string` added to `BookingErrorState`.
2. `SLOT_REQUIRED` constant added.
3. `submitAttempted` state added.
4. `bannerError` derived value added.
5. Submit guard replaces `setError({...})` with `setSubmitAttempted(true)`.
6. The 409 branch gains the `hint`.
7. Date `onChange` gains `setError(null)`.
8. Slot `onClick` gains `setError(null)`, and the banner reads `bannerError` with a conditional hint.

The availability effect and its dependency list are untouched. No `logBookingDiagnostic` call is added, moved
or removed, so D3 ("keep all") holds. `handleBookAgain` and `handleCancelBooking` are untouched. Submit,
conflict, payment and resume paths are unchanged beyond the two named lines. BR-6 holds.

### 6. Hallucinated dependencies? PASS — none

| Dependency | `package.json` | Installed |
|------------|----------------|-----------|
| `@testing-library/react` | `^16.3.2` | yes |
| `@testing-library/jest-dom` | `^6.9.1` | yes |
| `jsdom` | `^29.1.1` | yes |

The test mocks `next/navigation` and `global.fetch`, and nothing else. No `@stripe/*` mock exists, although
`booking-form.tsx:10-11` imports `@stripe/react-stripe-js` and `@stripe/stripe-js` at module scope. The tests
pass, which confirms the implementer's report: `paymentsEnabled={false}` and the lazy `loadStripe` call keep
Stripe out of jsdom. No hallucinated symbol or dependency appears anywhere in the slice.

---

## Behaviour deviation — decision owed

**UC-6 alternate flow 3a and shape requirement R4 are unmet.**

`submitAttempted` is set in one place and reset nowhere:

```
453:  const [submitAttempted, setSubmitAttempted] = useState(false);
501:    error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null);
```

A date change calls `setError(null)` and clears `selectedSlot` through the availability effect, but
`submitAttempted` stays true. The derived condition therefore stays true and the banner stays on screen.

The verifier proved this in jsdom with a throwaway probe, then deleted it. The probe is preserved outside the
repository at
`/tmp/claude-1000/-home-yunix-learning-agentic-ideas-proj-astro/17be4f77-f0fc-49b7-be14-809380cf78ee/scratchpad/uc6-verifier-probe.test.tsx`.

```
× PROBE-TC2 flow 3a: confirm with no slot, then change the date
Error: expect(element).not.toBeInTheDocument()
expected document not to contain element, found <p>Please select a time slot before confirming.</p>
```

**Why this is a deviation and not a judgement call.** The shaping document rejected shape B for this exact
behaviour:

> B fails R4: after a date change with no slot selected, the derived slot error is still *accurate*, so it
> stays on screen; and a stored server error from the previous attempt also stays.

The owner answered D2 "yes", which made R4 a must-have and left shape C as the only passing shape. Shape C's
mechanism C5 clears the stored error alone. The V1 plan then states the reset decision explicitly:

> `submitAttempted` is deliberately **not** reset here. The derived value already goes false the moment a slot
> is selected, and leaving the flag set means a second empty confirmation still reports correctly.

That reasoning covers the slot-selection path, which AC-39 confirms. It does not cover the date-change path.
In the date-change path the implemented shape C behaves exactly as the rejected shape B behaves.

**The spec texts.** UC-6 flow 3a reads "Customer changes the date instead. System stops reporting the previous
attempt's error." Flow 3a is the alternate to step 3, and step 2 is "System reports that a slot is needed", so
the previous attempt's error is the slot-required message. BR-4 reads "A date change clears an error stored by
a previous attempt", and the word "stored" is satisfied, because the message is no longer stored. Flow 3a and
R4 are not satisfied. BR-1 is not violated, because BR-1 permits reporting while no slot is selected.

**Why no criterion caught it.** AC-43 selects a slot, submits, receives a 500, and then changes the date. The
slot was selected, so `submitAttempted` never latches true, and the derived path is never exercised. The
date-change path after an empty confirmation carries no criterion.

**This is the exact screen from the issue.** Issue #84 step 2 puts the Customer on a date with no slots, so
the reproduction runs confirm, then change date, then click a slot. The slice fixes the third step and leaves
the second step's banner in place.

**Second finding, lower severity.** `handleBookAgain` clears `error` but not `submitAttempted`. A Customer who
confirms once with no slot, then books successfully, then clicks "Book another", reads "Please select a time
slot before confirming." on a fresh form without confirming anything.

```
× PROBE-BOOKAGAIN: banner state after a completed booking and Book another
expected document not to contain element, found <p>Please select a time slot before confirming.</p>
```

This violates no business rule as written. BR-1 permits the message while no slot is selected, and BR-6 does
not list book-again. The slice still introduced the behaviour, because the pre-fix component cleared the
stored message in `handleBookAgain`. The owner should rule on it alongside the first finding.

Both findings are logged in `docs/context/current-issues.md`. The verifier applied no fix.

**Resolution.** The owner answered D4 on 2026-10-23: flow 3a governs, and the book-again finding is fixed with
it. V2 resets `submitAttempted` in the date `onChange` and in `handleBookAgain`, and anchors AC-45 and AC-46.
A fresh session implements V2, and a second fresh session verifies it.

---

## Human check — browser

| # | Check | Result |
|---|-------|--------|
| TC1 | Confirm with no slot, then click a time slot. | **BLOCKED** |
| TC2 | Confirm with no slot, then change the date. | **BLOCKED** |
| TC3 | Select a slot and complete a booking. | **BLOCKED** |

**Reason.** No bookable shop exists locally. `pnpm dev` started and served the application. Two shop slugs
resolve, and both refuse bookings:

| Slug | Page status | Rendered |
|------|-------------|----------|
| `trimz` | 200 | "Online booking is temporarily unavailable" |
| `kicksnare` | 200 | "Online booking is temporarily unavailable" |

Ten other candidate slugs drawn from the repository return 404. `/api/availability?shop=trimz` returns 8
slots per day, so availability data exists, but `src/app/book/[slug]/page.tsx:51` calls `isBookingBlocked`
before rendering, and both shops fail that check on an expired trial or a canceled subscription.
`BookingForm` never mounts, so no banner and no slot button appear.

Making a shop bookable requires a write to the live Neon database that `POSTGRES_URL` points at. A verifier
must not write to production data, and the sandbox refused direct production reads as well. A preview
deployment reads the same shop rows and meets the same block, so it does not clear the path.

TC1 to TC3 are recorded BLOCKED rather than inferred from the jsdom criteria, as the prompt directs. The
PROBE-TC2 result above is jsdom evidence for a code-level defect, and it is not a substitute for TC2.

**To unblock:** set one shop's `subscription_status` to `active`, or extend its `trial_ends_at` beyond
2026-10-23, in a database the owner designates for testing. Then run TC1 to TC3.

**Authorized 2026-10-23.** The owner authorized one scoped write to make a single shop bookable, on condition
that the verifier names the shop and the exact change first, and reverts it afterwards. The run is held until
V2 lands, so one unblock covers TC1 to TC3 against the final behaviour. Running it now would retest a defect
that is already proven and already scheduled for repair.

---

## Trajectory flags

Friction signals, not blockers.

1. **The verify prompt's stash command cannot work.** The fix is committed, so
   `git stash push src/components/booking/booking-form.tsx` reports `No local changes to save` and the suite
   passes against the fixed code. The instruction invites a false "all criteria vacuous" verdict. A verify
   prompt for a committed slice should name `git checkout <commit>^ -- <path>` instead.
2. **Two verification commands do not isolate their criterion.** The describe block name contains both
   "AC-39" and "AC-44", so those filters run all six tests. Naming the block without AC identifiers would
   fix it.
3. **Stale line numbers in the verify prompt.** The six hint-free `setError` sites sit at 634, 672, 688, 865,
   915 and 933, not at 620, 658, 674, 850, 900 and 918. The substance holds.
4. **"Twelve `setError` sites" is wrong.** Commit `4f8bc09` and shape finding S6 both say twelve. The
   component holds seven `setError({...})` sites plus `setError(null)` calls. S6 itself lists eight line
   numbers. Cosmetic, and it affects no behaviour.

---

## Evidence summary

- 6 of 6 acceptance criteria exit 0.
- 3 of 3 gates pass: `pnpm check` 0 errors, `pnpm blocklist` pass, `pnpm test:anchored` 45/45.
- 6 of 6 adversarial checks pass, including a corrected discrimination test that confirms 3 discriminating
  criteria and 3 regression guards.
- 0 hallucinated dependencies.
- 1 behaviour deviation against flow 3a and R4, plus 1 related lower-severity finding. Decision owed.
- 3 of 3 browser checks BLOCKED on shop subscription state.
- 4 trajectory flags, all process-level.
