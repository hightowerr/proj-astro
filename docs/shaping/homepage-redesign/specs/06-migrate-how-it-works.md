# Spec 06: Migrate How It Works Section to Atelier Light

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/how-it-works.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace ghost tokens and Lucide icons. Replace eyebrow pill with bare motif. Motion is already compliant (0.5s duration with `useReducedMotion`).

## Token remapping

- `bg-bg-dark-secondary` (L45) → `--al-surface-container` or designer-specified
- `bg-bg-dark` (L68) → `--al-surface`
- `text-text-muted` (L53, L77) → `--al-on-surface-variant`
- `text-white` (L51, L76) → `--al-on-surface` (or keep if on dark navy band)
- `border-white/5` (L68) → `--al-outline-variant`
- `bg-primary/15`, `text-primary` — stays (already navy)

## Content from prototype

### Eyebrow
"How it works"

### H2
~~"From booking to protected revenue"~~
**Implemented:** "How ShowUp works" — SHORTCUT: generic heading. Prototype value-prop heading repurposed as lede.

### Lede
~~"Three steps, then it runs without you."~~
**Implemented:** "From booking to protected revenue - completely automated." — SHORTCUT: prototype lede not used.

### Steps

| # | Icon (Material Symbols) | H3 | Body |
|---|------------------------|-----|------|
| 01 | `event_upcoming` | Clients book and pay a deposit | Share your booking link. Clients pick a time, pay a deposit upfront, and get an instant SMS confirmation. |
| 02 | `shield` | ShowUp protects your schedule | Risk clients are flagged automatically. Late cancellations keep your deposit — your time is never given away free. |
| 03 | `autorenew` | Cancelled slots fill themselves | When someone cancels, the slot is offered to your best available clients. Your calendar stays full without you lifting a finger. |

## Icon swaps

| Lucide | Spec (prototype) | Implemented |
|--------|-----------------|-------------|
| `BookOpen` | `event_upcoming` | `menu_book` — SHORTCUT |
| `RefreshCw` | `shield` | `verified_user` — SHORTCUT |
| `ShieldCheck` | `autorenew` | `sync` — SHORTCUT |

**Note:** Implementation used original (incorrect) icon mappings. Spec corrected post-implementation. Icons not yet updated in code.

## Eyebrow fix

L48–50: Replace tinted pill with bare eyebrow motif.

## Motion

Already compliant: 0.5s duration, `useReducedMotion()` at L39, `whileInView` with `viewport: { once: true }`. No changes needed.

## Acceptance criteria

- [ ] 0 ghost tokens remain
- [ ] 0 Lucide imports
- [ ] Bare eyebrow motif
- [ ] Eyebrow text: "How it works"
- [ ] H2 text: "From booking to protected revenue"
- [ ] Lede text: "Three steps, then it runs without you."
- [ ] Step icons: `event_upcoming`, `shield`, `autorenew`
- [ ] Step titles and body text match prototype exactly
- [ ] `aria-label` added to section (has `id="how-it-works"` already)
- [ ] Motion unchanged (already compliant)
