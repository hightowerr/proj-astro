# Homepage Redesign — Build Order

**Feature:** Homepage Redesign (D2: design system alignment + accessibility)
**Specs:** 14
**Phases:** 3 + verification
**A3 Report:** [a3-homepage-redesign.md](/mnt/d/Dropbox/Obsidian/second-brain/output/a3-homepage-redesign.md)
**ADR:** `docs/adr/0002-marketing-photography-override.md`

---

## Dependency Graph

```
Spec 01 (globals.css)
├── Spec 02 (site-header)
├── Spec 03 (site-footer)
├── Spec 04 (page.tsx — fixes nested <main>)
├── Spec 05 (hero-section)
├── Spec 06 (how-it-works)
├── Spec 07 (feature-section)
├── Spec 08 (features-carousel + ARIA tabs) ← also depends on Spec 10
├── Spec 09 (float-card)
├── Spec 10 (phone-mockup)
├── Spec 11 (pricing-section + ARIA toggle)
├── Spec 12 (faq-section + heading wrappers)
└── Spec 13 (cta-section)
        │
        └── ALL → Spec 14 (Playwright verification)
```

---

## Phase 1 — Foundation (1 spec, sequential)

Must complete before any component migration begins.

| Spec | File | What | Complexity |
|------|------|------|------------|
| 01 | `globals.css` | Remove 14 Deep Ledger tokens + add `prefers-reduced-motion` rule | Low |

**Landing page will visually break after this phase.** Expected — fixed by Phase 2.

---

## Phase 2 — Component Migration (12 specs, parallel)

All specs depend only on Spec 01. Specs 02–07, 09–13 are fully independent. Spec 08 shares the phone-mockup component with Spec 10 — coordinate but can run in parallel if aware of each other.

| Spec | File | What | ARIA fix | Motion fix | Icon swap | Complexity |
|------|------|------|----------|------------|-----------|------------|
| 02 | `site-header.tsx` | Remap `var(--color-*)` → `--al-*` | — (already excellent) | — (already correct) | `Menu`, `X` | Medium |
| 03 | `site-footer.tsx` | Remap `var(--color-*)` → `--al-*` | — | — | — | Low |
| 04 | `page.tsx` | Replace `bg-bg-dark`, fix nested `<main>` | **CRITICAL**: nested main | — | — | Low |
| 05 | `hero-section.tsx` | Ghost tokens + ~20 raw Tailwind + coral→navy CTA + eyebrow | Section label | Verify hover wired | — | Medium |
| 06 | `how-it-works.tsx` | Ghost tokens + eyebrow | Section label | — (compliant) | `BookOpen`, `RefreshCw`, `ShieldCheck` | Low |
| 07 | `feature-section.tsx` → DELETE, NEW `integration-bar.tsx` + `three-protections.tsx` | Replace 3 deep-dives with integration bar + consolidated summary | `aria-label` on new sections | — | `shield`, `payments`, `autorenew`, `calendar_month`, `sms` | **Medium** |
| 08 | `features-carousel.tsx` | Ghost tokens + ~40 raw Tailwind + eyebrow | **CRITICAL**: tab pattern | Spring→tween | `CalendarDays`, `Check`, `RefreshCw`, `ShieldAlert` | **High** |
| 09 | `float-card.tsx` | **DEPRECATE** — verify no consumers, then delete | — | — | — | Low |
| 10 | `phone-mockup.tsx` | 3 raw Tailwind grays | Decorative `aria-hidden` | — | — | Low |
| 11 | `pricing-section.tsx` | Ghost tokens + coral→navy CTA + eyebrow | **CRITICAL**: toggle ARIA | Add `useReducedMotion` | `Check` | Medium |
| 12 | `faq-section.tsx` | Ghost tokens + eyebrow | **MODERATE**: heading wrappers | Wire chevron to `reducedMotion` | `ChevronDown` | Medium |
| 13 | `cta-section.tsx` | Ghost tokens + ~15 raw Tailwind + coral→navy CTA + eyebrow | Section label | Wire hover to `reducedMotion` | `Check`, `CheckCircle` | Medium |

---

## Phase 3 — Verification (1 spec, sequential)

Gate spec. Nothing ships until this passes.

| Spec | File | What | Complexity |
|------|------|------|------------|
| 14 | N/A | Playwright re-audit against full D2 checklist | Medium |

---

## Critical Path

```
Spec 01 (globals.css)
  → Spec 08 (features-carousel — largest file, ARIA tabs, spring removal)
    → Spec 14 (Playwright verification)
```

**Bottleneck:** Spec 08 is the highest-complexity spec (430 lines, ~40 token remaps, ARIA tab pattern, spring→tween conversion). Everything else in Phase 2 is low-medium.

---

## Design Briefs

Changes requiring designer input before or during implementation:

| Area | Decision needed | Specs affected |
|------|----------------|----------------|
| **Surface colours** | Light/dark section palette using only `--al-*` tokens. Which sections get `--al-surface` vs `--al-surface-container` vs a navy band? | 04, 05, 06, 08, 11, 12, 13 |
| **CTA hover state** | Navy gradient hover variant to replace `#F09070` coral hover | 05, 11, 13 |
| **Phone mockup frame** | Navy frame colour to replace `gray-800/900` | 10 |
| **Stock photos** | Keep current 4 Unsplash images, replace with new lifestyle photos, or mix with product vignettes? (ADR-0002 allows all options) | 04, 05 |
| **Float card styling** | Surface/border treatment on light background (currently dark glass) | 09 |
| **Features carousel** | Tween easing and duration for slide transitions (replacing spring) | 08 |

---

## Document Updates Needed (do not apply yet)

For the loop contract:

| File | Update |
|------|--------|
| `docs/context/progress-tracker.md` | Add homepage redesign as active feature. Update on each phase completion. |
| `docs/context/ui-context.md` | §13 non-negotiables #10 and #12 already updated. After spec 14 passes: update §14 Design System Quality Assessment (token consistency score should increase). |
| `docs/context/roadmap.md` | Mark homepage redesign as RESOLVED with loop artifacts reference after spec 14 passes. |
| `wiki/pipeline/daily/` | Daily tracker entry for implementation days. |
| `wiki/pipeline/` | Update dashboard if applicable. |
