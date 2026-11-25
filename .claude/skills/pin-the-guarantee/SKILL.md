---
name: pin-the-guarantee
description: When a requirement says "nothing of kind X anywhere", pin it with a property or a recursive mechanism, never an enumerated list. Use when writing an acceptance criterion, a redaction, a scrub, an allow or deny list, or any "no secret or PII escapes" rule.
---

# Pin the guarantee, not the fields

A universal requirement — "no personal data leaves in any part of the event", "the database holds no
raw token" — fails in a particular way. The plan translates it into a list of places to enforce. The
test probes exactly those places. The list and the test agree with each other, and both miss whatever
the list forgot. Every gate passes over the path that still leaks.

## Use this when

A requirement contains "any", "every", "no ... anywhere", or names a kind of data rather than a field.

## Do

1. **Ask whether the requirement is universal.** If yes, the plan must not enumerate the enforcement
   points, and the criterion must not either.
2. **Assert the universal directly.** Plant the sensitive value in several shapes, then assert it
   survives in no leaf after the operation.
3. **Prefer a recursive or single-chokepoint mechanism** over a list a future author must extend, so new
   fields are covered by construction.
4. **Keep the enumerated list as the fast path if you like.** It just must not be the proof.
5. **Show the red.** Neuter the mechanism and confirm the criterion fails. A green run is not evidence
   until you have seen it go red.

## Evidence

- error-tracking (#145): the scrub spec listed four fields, the test probed those four, and both missed
  nested `breadcrumbs[].data`, where Sentry keeps a logged `Error`. A live runtime check found it.
- manage-link (#164): AC-88 asserts the stored message body holds neither the token nor anything but the
  redaction marker, rather than listing the ten `message_log` writes. A new sender is covered already.
