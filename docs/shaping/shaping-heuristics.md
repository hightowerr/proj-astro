# Shaping heuristics

Heuristics that **add to** the loop document. The loop document is the authority. RETRO removes any
heuristic here that restates a rule the loop already carries.

---

## H1 — Test the issue's own proposed fix against every surface

**Added**: 2026-11-25, from manage-link (#164).

An issue usually proposes its own fix, and a shape that starts from that proposal inherits its
assumptions. Before accepting it, list every surface the behaviour must appear on, and ask whether each
one can satisfy the proposal's precondition.

#164 proposed two fixes, and both assumed a sender can hold a raw token. Three of the four surfaces run
where no raw token has ever existed: the Stripe webhook that confirms a paid booking, and both reminder
crons. Either proposal would have fixed one path and left three broken, with the issue closed.

**The test**: one surface that cannot satisfy the precondition makes the proposal a partial fix, and the
shape must change.

---

## H2 — A decision with an environment half needs an owner action item at SHAPE

**Added**: 2026-11-25, from manage-link (#164).

When a default decision (the D-numbers) introduces an environment variable, a secret, or a provider
setting, the shape records the code half and the owner forgets the other half until deploy.

#164 recorded D5, "a new `MANAGE_TOKEN_SECRET`, required in production", and the first production deploy
still failed. Worse, the environment half later masked the evidence for the code half: once the secret
was set locally, the tests that had detected the defect could no longer see it.

**The test**: for each D-number, ask "does this need a human to set something outside the repository?" If
yes, write it as a named owner action with its environment list, and state which criteria pin the code
half **with that setting absent**.

---

## H3 — Name the persisted copy of anything a message carries

**Added**: 2026-11-25, from manage-link (#164).

A shape that adds a value to a customer message rarely asks where that message is stored afterwards. A
message log, a delivery archive, or a support transcript is a second store that no threat model covered.

#164 hashed the token in its own table and then wrote the raw token into `message_log.rendered_body` for
every message sent, which made a stated postcondition false.

**The test**: for each new value in a message, ask "which tables keep a copy of this body, and who can
read them?" Decide the answer at SHAPE, not at VERIFY.

## Grep every place a customer reads a number the wave touches

#167 found three different prices for one product — £49 on the landing page, $49 in the app, £40 charged —
only because a grill question asked which price was real. Each was hard-coded in its own file.

**The test**: at SHAPE, for every amount, date or limit the feature charges or enforces, list every file
that displays it. If more than one source exists, a slice makes the provider the single source.

## Grill the shape from the customer's outcome, not the mechanism

The #167 shape passed its fit check, yet a grill from "what does the merchant get out of it" found five
gaps: a double subscription, a paid-but-locked race, no receipts, three prices and stranded trials. Every
acceptance criterion had tested a write the System made, none what the Merchant saw.

**The test**: before approval, write at least one criterion per use case in the form "Merchant sees ..."
or "Customer receives ...", verified on the rendered page or the sent message.

## H6 — Classify every hit when a spike counts readers

**Added**: 2026-12-23, from free-booking-scoring (#230).

A spike that greps for an old rule and then names "the readers" from memory undercounts. #230's spike named
four readers; VERIFY classified all seventeen hits and found six readers and a label.

**The test**: the spike shows every hit in a table — writer, reader, display or out of scope — and the shape
counts only from that table.

## H7 — Read the state each job leaves a row in before a predicate on it

**Added**: 2026-12-23, from free-booking-scoring (#230).

`resolve-outcomes` moves a resolved appointment from `booked` to `ended`. Two aggregates tested `booked`
alone, so no settled visit and no resolved no-show counted for ten months, and every test passed, because the
tests seeded rows in the state the predicate expected.

**The test**: for any predicate on a status or outcome, list the jobs that write that field and the value each
leaves. Seed fixtures through the real job, not with the final state typed in.

## H8 — Test a concurrency or infrastructure guarantee against the real mechanism

**Added**: 2026-12-24, from job-leases (#236).

AC-23 and five route tests answered "locked" from a mock. A lock that stuck on a pooled connection could not
fail any of them, so eleven jobs carried the defect through four verified waves.

**The test**: a criterion for mutual exclusion, expiry, retry or delivery runs against the real database,
queue or provider, on the connection mode production uses. Mock the answer only in tests of the callers.

## H9 — A drift fix greps for every instance, not only the flagged files

**Added**: 2026-12-24, from job-leases (#236).

VERIFY F4 listed five files with a dead parameter; the drift fix edited those five, and RE-VERIFY found a
sixth. H6 applies to the drift audit as well as to the spike.

**The test**: before closing a flag, rerun the grep that would find the defect and classify every hit.

## H10 — Pin the call site of an extracted helper

**Added**: 2026-12-29, from payment-sync (#241).

`waitForBooking` and the message component were extracted so criteria could test them. The booking form that
calls them was not pinned, and restoring the defect there left every test green (VERIFY F3).

**The test**: for each helper extracted for testability, one criterion asserts the production call site,
by rendering it or by a source assertion in the house style.

## H11 — Check a new caller's rate against every window of a shared limiter

**Added**: 2026-12-29, from payment-sync (#241).

A once-a-second poll was put behind a limiter of 5 a minute and 20 an hour, and would have spent the
customer's booking budget once enforce mode was on (VERIFY F1). Its replacement then dropped the hourly
window (RE-VERIFY F6, #247).

**The test**: list the new caller's worst-case requests per window, compare with each window of the limiter,
and give it its own counter when it is a different kind of call.

## H12 — Prove a display renders before fixing it

**Added**: 2026-12-30, from money-display (#240).

The spike listed `conflict-row.tsx` and `EventTypeList` as displays to fix. Neither had an importer. The live
Conflicts page rendered `conflicts-ledger.tsx`, which kept "Refunded £…" for every currency (VERIFY F1), and
AC-144 passed against a component no Merchant sees (F4).

**The test**: for each file in a "grep every place a customer reads a number" list, trace an importer chain to a
page or route. A file with no chain is dead: delete it, and do not count it as a fixed display.

## H13 — A guard rule carries a sample it must catch

**Added**: 2026-12-30, from money-display (#240).

AC-147 was green on all of `src/` and still missed an escaped `\u00A3`, a `+` join, `|| "USD"` and a
`${symbol}` formatter (VERIFY F2). RE-VERIFY found five more shapes (R1).

**The test**: each regex in a merge-time guard is asserted against one known-bad sample inside the test, and
VERIFY adds bypass mutations in shapes the rules do not name. Record what the guard is not built to catch.
