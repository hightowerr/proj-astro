# Spec 12: Migrate FAQ Section + Heading Wrappers

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed)
**Files:** `src/components/landing/faq-section.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

Replace ghost tokens, swap Lucide `ChevronDown` icon, fix MODERATE ARIA heading wrapper issue, wire existing `useReducedMotion` to chevron rotation. Update content to match v2 prototype.

## Content from prototype

### Section header
- **Eyebrow:** "FAQ"
- **H2:** "Common questions"
- **Lede:** "Everything you need to know about ShowUp."

### FAQ items (6 items, accordion — one open at a time)

| # | Question | Answer |
|---|----------|--------|
| 1 | What happens if a client no-shows? | ShowUp retains the deposit automatically and updates the client's reliability score. Two or more no-shows within 90 days flags them as a risk client, so you can decide whether to accept future bookings. |
| 2 | Can clients cancel and get a refund? | Cancelling before your cutoff triggers a full automatic refund — no awkward conversations. After the cutoff you keep the deposit. You set the cutoff when you configure your policy. |
| 3 | How long does it take to get started? | Set your availability, cancellation policy, and deposit amount — you can be live and taking bookings in minutes. |
| 4 | Is there a free trial? | Yes — 14 days, no credit card. Every feature is available during the trial, including client scoring, slot recovery, and Stripe deposits. |
| 5 | Can I cancel anytime? | ShowUp is month-to-month with no contracts. Cancel from your account settings at any time; your data is exported on request. |
| 6 | Which calendar and payment apps does it work with? | Google Calendar for scheduling, Stripe for deposits, and Twilio for SMS. Additional integrations are on the roadmap. |

## Token remapping

- `bg-bg-dark-secondary` (L43) → `--al-surface-container`
- `text-text-muted` (L50, L76, L90) → `--al-on-surface-variant`
- `text-text-light-muted` (L67) → `--al-on-surface-variant`
- `divide-white/10` (L53) → `divide-[var(--al-outline-variant)]`
- `text-white` (L49, L67) → `--al-on-surface`
- `bg-primary/15`, `text-primary` — stays (navy)

## Icon swap

| Lucide | Material Symbols Outlined |
|--------|--------------------------|
| `ChevronDown` | `expand_more` |

## ARIA heading wrappers (MODERATE)

Current: FAQ accordion buttons are direct children of the list. Not navigable via heading shortcuts.

Wrap each FAQ button in an `<h3>`:
```tsx
<h3>
  <button aria-expanded={isOpen} aria-controls={`faq-answer-${index}`}>
    {question}
    <Icon>expand_more</Icon>
  </button>
</h3>
```

Existing ARIA is good: `aria-expanded`, `aria-controls`, matching `id` on answer panel. Preserve all of it.

## Motion fix

Chevron rotation (L71–73): `animate={{ rotate: isOpen ? 180 : 0 }}` with `duration: 0.2` ignores the `reducedMotion` value already in scope at L36.

Fix:
```tsx
animate={reducedMotion ? undefined : { rotate: isOpen ? 180 : 0 }}
```

Accordion expand/collapse (L82–88): already uses `reducedMotion` for `initial` but the exit animation uses an empty object `{}` — verify this doesn't cause a flash.

## Eyebrow fix

L47–49: Replace tinted pill with bare eyebrow motif.

## Acceptance criteria

- [ ] 0 ghost tokens remain
- [ ] 0 Lucide imports
- [ ] Eyebrow: "FAQ"
- [ ] H2: "Common questions"
- [ ] Lede: "Everything you need to know about ShowUp."
- [ ] 6 FAQ items with exact Q&A text from prototype
- [ ] Accordion pattern: one item open at a time
- [ ] FAQ buttons wrapped in `<h3>` elements
- [ ] Existing `aria-expanded` / `aria-controls` preserved
- [ ] Chevron rotation respects `useReducedMotion`
- [ ] Bare eyebrow motif
- [ ] `aria-label` added to section (has `id="faq"` already)
