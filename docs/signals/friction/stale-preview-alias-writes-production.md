# Friction: a stale preview alias writes to the production database

- **Date**: 2026-11-06
- **Feature**: connect-direct-charges (#151), staging check #152
- **What happened**: Preview `NEXT_PUBLIC_APP_URL` pointed at `proj-astro-preview-test.vercel.app`, an alias on a
  3 September deployment. Stripe's return link sent the tester there, and a full test run followed on that host. It
  ran old code on Astro sandbox keys, and a test shop reached the production database.
- **Root cause**: CODEBASE. The URL was noted on 2026-09-08 and never fixed. DB isolation on 2026-10-30 covered only
  `staging`, so older preview deployments keep their production connection.
- **Action**: Remove the alias. The staging-scoped `NEXT_PUBLIC_APP_URL` is already set. Check the hostname and platform
  name at the start of any staging check.

## Related, 2026-11-07

A CLI deploy from a `git worktree` loses the branch, so branch-scoped variables do not apply and the build uses the general
Preview `POSTGRES_URL`, which is production. **Root cause**: CODEBASE and AGENT. General Preview variables still point at
production, so a lost branch fails unsafe. **Action**: Point the general Preview `POSTGRES_URL` at a non-production branch.

