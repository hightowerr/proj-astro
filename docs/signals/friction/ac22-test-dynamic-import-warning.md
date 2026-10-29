# Friction: AC-22 test uses a non-analyzable dynamic import

**Date:** 2026-10-18. **Feature:** cron-execution (UC-2, #118). **Phase:** VERIFY (trajectory flag).
**Root cause:** AGENT.

## What happened

`tests/anchored/uc-2-cron-execution.test.ts` loads each route with a template-literal dynamic import,
`import("@/app/api/jobs/${name}/route")`. Vitest runs it and the test passes, but Vite prints a warning
on every run:

```
[vite] (ssr) warning: invalid import "../../src/app/api/jobs/${name}/route". A file extension must be
included in the static part of the import. For example: import(`./foo/${bar}.js`).
Plugin: vite:dynamic-import-vars
```

## Why it is a flag

The warning is harmless today because the test resolves the module at run time. The risk is that a bundler
or a stricter resolver treats a non-analyzable dynamic import as an error rather than a warning, which would
turn a green criterion red for a reason unrelated to the code under test. The flag does not block the wave;
the output passed.

## Suggested resolution (read-only observation)

Enumerate the route modules through a static glob (for example `import.meta.glob`) or a small static map,
so the import path carries a literal file extension and Vite can analyze it. Keep the directory read for the
route-name list, which the test already uses to assert all eleven routes.

## Signal

A verification test that warns on every run erodes the signal value of a clean test log. Prefer an
analyzable import so the log stays quiet and a future failure stands out.
