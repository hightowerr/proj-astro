# Friction: AGENTS.md points at a Next.js docs folder that does not exist

- **Date**: 2026-11-05
- **Feature**: connect-direct-charges (#151), V1
- **What happened**: AGENTS.md requires reading `node_modules/next/dist/docs/` before writing code. The installed
  package has no such folder. The slices added no new Next API, so existing route conventions were followed.
- **Root cause**: LOOP. The instruction cannot be followed as written.
- **Action**: RETRO corrects the path, or removes the instruction.
