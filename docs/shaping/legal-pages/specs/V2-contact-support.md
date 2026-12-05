# Spec — V2 contact page and one support address

**Goal:** anyone who needs help reaches the one inbox the owner reads.
**Actors:** Visitor, Merchant. System.

## Main flow
1. Visitor opens `/contact` from the footer.
2. System shows the support email, what to write about, and the reply time.
3. A Merchant stuck on the processing page clicks "Contact support" and System opens an email to the same address.

## Alternative flows
- none: both surfaces are static.

## Acceptance criteria

| ID | Criterion | Verification |
|----|-----------|--------------|
| AC-LP-07 | Visitor sees support@showup.dev and the reply time on /contact. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-07"` |
| AC-LP-08 | Merchant sees a support link to support@showup.dev when payment confirmation is slow. |
| AC-LP-12 | Visitor following the contact page's privacy-rights link lands on that section's heading. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-12"` | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-08"` |
| AC-LP-09 | System source names no showup.app address. | `! grep -rn "showup\.app" src` |

## Non-goals
- A contact form: an email address is enough at this volume.
