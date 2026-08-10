# Inline SMS Templates in Sooner Alert

**Source:** Wave 3-6 verification (2026-08-08)
**Root cause:** AGENT
**Severity:** Low

## What happened

The implementing agent built sooner alert SMS templates inline in `createSlotOpeningFromCancellation()` and `acceptSoonerAlert()` instead of extracting them to `messages.ts`. This violates the extract-for-testability pattern and the codebase convention of centralizing SMS templates.

## Impact

- `createSlotOpeningFromCancellation()` grew from ~40 to ~160 lines (mixed responsibilities).
- SMS templates are untestable without mocking the entire slot opening pipeline.
- No 160-char segment length check exists on the sooner alert offer SMS.
- Three redundant DB queries for the same alert row in `acceptSoonerAlert()`.

## Suggested fix

Extract `buildSoonerAlertOfferSms()` and `buildSoonerSwapConfirmationSms()` to `messages.ts`. Add 160-char check with fallback template for long service names. Consolidate alert row queries.

## Resolution

**RESOLVED 2026-08-08.** All three items fixed: templates extracted to `messages.ts`, 160-char segment check with short-name fallback added, redundant alert query consolidated into a single join.
