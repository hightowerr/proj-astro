# Friction: bundled Claude Design exports are not readable as markup

- Date: 2026-09-13
- Spec: resend-emails specs 02, 03 (design prototypes as source of truth)
- Description: The `design/*.html` prototypes are ~230 KB JS bundles, so an agent cannot read the layout without rendering or scripting.
- Root cause: SPEC
- Suggested fix: When a prototype is a bundled export, name a readable markup reference in the plan (here: the Polar billing email in `auth.ts`).
- Note: The plan did name the billing email for styles, which resolved it. Make that a standing rule for bundled prototypes.
