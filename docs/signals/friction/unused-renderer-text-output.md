# Friction: shared renderer returns a plain-text body that no caller uses

- Date: 2026-09-13
- Spec: resend-emails / auth-emails slice (specs 02, 03, 05, 06) — found in VERIFY
- Description: `renderAuthEmail` in `src/lib/auth-emails.ts` returns `{ html, text }`, but both senders discard `text` and build their own spec-exact plain text. Two plain-text paths now coexist and only test 9 reads the renderer's `text`.
- Root cause: AGENT
- Suggested fix: When a plan interface conflicts with the spec, resolve the conflict in the code instead of keeping both paths. Either drop `text` from the renderer or give it a `text` template input, and record the choice in the work-log.
- Resolved: 2026-09-14 — `text` dropped from the renderer (PR #107 review, finding 4).
- Note: The SPEC side of this conflict is logged in `renderer-text-vs-spec-plain-text.md`. This signal covers the implementation choice to keep the unused output.
