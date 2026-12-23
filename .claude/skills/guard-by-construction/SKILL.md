---
name: guard-by-construction
description: When one rule must hold across many sibling files or readers, put it where the object is built and pin universal adoption with one criterion. Use when shaping or planning a rule that several routes, queries, jobs or pages must all apply.
---

# Guard by construction

A rule kept in a comment, a convention or a shared helper breaks silently. The wrong shape still compiles,
still reads correctly, and passes review. #118: eleven cron routes exported `POST` alone and none ever ran.
#230: two pages kept an inline void count after the rule moved into a module.

## Procedure

1. **Name the rule and every place it must hold.** Grep for the old form and classify every hit in a table:
   writer, reader, display, or out of scope. A count of readers without the hit table is a guess.
2. **Make the right shape the only working shape.** A factory (`defineCronRoute`), a loader that asserts
   (`loadLegalDocument`), or one rule module (`scoring-evidence.ts`). A helper callers may skip is not enough.
3. **If the rule has two forms** (code and query), keep both in the module and add an agreement test over
   every input combination (pattern `one-rule-two-forms-agreement-test`).
4. **Pin universal adoption, not each instance.** One criterion walks every file the rule governs and fails
   on the old form outside a named allowlist. A test per instance passes while the next instance is wrong.
5. **Anchor the criterion on the defect path**, with a fixture that would break the rule, never on real files
   that pass vacuously.

## Depth

`docs/signals/patterns/guard-by-construction.md` (the six uses and their lessons). Related skill:
`pin-the-guarantee` (a universal requirement pinned by a property, not a list).
