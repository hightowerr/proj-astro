# Friction: spec-anchored rigor has no use-case template or test location

- Date: 2026-09-24
- Spec: UC-1 (#57, #58). The first spec-anchored slice.
- Description: CLAUDE.md v2.2 requires a `UC-<n>` use case in `docs/use-cases/`, `BR-` rules, Failure Postconditions, `AC-` IDs with commands, and tests under `tests/anchored/`. None of these exist yet. `AI engineering feature loop.md` still reads v2 and does not define the use-case format. Vitest excludes `tests/**`, so an anchored test there would not run.
- Root cause: SPEC. The loop rules changed in CLAUDE.md before the loop doc and the test config changed.
- Suggested fix: after UC-1 approval, promote its structure to a template (`docs/use-cases/_template.md`). Update the loop doc to v2.2. V1 adds `tests/anchored/` to the Vitest include list and a `test:anchored` script.
