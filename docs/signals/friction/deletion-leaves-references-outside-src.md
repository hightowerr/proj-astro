# Friction: a feature deletion left references outside `src/`

- Date: 2026-09-23
- Spec: JSM audit B4 (PR #114). No shaped spec.
- Description: PR #114 deleted the starter-kit chat feature. `tsc` and the implementer's `src` grep passed. VERIFY found three stale references. `scripts/setup.ts` prompted for OpenRouter keys, `MANUAL-TEST-SCRIPT.md` X1 expected `/chat` to redirect, and the unimported `starter-prompt-modal.tsx` advertised `/chat`. The deletion also left `use-diagnostics.ts` with zero callers. Fix commit `84cc442` cleared all four.
- Root cause: AGENT. The completeness grep had too small a scope. Typecheck does not catch unimported files, scripts or docs.
- Suggested fix: after a deletion, run `git grep` on each removed symbol, route and env var over the whole repo. Then grep for the callers of each edited symbol, and delete any symbol that has zero callers.
