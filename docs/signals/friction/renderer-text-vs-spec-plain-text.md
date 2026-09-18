# Friction: renderer plain text cannot match per-spec plain-text blocks

- Date: 2026-09-13
- Spec: resend-emails specs 02, 03 and the auth-emails slice plan
- Description: The plan made `renderAuthEmail` return `text`, but specs 02 and 03 define plain-text bodies that differ from the HTML paragraphs.
- Root cause: SPEC
- Suggested fix: Either drop `text` from a shared renderer or give each spec a `text` template field, so the plan and specs agree.
- Note: The slice built the spec-exact text in each sender and left the renderer's generic `text` unused.
