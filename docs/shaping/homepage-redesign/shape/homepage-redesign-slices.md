# Homepage Redesign — Slices Document

**Feature:** Homepage Redesign (D2)
**Shape:** A — Systematic Foundation-First Migration
**Total slices:** 13 implementation slices + 1 verification (Phase 3)
**Waves:** 2 implementation waves

---

## Wave 1 — Foundation (1 slice, sequential)

Must complete before any component migration begins.

| Slice | Spec | File | What | Complexity |
|-------|------|------|------|------------|
| 1-1 | 01 | `globals.css` | Remove 14 Deep Ledger tokens + add `prefers-reduced-motion` rule | Low |

**Exit condition:** `pnpm check` passes. Zero `--color-*` tokens in globals.css. Landing page breaks (expected).

---

## Wave 2 — Component Migration (12 slices, all parallel)

All slices depend only on wave 1. Zero inter-dependencies within this wave.

| Slice | Spec | File(s) | What | Complexity |
|-------|------|---------|------|------------|
| 2-1 | 02 | `site-header.tsx` | Token remap (17 refs) + Lucide swap (Menu, X) | Medium |
| 2-2 | 03 | `site-footer.tsx` | Token remap (5 refs) + footer links update | Low |
| 2-3 | 04 | `page.tsx` | Fix nested `<main>` + restructure sections + wire new components | Low |
| 2-4 | 05 | `hero-section.tsx` | Ghost tokens + content overhaul + stock photo + navy CTA | Medium |
| 2-5 | 06 | `how-it-works.tsx` | Ghost tokens + Lucide swap + bare eyebrow | Low |
| 2-6 | 07 | `feature-section.tsx` (DELETE) + NEW `integration-bar.tsx` + `three-protections.tsx` | Replace 3 deep-dives with 2 new components | Medium |
| 2-7 | 08 | `features-carousel.tsx` | Ghost tokens + ARIA tabs + spring-to-tween + content updates | **High** |
| 2-8 | 09 | `float-card.tsx` | Verify no consumers, then delete | Low |
| 2-9 | 10 | `phone-mockup.tsx` | Gray palette remap + decorative ARIA | Low |
| 2-10 | 11 | `pricing-section.tsx` | Ghost tokens + ARIA toggle + useReducedMotion + GBP + PCI | Medium |
| 2-11 | 12 | `faq-section.tsx` | Ghost tokens + heading wrappers + chevron motion | Medium |
| 2-12 | 13 | `cta-section.tsx` | Ghost tokens + navy CTA + hover motion | Medium |

**Coordination note:** Slice 2-7 (features-carousel) and slice 2-9 (phone-mockup) share the phone-mockup component. Both can run in parallel if agents are aware that phone-mockup.tsx is touched by slice 2-9.

**Exit condition per slice:** `pnpm check` passes after each slice completes.

---

## Verification (Phase 3 — separate session)

Spec 14 maps to the loop's Phase 3 (VERIFY). Run by a separate agent in a fresh session.

---

## Critical path

```
Wave 1: Spec 01 (globals.css foundation)
  -> Wave 2: Spec 08 (features-carousel — highest complexity, 430 lines, ARIA tabs, spring removal)
    -> Phase 3: Spec 14 (Playwright verification)
```

Bottleneck: Spec 08 is the highest-risk slice. All other wave 2 slices are low-medium complexity.

---

## Dependency graph

```
Spec 01 (globals.css)
├── Spec 02 (site-header)
├── Spec 03 (site-footer)
├── Spec 04 (page.tsx) ← also needs Specs 07's new components
├── Spec 05 (hero-section)
├── Spec 06 (how-it-works)
├── Spec 07 (feature-section → integration-bar + three-protections)
├── Spec 08 (features-carousel)
├── Spec 09 (float-card) ← verify after Spec 07 deletes feature-section
├── Spec 10 (phone-mockup)
├── Spec 11 (pricing-section)
├── Spec 12 (faq-section)
└── Spec 13 (cta-section)
        │
        └── ALL → Spec 14 (Playwright verification — Phase 3)
```

**Implementation order within wave 2:**
- Slice 2-6 (spec 07: new components) should complete before slice 2-3 (spec 04: page.tsx wiring).
- Slice 2-8 (spec 09: float-card deletion) should run after slice 2-6 confirms feature-section.tsx is deleted.
- All other slices are fully independent.
