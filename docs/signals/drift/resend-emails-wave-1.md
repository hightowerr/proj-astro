# Drift: resend-emails — Wave 1

6 divergences. 4 evolution / 2 shortcuts. Ratio: 33% shortcuts. (D6 added 2026-09-14 from PR #107 review.)

---

## D1 — Handlers extracted to `src/lib/auth-emails.ts`

- Date: 2026-09-13
- Spec: 05-wire-password-reset.md, 06-wire-email-verification.md
- What diverged: Both specs place the `sendEmail()` call inline inside the `betterAuth()` config closures. The implementation delegates to two exported functions in a new module.
- Classification: EVOLUTION
- Why: Shape B, decided at SHAPE, applies the `extract-for-testability` pattern so the nine unit tests can import the senders directly.

## D2 — Senders build spec-exact plain text; renderer `text` unused

- Date: 2026-09-13
- Spec: shape/wave-1/auth-emails-plan.md (renderer signature) vs specs 02 and 03 (plain-text blocks)
- What diverged: The plan made `renderAuthEmail` return `{ html, text }`. Each sender builds its own plain text from the spec and discards the renderer's `text`.
- Classification: SHORTCUT
- Why: The agent kept both paths instead of resolving the plan-spec conflict in code, so a dead `text` builder remains.
- Resolved 2026-09-14 (PR #107 review): `renderAuthEmail` returns `string` (HTML only); the senders' spec-exact plain text is the single path.

## D3 — Named input interfaces

- Date: 2026-09-13
- Spec: shape/wave-1/auth-emails-plan.md
- What diverged: The plan used inline parameter types. The module exports `AuthEmailInput` and `RenderAuthEmailInput`.
- Classification: EVOLUTION
- Why: Named contracts follow code-standards ("use `interface` for object contracts") with no behaviour change.

## D4 — All builder inputs escaped

- Date: 2026-09-13
- Spec: shape/wave-1/auth-emails-plan.md
- What diverged: The plan escapes `firstName` and paragraphs only. The builder escapes heading, CTA label, expiry note, footer and footnote as well.
- Classification: EVOLUTION
- Why: The builder stays safe if a future caller passes user-derived text; output is unchanged for today's constants.
- Update 2026-09-14: `ctaUrl` — the one field the plan told the builder *not* to escape — is now escaped too (PR #107 review finding 2). Every `renderAuthEmail` input is attribute/entity-escaped.

## D5 — Spec 08 sender value invalid under env validation

- Date: 2026-09-13
- Spec: 08-production-env-config.md
- What diverged: The spec required `EMAIL_FROM_ADDRESS = ShowUp <noreply@showup.dev>`. `src/lib/env.ts` validates the variable with zod `.email()`, so only the bare address is valid. Preview already used the branded domain, not the sandbox sender.
- Classification: EVOLUTION
- Why: The verifier corrected the spec to the value the codebase accepts; the display-name change is now a separate Low issue.

## D6 — Reset send "throws so the user sees an error" never reached the user

- Date: 2026-09-14
- Spec: 05-wire-password-reset.md (summary, acceptance "On Resend failure the user sees an error"), shape R4
- What diverged: The spec required a user-visible error on send failure. The implementation threw from `sendPasswordResetEmail`, but better-auth 1.4.18 wraps `sendResetPassword` in `runInBackgroundOrAwait`, which catches the rejection and returns `200 { status: true }` unconditionally. The user always saw "check your inbox". VERIFY marked criterion 5 PASS by checking the proxy (the function throws), not the outcome.
- Classification: SHORTCUT
- Why: Neither IMPLEMENT nor VERIFY read the framework code path between the callback and the HTTP response. Resolution (PR #107 review): the throw is removed, the send is best-effort, and spec 05 / shape R4 / architecture §7 are corrected. A custom endpoint could surface the error but would reintroduce an enumeration side channel, so the requirement was dropped rather than rebuilt.

---

## Spec edits applied

- Specs 05 and 06: added a "Shape B" note pointing at `src/lib/auth-emails.ts` and the slice plan.
- Plan `auth-emails-plan.md`: noted that the renderer's `text` output is unused and marked for removal (tech debt).
- Spec 08: already corrected by the verifier on 2026-09-13.
- Spec 05 (2026-09-14): summary, code sample, tests and acceptance corrected; "Failure semantics" section added. Spec 06 line about reset keeping the throw corrected. Shape R4 and decision 3 corrected. Plan tests 4 / acceptance 5 corrected. Verify report row 5 marked INVALIDATED.

## Remaining unimplemented specs

None. Specs 01 and 08 are human checks (01 PASS, 08 env PASS, production smoke test pending in #106). Spec 09 is a decision record.

## Quality ratchet

2 of 6 divergences are shortcuts (33%). Below the 50% flag threshold.
