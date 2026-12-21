# V3 plan — consent points (#175)

**Implements:** specs/V3-consent-points.md. **Gate:** `shape:pending` until the owner approves.

| File | Change |
|------|--------|
| `src/components/auth/sign-up-form.tsx` | Under the submit button: the agreement line with `Link`s to `/terms` and `/privacy` (open in a new tab) |
| `src/components/legal/booking-privacy-notice.tsx` | `BookingPrivacyNotice({ shopName })`: the notice line with Privacy and Terms links (new tab) |
| `src/components/booking/booking-form.tsx` | Use the existing `shopName` prop; render the notice above both submit buttons (~:399 and ~:1508) |
| `tests/anchored/legal-pages.test.tsx` | AC-LP-10, AC-LP-11 |

## IMPLEMENT deviations (2026-12-05)

| # | Plan said | Code does | Why |
|---|-----------|-----------|-----|
| 1 | Notice above both submit buttons (~:399 and ~:1508) | Notice above "Confirm booking" only | The customer gives name, phone and email at the details step. The payment step's button collects card details inside Stripe's own form, after the details are already given |
