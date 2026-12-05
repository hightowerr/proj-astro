# V3 plan — upgrade during the trial (#167)

**Implements:** UC-10 flow 1a. **Shape:** A. **Depends on:** V1. **Parallel with:** V2.
**Gate:** the loop contract reads `shape:pending`. Do not implement before it reads `shape:approved`.

## Decisions carried in

| # | Decision | Answer (owner, 2026-12-02) |
|---|----------|----------------------------|
| D2 | Early subscriber | Charge at checkout, so the copy must say the charge is immediate |
| D5 | Upgrade link | Ships in this wave |

## Files to modify

| File | Change |
|------|--------|
| `src/app/app/dashboard/page.tsx` | While the shop is `trialing` and the trial has not ended, show an "Upgrade" link to `/app/billing/subscribe` beside the trial indicator |
| `src/app/app/billing/subscribe/page.tsx` | Add a third copy variant for a shop in an active trial: heading "Subscribe to ShowUp Pro", body states that the card is charged today and the trial ends now. Keep VARIANT_A for an ended trial and VARIANT_B for a returning subscriber |
| `docs/context/anchored-criteria.md` | AC-103 and AC-104 rows |

## Files to create

| File | Content |
|------|---------|
| `tests/anchored/uc-10-subscription-ui.test.tsx` | AC-103 and AC-104, rendered with Testing Library, asserting visible text |

## Note

V3 and V4 both edit `subscribe/page.tsx`. V3 changes the copy only. V4 changes the heal block only.

## IMPLEMENT deviations (2026-12-03)

Structural only. No behaviour deviation.

| # | Plan said | Code does | Why |
|---|-----------|-----------|-----|
| 1 | Upgrade link "beside the trial indicator" | New `TrialUpgradeLink` in the dashboard header: "Free trial: N days left · Upgrade to ShowUp Pro" | The dashboard had no visible trial indicator; `trialDay` only gates the Connect card |
| 2 | AC-103 on the dashboard | AC-103 renders `TrialUpgradeLink` and tests `trialDaysLeft`; the dashboard renders the link only for a `trialing` shop with days left | Rendering the whole dashboard needs a dozen DB queries. VERIFY should judge whether this coverage is enough |

## IMPLEMENT gates (2026-12-03)

- AC-103 and AC-104 pass. `pnpm check` 0 errors, 2 pre-existing warnings.
