# Spec — V3 consent points

**Goal:** a merchant sees the terms before creating an account, and a customer sees who handles their details before booking.
**Actors:** Merchant, Customer. System.

## Main flow
1. Merchant opens the register page.
2. System shows "By creating an account you agree to the Terms of Service and Privacy Policy", with both linked, under the create-account button.
3. Customer opens a shop's booking page and reaches a submit button.
4. System shows "Your booking is with {shop}. ShowUp handles your details for them", with Privacy and Terms links, above that button.

## Alternative flows
- none: both lines are static copy.

## Acceptance criteria

| ID | Criterion | Verification |
|----|-----------|--------------|
| AC-LP-10 | Merchant sees links to the terms and privacy policy under the create-account button. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-10"` |
| AC-LP-11 | Customer sees the shop named as the booking party, with privacy and terms links, before submitting. | `pnpm vitest run tests/anchored/legal-pages.test.tsx -t "AC-LP-11"` |

## Non-goals
- A required checkbox: D3 chose the passive line.
- Recording which terms version a merchant accepted: useful once terms change; not needed for launch.
