# Friction: Turbopack `next/font/google` module-not-found on a warm `.next` build

**Date:** 2026-12-06. **Feature:** legal-pages (#175). **Phase:** VERIFY (trajectory flag).
**Root cause:** CODEBASE (build toolchain / environment).

## What happened

Running `pnpm exec next build` a second time back-to-back, over a warm `.next` directory, failed with exit 1
and 36 Turbopack errors, all about the Manrope Google font's generated CSS module:

```
FATAL / Turbopack build failed with 36 errors:
  [next]/internal/font/google/manrope_b9dea0fb.module.css:224:9  module-not-found
  ... (repeated for many line offsets)
```

The immediately preceding build, from the same source at `5a11d24`, had compiled and generated all 61 static
pages cleanly with the same font. Deleting the build cache (`rm -rf .next`) and rebuilding produced a normal
result — in the adversarial case, the *expected* guard error on `/terms` rather than the font noise.

## Why it is a flag

The failure is unrelated to the code under test: a content-only change (flipping a Markdown `status:` line)
cannot cause a `next/font/google` module-not-found. During VERIFY this masked the real signal — the first
adversarial build "failed" for the wrong reason, and only a clean-cache rebuild surfaced the genuine guard
error. A verifier who trusted the first exit code would have recorded a PASS on false evidence, or chased a
non-existent font bug. In IMPLEMENT it risks a spurious red gate that burns a cycle.

Likely a stale/locked font-CSS artifact in a warm `.next` (or a transient Google-font fetch), not reproduced
once the cache is clean.

## Suggested resolution (read-only observation)

- Treat a `next/font/google` module-not-found from `next build` as a cache artifact: `rm -rf .next` and
  rebuild once before believing the failure. Fold this into the VERIFY build step so a warm-cache flake
  never decides a verdict.
- If it recurs across waves, consider self-hosting the Manrope font (`next/font/local`) so the build carries
  no network/codegen dependency on an external font at build time, and the static-build gate stays
  deterministic.

## Signal

A build gate that can fail for a reason outside the diff erodes the trust a green/red build is supposed to
carry. Prefer a deterministic, offline-resolvable font so a build failure always points at the code.
