# Friction: the local Stripe key is a different platform from the one under test

- **Date**: 2026-11-05
- **Feature**: connect-direct-charges (#151), SHAPE spike
- **What happened**: The `.env` test key belongs to "Astro sandbox" (`acct_1Sy8cYPcJzyWuu2N`). Legacy
  `type: "express"` is accepted there, but the #151 platform rejects it. The staging key is sensitive, so
  `vercel env pull` returns it empty. A local probe cannot confirm behaviour on the blocked platform.
- **Root cause**: CODEBASE. No document names which Stripe platform each environment uses.
- **Action**: Name the platform per environment in `env-setup.md` during RETRO. Print the platform identity
  before trusting any Stripe probe.
