# Friction: repo-wide lint scans gitignored Playwright recorder assets

- Date: 2026-09-13
- Spec: resend-emails wave 1 (VERIFY criterion "pnpm check passes"); first hit 2026-09-09 (#84 session)
- Description: `pnpm check` runs `eslint .`, which scans the gitignored `tests/#*/assets/*.js` recorder bundles. On a machine that holds those recordings, lint reports ~2100 `no-var` and `eqeqeq` errors and `pnpm check` exits 1 even when tracked code is clean.
- Root cause: CODEBASE
- Suggested fix: Add `tests/#*/**` to the `ignores` list in `eslint.config.mjs`, or scope the `lint` script to `src/` and `tests/*.spec.ts`. Verifiers then get a true `pnpm check` signal.
- Note: Verifiers currently fall back to `pnpm typecheck` plus `pnpm exec eslint src/` to judge the criterion.
