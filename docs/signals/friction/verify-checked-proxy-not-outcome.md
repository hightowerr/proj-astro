# Friction: VERIFY accepted "the function throws" as proof that "the user sees an error"

- Date: 2026-09-14
- Spec: resend-emails / spec 05 — found in PR #107 review, after the loop was marked COMPLETE
- Description: Spec 05's acceptance line was "On Resend failure the user sees an error, not a silent success". The plan translated it to "the reset send throws when `sendEmail` fails", the unit test asserted `rejects.toThrow`, and VERIFY marked it PASS. None of the three checked what better-auth does with a rejected `sendResetPassword`: `runInBackgroundOrAwait` (`create-context.mjs:185–195`) catches it, logs it, and `/request-password-reset` returns 200 regardless. The user-facing requirement was never met and the loop shipped a code comment asserting it was.
- Root cause: SPEC (the plan rewrote an outcome criterion as an implementation-detail criterion) and AGENT (VERIFY tested the rewritten criterion instead of the original)
- Suggested fix: When a slice plan restates a spec acceptance criterion, VERIFY must test the spec's wording, not the plan's. Where an outcome depends on framework behaviour between a callback and the response (better-auth hooks, Stripe/Polar webhooks, Next.js server actions), the plan must cite the framework file:line that carries the outcome through, or the criterion is unverified.
