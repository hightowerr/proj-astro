# Friction: drizzle generate replayed an index that already exists

- **Date**: 2026-11-05
- **Feature**: connect-direct-charges (#151), V2
- **What happened**: `pnpm db:generate` emitted the new column and also `CREATE UNIQUE INDEX
  connect_prompt_events_shown_unique`, which `0048` already created. The newest snapshot before this was `0045`, so
  hand-journaled migrations `0046` to `0050` were absent from drizzle's view. It also named the file `0049_`, which
  collides with `0049_sooner_alerts`.
- **Risk**: `pnpm build` runs `db:migrate` first, so the replayed index would fail the deploy.
- **Root cause**: CODEBASE. Hand-written migrations did not refresh the snapshot.
- **Action**: Read every generated migration before use. The new `0049_snapshot.json` repairs the drift.
