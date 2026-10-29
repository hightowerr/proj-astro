# Friction: recorder assets escape the lint ignore

**Date:** 2026-10-18. **Feature:** cron-execution (UC-2, #118). **Phase:** IMPLEMENT.
**Root cause:** CODEBASE.

## What happened

`pnpm check` failed with 56 errors after V1 and V2. None came from the slice. All came from
`tests/56-57/steps-a3_staging_smoke__tc1_tc7____07_10_2026/assets/image-zoom.js` and `toc.js`, which are
minified Playwright recorder exports. They were present in the working tree before the session started,
untracked.

## Why the existing guard missed them

`docs/signals/friction/lint-scans-gitignored-recorder-assets.md` recorded this same failure on
2026-09-22. The fix added `tests/#*/**` to `ignores` in `eslint.config.mjs`. That pattern assumes every
recorder folder carries a `#` prefix. This folder is named `56-57`, so the pattern missed it, and the
gate broke again for the same reason.

The earlier fix matched the naming convention of the day rather than the thing being ignored.

## Resolution

Added `tests/*/**/assets/**` beside the existing pattern. The assets folder is what the recorder always
emits, whatever the run folder is called. The old pattern stays, because it also covers non-asset files
in those folders.

## Signal

A guard written against a filename convention fails when the convention drifts. Prefer the invariant
part of the path. The loop's rule 7 depends on `pnpm check` meaning something, so a false failure here
costs every later slice its fast feedback.
