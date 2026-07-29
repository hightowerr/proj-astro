# Spec 05: Migrate Hero Section to Atelier Light

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/hero-section.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace all Deep Ledger ghost tokens and raw Tailwind utilities with `--al-*` equivalents. Replace eyebrow pill with bare eyebrow motif. Correct Framer Motion to comply with marketing motion rules (0.5s ceiling, no springs). Update hero photo and dashboard mockup content to match v2 prototype. Replace coral CTA with navy gradient.

## Content from prototype

### Eyebrow
- **Before:** "For salons, stylists & barbers"
- **After:** "For service businesses that run on appointments"

### H1
"Stop losing money to no-shows"

### Body
~~"ShowUp scores every client, holds a deposit that matches their risk, and re-sells cancelled slots before the gap costs you anything."~~
**Implemented (user edit):** "ShowUp protects your income with smart client scoring, automated deposits, and instant slot recovery." — EVOLUTION: outcome-focused messaging.

### Hero photo
- **Before:** Dark background photo (unattributed)
- **After:** Blake Wisz / Unsplash — "A staff member working at a laptop on the reception counter of an open studio space"
- Photo credit line below hero: `Photo by Blake Wisz on Unsplash` (with links to photographer and Unsplash)

### Dashboard mockup header
- Date line: "Today · Feb 19"
- Sync badge: "Synced"
- Subtitle: "Your day at a glance"
- Week strip: M 17, T 18, W 19, T 20, F 21, S 22, S 23

### Dashboard mockup data (cross-vertical)
The mockup now shows mixed service types, not just salon:

| Time | Client | Service | Tier |
|------|--------|---------|------|
| 09:00 | Sarah M. | Balayage refresh | Top |
| 10:30 | Jordan K. | Boiler service | Neutral |
| 12:15 | Priya N. | EICR inspection | Top |
| 14:00 | Taylor R. | Mobile valet · full | Risk |

**Removed:** Emma L. / Blowout + toner / Neutral (5th row gone — now 4 appointments).

Stats bar: Booked **4/8** (was 6/8), Revenue **£462**, At risk **1**.

### CTA copy (Title Case)
- Primary: "Start Free Trial" (button)
- Secondary: "See How It Works" (link → `#how-it-works`)
- Trust badges: "14 days / Free trial" + "No card / To start"

## Token remapping

**Ghost tokens to replace:**
- `bg-bg-dark` (L74, L86, L87) → `--al-surface` or designer-specified
- `text-text-muted` (L110) → `--al-on-surface-variant`
- `bg-accent-coral` (L121) → navy gradient `bg-gradient-to-br from-[#001e40] to-[#003366]`
- `hover:bg-[#F09070]` (L121) → navy hover variant
- `focus-visible:ring-offset-bg-dark` (L122, L130) → `focus-visible:ring-offset-[var(--al-surface)]`

**Defined tokens to remap:**
- `text-text-light-muted` (L136) → `--al-on-surface-variant`
- `bg-primary/15`, `text-primary` (L96) → stays (shadcn `--color-primary` is already navy)

**Raw Tailwind utilities (phone mockup):**
- `bg-gray-50/100`, `text-gray-*/500/600/700/900` → `--al-surface-*`, `--al-on-surface-*`
- `border-gray-200` → `--al-outline-variant`
- `bg-teal-100/text-teal-700` → `--al-status-positive` tinted pill
- `bg-amber-100/text-amber-700` → `--al-status-caution` tinted pill
- `bg-rose-100/text-rose-700` → `--al-status-negative` tinted pill

## Eyebrow fix

L96–98: Replace tinted pill with bare eyebrow:
```
Before: rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold tracking-widest text-primary uppercase
After:  text-[10px] font-[800] tracking-[.2em] uppercase text-[var(--al-on-surface-variant)] opacity-55
```

## Motion corrections

- `itemVariants` duration 0.5s (L20) — compliant with marketing ceiling
- `containerVariants` staggerChildren 0.15 (L11) — compliant
- `whileHover={{ scale: 1.02 }}` (L117–132) — compliant, but must respect `useReducedMotion` (already imported, verify it's wired to hover)
- Custom ease `[0, 0, 0.2, 1]` (L21) — allowed per marketing exception (designer-chosen easing)

## Stock photo

Blake Wisz / Unsplash hero background — per ADR-0002. Add `aria-hidden="true"` if not already present. Include credit line with links.

## Acceptance criteria

- [ ] 0 ghost tokens remain
- [ ] 0 raw Tailwind palette classes (gray-*, teal-*, amber-*, rose-*)
- [ ] CTA uses navy gradient, not coral
- [ ] H1 text: "Stop losing money to no-shows"
- [ ] Body text: "ShowUp scores every client, holds a deposit that matches their risk, and re-sells cancelled slots before the gap costs you anything."
- [ ] Eyebrow text: "For service businesses that run on appointments"
- [ ] Eyebrow uses bare motif (10px/800/.2em/UPPER)
- [ ] Dashboard mockup header: "Today · Feb 19", "Synced" badge, "Your day at a glance"
- [ ] Dashboard mockup shows cross-vertical services (Balayage refresh, Boiler service, EICR inspection, Mobile valet · full)
- [ ] Dashboard stats: Booked 4/8, Revenue £462, At risk 1
- [ ] Photo credit line present with Unsplash attribution
- [ ] `useReducedMotion` wired to all `motion.*` hover animations
- [ ] Stock photo preserved with `aria-hidden="true"`
- [ ] `aria-label` added to section
