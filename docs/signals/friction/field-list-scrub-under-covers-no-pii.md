# Friction — a field-enumerated scrub spec under-covers a "no personal data" guarantee

**Date**: 2026-11-01. **Feature**: error-tracking (#145, R6). **Phase**: VERIFY (TC1) → RE-VERIFY → DRIFT AUDIT.
**Root cause layer**: LOOP.

## What happened

R6 is a universal guarantee: "no error event leaves with customer personal data." The V1 plan translated it
into a field list — redact `event.message`, each exception value, `request` query/data, and breadcrumb
**messages**. The V1 scrub implemented that list, and the R6 unit test probed those same fields, so
`pnpm check`, the blocklist and the anchored suite all passed. The plan, the code and the test agreed with
each other.

They all missed nested `breadcrumbs[].data`. Sentry's default console-breadcrumb integration records
`console.error(error)` under `breadcrumbs[].data.arguments`, keeping the raw `Error` message and stack, and
Next logs server errors to the console. TC1 — a live runtime check against the Sentry project — found a real
phone and email there. No gate could have: the test only tested the fields the plan named.

## Why it matters

The scrub is the last line of defense for a core trust contract — no customer personal data in a third-party
tool. A field list that looks complete and is not ships a silent leak that only a runtime scan reveals, and
in production the leaking path (a logged `Error` whose message carries a customer's phone) is exactly the
"Twilio rejected +44…" case the scrub's own comment cites.

## Fix for the loop

Added pattern `pin-the-guarantee-not-the-fields`: when a requirement is universal ("no X anywhere"), assert
the universal with a property test (plant the pattern in several event shapes, confirm it survives in no
string leaf) and/or a recursive mechanism that covers new fields by construction, not an enumerated list.
The R6 fix did both — `deepRedact` recurses every string leaf, and a fifth anchored test plants PII in
nested breadcrumb data and an object body. This is the limit case `diff-shipped-tests-against-plan-ac-table`
names but does not catch: there the test is weaker than the plan; here the plan (and test) are weaker than
the spec.

## Related

- Pattern: `pin-the-guarantee-not-the-fields.md` (new); complement of `diff-shipped-tests-against-plan-ac-table.md`.
- Drift audit: `docs/signals/drift/error-tracking-wave-1.md` (D5).
- Verify report: `docs/shaping/error-tracking/verify.md` (TC1 finding + RE-VERIFY).
