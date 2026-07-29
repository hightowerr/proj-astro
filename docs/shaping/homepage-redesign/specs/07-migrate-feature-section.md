# Spec 07: Replace Feature Deep-Dives with Integration Bar + Three Protections

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/feature-section.tsx` (DELETE), NEW: `src/components/landing/integration-bar.tsx`, `src/components/landing/three-protections.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

The v2 prototype replaces the 3 old `FeatureSection` instances (client reliability, slot recovery, deposits — each with stock photo + float cards) with two new components:

1. **Integration Bar** — slim trust strip between hero and how-it-works
2. **Three Protections** — consolidated summary replacing the 3 deep-dives

The old `feature-section.tsx` and `float-card.tsx` components are no longer used and can be deleted (verify no other consumers first).

## Integration Bar (NEW component)

Content from prototype:

- Label: "Works with"
- 3 items:
  - `calendar_month` icon → "Google Calendar" / "Two-way sync"
  - `payments` icon → "Stripe" / "PCI-compliant deposits"
  - `sms` icon → "SMS" / "Confirmations & offers"
- Trailing text: "Connected in one click during setup."
- Background: light surface, full-width

This is a static server component — no motion, no state, no icons beyond Material Symbols.

## Three Protections (NEW component)

Content from prototype:

- **Background:** Unsplash photo (Guilherme Petri — "A styling station with a mirror and product shelf"). Credit line: `Photo by Guilherme Petri on Unsplash` with links.
- **Eyebrow:** "Why it works" (bare motif)
- **H2:** "Three protections, working together"
- **Sub:** "Scoring, deposits, and recovery aren't separate tools — each one covers what the last can't."
- **3 items** (icon + title + description):
  1. `shield` → "Clients are scored" / "Reliability tiers built from 90-day no-show, cancellation, and deposit history."
  2. `payments` → "Deposits are held" / "Collected at booking via Stripe, sized to the client's tier, kept after your cutoff."
  3. `autorenew` → "Gaps are re-sold" / "Cancelled slots go out by SMS to your best available clients within 30 minutes."

Layout: left half is the photo, right half is the text content. Photo has `aria-hidden="true"`.

## Acceptance criteria

- [ ] Old `feature-section.tsx` deleted (after confirming no other consumers)
- [ ] `integration-bar.tsx` created with 3 integration items
- [ ] `three-protections.tsx` created with photo + 3 protection items
- [ ] All text matches prototype exactly
- [ ] Bare eyebrow motif on "Why it works"
- [ ] Photo credit line with Unsplash attribution
- [ ] `aria-label` added to both new sections
- [ ] 0 ghost tokens, 0 raw Tailwind palette classes
- [ ] Material Symbols Outlined used for all icons
