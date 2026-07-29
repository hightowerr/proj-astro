# Homepage Redesign — Shape Document

**Feature:** Homepage Redesign (D2: design system alignment + accessibility)
**Surface:** frontend
**Date:** 2026-07-28
**Build order:** [build-order.md](../build-order.md)
**Design prototype:** [ShowUp Homepage (2).html](../ShowUp%20Homepage%20(2).html)

---

## Requirements

Extracted from all 14 specs analyzed together. Each requirement maps to one or more specs.

| ID | Requirement | Specs | Priority |
|----|-------------|-------|----------|
| R0 | Remove all 14 Deep Ledger `--color-*` tokens from globals.css `@theme inline` block | 01 | CRITICAL |
| R1 | Add `prefers-reduced-motion: reduce` rule for the `float` keyframe | 01 | HIGH |
| R2 | Migrate site-header from `--color-*` to `--al-*` tokens; swap Lucide icons to Material Symbols | 02 | HIGH |
| R3 | Migrate site-footer from `--color-*` to `--al-*` tokens | 03 | HIGH |
| R4 | Fix nested `<main>` accessibility violation; restructure section assembly to v2 prototype order | 04 | CRITICAL |
| R5 | Migrate hero-section: ghost tokens, content updates (cross-vertical mockup), stock photo, navy CTA | 05 | HIGH |
| R6 | Migrate how-it-works: ghost tokens, Lucide swap, bare eyebrow | 06 | MEDIUM |
| R7 | Replace 3 feature deep-dives with integration-bar + three-protections (2 new components) | 07 | HIGH |
| R8 | Migrate features-carousel: ghost tokens, ARIA tab pattern, spring-to-tween, content updates | 08 | CRITICAL |
| R9 | Deprecate float-card (verify no consumers, then delete) | 09 | LOW |
| R10 | Migrate phone-mockup: raw gray palette, decorative ARIA attributes | 10 | MEDIUM |
| R11 | Migrate pricing-section: ghost tokens, ARIA toggle, useReducedMotion, GBP currency, PCI statement | 11 | HIGH |
| R12 | Migrate FAQ section: ghost tokens, heading wrappers, chevron motion fix | 12 | MEDIUM |
| R13 | Migrate CTA section: ghost tokens, navy CTA, hover motion fix | 13 | MEDIUM |
| R14 | Playwright verification audit against full D2 checklist (gate spec) | 14 | CRITICAL |

---

## Shape A — Systematic Foundation-First Migration (selected)

One shape evaluated. This is a systematic migration, not a redesign with multiple viable approaches.

### Approach

1. Remove the Deep Ledger token source (globals.css) first. The landing page breaks intentionally.
2. Migrate all 12 components in parallel. Each component is a self-contained file with no cross-dependencies.
3. Verify the complete landing page via Playwright audit.

### Why this is the only viable shape

- **No alternative foundation order.** Tokens must go first. Removing them per-component would leave inconsistent states.
- **No alternative component order.** All 12 components depend only on spec 01. No inter-component dependencies exist (except the soft spec 08/10 coordination on phone-mockup).
- **No alternative verification approach.** The D2 checklist is comprehensive and Playwright is the established tool.

### Fit check

All 14 requirements map cleanly to Shape A. No conflicts with architecture-context.md. The `foundation-first-slicing` pattern (docs/signals/patterns/) applies directly.

---

## Signals consulted

| Signal | Type | Relevance |
|--------|------|-----------|
| `dual-design-system-coexistence` | friction | This feature resolves it. After spec 01 removes `--color-*` tokens, the dual system is gone. |
| `agent-skips-visual-polish` | friction | Mitigated by detailed specs with concrete token mappings per line number. |
| `foundation-first-slicing` | pattern | Applied: wave 1 is the foundation (spec 01), wave 2 is all components. |
| `single-file-sweep` | pattern | Each spec targets a single file (except spec 07 which creates 2 new files and deletes 1). |

---

## Spikes

No spikes needed. All technical unknowns are resolved:

1. **Token blast radius** — Already audited in current-issues.md: 22 `--color-*` occurrences across exactly 2 files (site-header.tsx, site-footer.tsx). Zero in `src/app/`.
2. **Framer Motion spring removal** — Spec 08 details the exact spring config (`stiffness: 300, damping: 30`) and its tween replacement (`duration: 0.3, ease: "easeInOut"`).
3. **Stock photo delivery** — ADR-0002 authorizes marketing photography. Unsplash URLs used directly in `<img>` tags with attribution.
4. **Float-card consumers** — Spec 09 requires a grep verification. Low risk: only feature-section.tsx imported it, and that file is deleted by spec 07.

---

## Architecture context updates (apply in RETRO)

| File | Update |
|------|--------|
| `docs/context/progress-tracker.md` | Add homepage redesign as active feature. Update on each wave completion. |
| `docs/context/ui-context.md` | After spec 14 passes: update Design System Quality Assessment (token consistency score increases from 2). |
| `docs/context/current-issues.md` | Mark "Deep Ledger @theme inline block" as RESOLVED. |
