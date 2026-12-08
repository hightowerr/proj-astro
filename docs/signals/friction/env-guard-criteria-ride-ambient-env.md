# Friction — env-guard tests pass on whatever the local .env happens to hold

- **Found**: 2026-12-03, #167 VERIFY flags F1 and F2. Second occurrence: #164 RE-VERIFY flags F6 and F7 (2026-11-24).
- **What happened**: F2 — the new `checkEnv` Price guard could be deleted or moved above the mock-switch guards with every test green, because the fixtures always set both Prices and no test entered the guard's falsy branch. F1 — seven UC-10 criteria went red on a checkout without `STRIPE_WEBHOOK_SECRET`, because vitest loads `.env.local` and no test stubbed the key.
- **Why it recurs**: a guard's test written as "a complete environment passes" never exercises the missing-value branch, and ambient local files fill any key a test forgets. The implementing agent sees green; only a verifier on a different checkout sees the truth.
- **Root cause**: LOOP. The same failure recurs on any project that validates env at boot and loads a local env file in tests, and it has now recurred within one project across consecutive waves.
- **Suggested loop change**: at SHAPE, every new required env key gets two criteria by rule — "absent on real production throws" and "absent does not mask an earlier guard" — and every criterion that reads env stubs it in its own `beforeEach`. At VERIFY, run the criteria once with the wave's new keys blanked.
- **Upstream copy**: `/mnt/d/Dropbox/Obsidian/second-brain/docs/signals/friction/proj-astro--env-guard-criteria-ride-ambient-env.md`.
