# Booking Error Banner — VERIFY (V2)

**Use case:** [UC-6](../../use-cases/UC-6-booking-error-banner.md). **Issue:** #84. **Slice:** V1 + V2 together (AC-39 to AC-46).
**Branch:** `fix/84-booking-error-banner` at `b98930b`. **Component commits:** V1 `4f8bc09`, V2 `ef16ee9`.
**Verified:** 2026-10-24, fresh session. The verifier did not implement this slice. The source tree was reverted by
ref to test discrimination and restored byte-identical; no source file changed. One scoped, owner-authorised
write to production data was made and reverted (see "Human check").

---

## Verdict: **PASS WITH FLAGS**

All eight acceptance criteria exit 0, each isolated to one test. All four gates pass. All seven adversarial
checks hold. All four browser checks pass against the real form. The V1 coverage failure (flow 3a / R4,
`submitAttempted` never reset) is closed: AC-45 and AC-46 both fail against the code they indict and pass here.

The flags are non-blocking and process-level, not behaviour deviations. No decision is owed. Detail in
"Trajectory flags".

---

## Acceptance criteria — exit codes

Each command ran as written in UC-6. The exit code is the evidence. The describe block was renamed to
`UC-6 booking error banner` (no AC identifiers), so each `-t` filter now selects exactly one test. Every
command reports `1 passed | 7 skipped`, confirmed for AC-39 and AC-44 — the two V1 shipped as block-matching
filters that ran all six tests.

| AC | Criterion | Exit code | Tests | Result |
|----|-----------|-----------|-------|--------|
| AC-39 | System hides the slot-selection error when the Customer selects a slot. | 0 | 1 passed \| 7 skipped | PASS |
| AC-40 | System shows the slot-selection error when the Customer confirms with no slot selected. | 0 | 1 passed \| 7 skipped | PASS |
| AC-41 | System shows no slot guidance beneath an error that is not about slots. | 0 | 1 passed \| 7 skipped | PASS |
| AC-42 | System shows the pick-another guidance when a slot is already taken. | 0 | 1 passed \| 7 skipped | PASS |
| AC-43 | System clears a stored error when the Customer changes the date. | 0 | 1 passed \| 7 skipped | PASS |
| AC-44 | System submits the booking when the Customer confirms with a slot selected. | 0 | 1 passed \| 7 skipped | PASS |
| AC-45 | System hides the slot-selection error when the Customer changes the date. | 0 | 1 passed \| 7 skipped | PASS |
| AC-46 | System reports no error on the form the Customer reaches by booking again. | 0 | 1 passed \| 7 skipped | PASS |

The V1 filter defect is fixed. AC-39 and AC-44 now isolate their own criterion, so each exit code proves only
its own test rather than the whole block.

---

## Gates

| Gate | Expected | Observed | Result |
|------|----------|----------|--------|
| `pnpm check` | 0 errors | 0 errors, 2 warnings | PASS |
| `pnpm blocklist` | pass | `pass (7 commits checked against origin/master)` | PASS |
| `pnpm test:anchored` | 47/47 across 7 files | 47 passed (47), 7 files | PASS |
| `react-hooks/exhaustive-deps` on the availability effect | no warning | no warning | PASS |

Both `pnpm check` warnings are the declared pre-existing import-order warnings, in
`src/app/app/settings/services/actions.ts:9` and `src/lib/messages.ts:12`. Neither comes from this slice.
`BASE` was unset, confirmed before the run, so the blocklist gate ran rather than exiting 2. `typecheck`
produced no output (success). The anchored count rose from V1's 45 to 47 because V2 adds AC-45 and AC-46;
the 39 pre-existing criteria across the other six files are unchanged.

**No `exhaustive-deps` warning.** V2 adds `clearSlotSelection` to the availability effect's dependency list.
The callback is a `useCallback` with an empty dependency array, so it is stable and the effect does not re-run
every render. ESLint raises no warning, which confirms the stability.

---

## Adversarial checks

### 1. Do the criteria discriminate? PASS

The fix is committed, not in the working tree, so `git stash` finds nothing and the suite passes against the
fixed code — the false "all vacuous" trap the V1 verifier flagged. The component was reverted by ref instead.

**Against pre-V1 (`4f8bc09^`)**, full suite:

| AC | Pre-V1 | Post-fix | Role |
|----|--------|----------|------|
| AC-39 | FAIL | PASS | Discriminating. Closes S2 (slot click left the banner). |
| AC-40 | PASS | PASS | BR-6 regression guard. |
| AC-41 | FAIL | PASS | Discriminating. Closes S5 and S6 (fixed second line on every error). |
| AC-42 | PASS | PASS | BR-6 regression guard. |
| AC-43 | FAIL | PASS | Discriminating. Closes S3 (date change left a stored error). |
| AC-44 | PASS | PASS | BR-6 regression guard. |
| AC-45 | FAIL | PASS | Discriminating (derived message survived a date change). |
| AC-46 | PASS | PASS | Pre-V1 `handleBookAgain` cleared the stored error, so a fresh form was clean. |

`Tests 4 failed | 4 passed (8)`. The implementer's pre-V1 claim is confirmed exactly: AC-39, AC-41 and AC-43
fail, one per defect, while AC-40, AC-42 and AC-44 pass on both versions as deliberate guards.

**Against V1-only (`4f8bc09`)**, the two V2 criteria:

| AC | V1-only | Post-fix | Why |
|----|---------|----------|-----|
| AC-45 | FAIL | PASS | V1 left `submitAttempted` latched, so the derived message survived a date change. |
| AC-46 | FAIL | PASS | V1 introduced the latch; `handleBookAgain` left the flag set, so the fresh form carried the banner. |

Both exit non-zero against V1 (`1 failed | 7 skipped`). This is exactly the V1 coverage gap, now indicted by a
criterion. No criterion the implementer called discriminating is vacuous.

After the reverts, the working tree, `HEAD` and the backup are byte-identical
(`git hash-object` = `f4999e9e…` for all three), the index was reset to `HEAD`, `git status` is clean, and
`pnpm test:anchored` returned 47/47.

### 2. Is the slot message reachable as stored state? PASS

`grep -n "select a time slot" src/` returns exactly one hit:

```
src/components/booking/booking-form.tsx:79:  message: "Please select a time slot before confirming.",
```

That is the `SLOT_REQUIRED` constant. No `setError` call carries the message, so the slot-required text exists
only as a derived value. The defect cannot return behind a passing suite.

### 3. Does the conflict still beat the derived message? PASS

```ts
const bannerError =
  error ?? (submitAttempted && !selectedSlot ? SLOT_REQUIRED : null);
```

The stored error is the left operand of `??`, so a stored error always wins. The 409 branch sets the conflict
error and routes through `clearSlotSelection`, which also sets `submitAttempted` false — so the derived operand
is false anyway. Either way the conflict renders. AC-42 asserts the slot-required text is absent in that state,
and AC-42 passes. Precedence runs the correct way: a customer whose slot was taken reads the conflict, not an
instruction to select a slot.

### 4. Is the guidance confined to the conflict? PASS

`grep -n "select a different time slot" src/` returns exactly one hit:

```
src/components/booking/booking-form.tsx:861:  hint: "Please select a different time slot and try again.",
```

That hit sits inside the 409 branch. The six remaining `setError({ message … })` sites set no `hint`:

| Line | Site | Hint |
|------|------|------|
| 651 | resume failed response | none |
| 689 | payment cannot be resumed | none |
| 705 | resume failed exception | none |
| 882 | booking creation failed response | none |
| 932 | payment could not be initialized | none |
| 950 | booking creation threw | none |

Payment, resume and creation failures render no slot advice. The prompt's line numbers (620, 658, 674, 850,
900, 918) are stale by roughly 30 lines after V2, but all six sites exist and all six are hint-free.

### 5. Was BR-6 actually held? PASS

**V1 (`git show 4f8bc09`)** — eight edits and nothing else: `hint?` on `BookingErrorState`; the `SLOT_REQUIRED`
constant; `submitAttempted` state; the `bannerError` derived value; the submit guard swapping `setError({…})`
for `setSubmitAttempted(true)`; the 409 branch gaining `hint`; the date `onChange` gaining `setError(null)`;
and the slot `onClick` gaining `setError(null)` with the banner reading `bannerError`. The availability effect
and its dependency list are untouched, no `logBookingDiagnostic` call is added/moved/removed (D3 "keep all"
holds), and `handleBookAgain` / `handleCancelBooking` are untouched.

**V2 (`git show ef16ee9`)** — the six-part change the prompt described and nothing else: `useCallback` added to
the `react` import; the `clearSlotSelection` callback; `clearSlotSelection` added to the availability effect's
dependency list; four clearing sites routed through it (availability reload, `handleBookAgain`,
`handleCancelBooking`, the 409 conflict); and one `setSubmitAttempted(false)` line in the date `onChange`. No
diagnostic, submit, payment or resume logic changed. BR-6 holds across both slices.

**Cancel-path judgment (PLAN evolution, D4 did not name it).** V2 routes `handleCancelBooking` through
`clearSlotSelection`, which the drift audit flags as a PLAN evolution. **No criterion is owed.**
`handleCancelBooking` is reachable only from the payment step, which requires a prior slot-bearing successful
submit (a `clientSecret` and `manageToken` exist). At that point `submitAttempted` is already false, so routing
cancel through `clearSlotSelection` cannot change any banner the customer sees — it reaches no
`submitAttempted === true` state. It is a defensive consistency change with no observable behaviour difference,
so there is no reachable behaviour to anchor a criterion to.

### 5b. Can the attempt flag still latch? PASS — no

`grep -n "setSubmitAttempted\|setSelectedSlot(null)"` shows the only `setSelectedSlot(null)` is inside
`clearSlotSelection` (line 506), and `setSubmitAttempted(true)` appears only in the submit guard (line 819).
Every site that clears the selection — the availability-reload effect, `handleBookAgain`,
`handleCancelBooking`, the 409 conflict — routes through `clearSlotSelection`, and the date `onChange` resets
the flag directly.

The flag goes true only when the Customer confirms with no slot, which is the BR-1-permitted state. Every other
path drives it false: a date change resets it directly and the availability effect then clears the selection; a
service change, book-again, cancel and a 409 all run `clearSlotSelection`; resume sets a concrete slot and never
touches the flag (it starts false). No path reaches `submitAttempted === true` with no slot on a form the
Customer has not just confirmed. BR-7 holds. No BR-7 finding.

### 6. Hallucinated dependencies? PASS — none

| Dependency | `package.json` | Installed |
|------------|----------------|-----------|
| `@testing-library/react` | `^16.3.2` | 16.3.2 |
| `@testing-library/jest-dom` | `^6.9.1` | 6.9.1 |
| `jsdom` | `^29.1.1` | 29.1.1 |

The test mocks `next/navigation` (line 8) and `global.fetch` (line 68), and nothing else. No `@stripe/*` mock
exists, although the component imports `@stripe/react-stripe-js` and `@stripe/stripe-js` at module scope. The
suite passes, which confirms `paymentsEnabled={false}` and the lazy `loadStripe` keep Stripe out of jsdom. No
hallucinated symbol or dependency appears in the slice.

---

## Human check — browser

Run against `pnpm dev` at `/book/trimz`, service "Bespoke tailoring". **The owner's held authorisation was used
this pass** (see below), so TC1 to TC3 ran against the real form rather than being recorded BLOCKED.

| # | Check | Result |
|---|-------|--------|
| TC1 | Confirm with no slot, then click a time slot (no second Confirm). | **PASS** — the banner appeared on the first Confirm and disappeared the moment 12:00 PM was selected. This is the exact #84 screen; before the fix the banner stayed. |
| TC2 | Confirm with no slot, then change the date. | **PASS** — the derived banner disappeared on the date change, slots reloaded, the form stayed intact and the customer details were retained. This is the path V1 got wrong (AC-45). |
| TC2b | Confirm with no slot, select a slot, complete the booking, then Book again. | **PASS** — the fresh form carried no banner (BR-7, AC-46). |
| TC3 | Select a slot and complete a booking. | **PASS** — the booking confirmed and the success screen rendered, as before. |

**Authorised production write.** verify.md recorded the owner holding one scoped write to make a single shop
bookable, held until V2 landed. V2 has landed, and the owner confirmed using it this pass. The exact change,
named before making it:

- Shop `trimz`, read first: `subscription_status = 'trialing'`, `trial_ends_at = 2026-09-23` (expired, so
  `isBookingBlocked` returned true and the form never mounted — the documented wall still stood).
- Write: `UPDATE shops SET subscription_status='active' WHERE slug='trimz'` (`trial_ends_at` untouched).
- Revert after the run: `UPDATE shops SET subscription_status='trialing' WHERE slug='trimz'`. Confirmed both
  shop rows match the pre-run read.

**Test-data cleanup.** TC3 created one real appointment (`b5cde3c0…`, slot 2026-10-25 12:00 UTC).
Its two `message_log` rows both failed before any delivery (SMS blocked by `consent_missing`, email rejected by
Resend for the `example.com` domain), so no message reached anyone. The appointment, its manage token and the
two log rows were deleted in one transaction, scoped to that appointment id. The customer row was preserved — it
holds two other appointments, so the booking flow reused an existing customer rather than creating one.
Production is left as found, with the held slot freed.

The browser nuance in "Trajectory flags" (native form validation) does not affect the fix; it only changes how
the TC steps must be driven.

---

## Trajectory flags

Non-blocking. Friction and observation signals, not deviations.

1. **The jsdom tests bypass native form validation.** A real browser enforces the `required` name, phone and
   email inputs, so clicking Confirm with those empty focuses the first invalid field and never runs the submit
   handler — the banner does not appear until the details are filled. The anchored tests drive
   `fireEvent.submit(form)`, which skips that gate and reaches the `!selectedSlot` guard directly. The banner
   behaviour under test is correct either way, and #84 is about the slot, not the details; but the suite would
   not catch a regression that moved the slot check behind native validation. An observation, not a defect.
2. **`handleCancelBooking` is a PLAN evolution D4 did not name.** Already captured by the drift audit. This
   verifier judged no criterion is owed (adversarial check 5): the cancel path cannot reach a latched flag with
   no slot, so there is no reachable behaviour to anchor.
3. **Stale line numbers in the verify prompt.** The six hint-free `setError` sites sit at 651, 689, 705, 882,
   932 and 950 after V2, not at 620, 658, 674, 850, 900 and 918. The substance holds; all six exist and are
   hint-free.
4. **The prompt's `git stash` discrimination method still cannot work on a committed fix** (carried over from
   V1's verify). The reverts used `git checkout <ref> -- <path>`, as the prompt itself then directs.

---

## Evidence summary

- 8 of 8 acceptance criteria exit 0, each isolated to one test (`1 passed | 7 skipped`).
- 4 of 4 gates pass: `pnpm check` 0 errors, `pnpm blocklist` pass, `pnpm test:anchored` 47/47, no
  `exhaustive-deps` warning.
- 7 of 7 adversarial checks hold (1, 2, 3, 4, 5, 5b, 6), including a discrimination test — reverted by ref, tree
  restored byte-identical — that confirms 3 discriminating V1 criteria, 3 regression guards, and 2 V2 criteria
  that each fail against the code they indict.
- 0 hallucinated dependencies.
- 0 behaviour deviations. 0 decisions owed.
- 4 of 4 browser checks PASS (TC1, TC2, TC2b, TC3), on one scoped and reverted production write.
- 4 trajectory flags, all non-blocking.

The V1 coverage failure is closed. The slice meets UC-6 flow 3a, flow 6a, BR-4 and BR-7 across AC-39 to AC-46.
V1 and V2 are clear to merge together.
