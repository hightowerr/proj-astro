# Spec 08: Migrate Features Carousel + ARIA Tab Pattern

**Status:** Not started
**Dependencies:** Spec 01 (Deep Ledger tokens removed), Spec 10 (phone-mockup migrated first — shared dependency)
**Files:** `src/components/landing/features-carousel.tsx`
**Design prototype:** [`ShowUp Homepage (2).html`](../ShowUp%20Homepage%20(2).html)

## What

The largest and most complex landing component (430 lines). Replace ghost tokens, remap ~40 raw Tailwind utilities in phone mockup screens, swap Lucide icons, fix CRITICAL ARIA tab pattern, correct Framer Motion spring physics.

## Content from prototype

### Section header
- **Eyebrow:** "Product features"
- **H2:** "Everything you need to run a full calendar"

### Tab count: 4 (was 3)
Tabs: "No-show protection", "Deposits", "Slot recovery", "Calendar"

---

### Tab 1: No-show protection

- **Kicker:** "No-show protection"
- **H3:** "Stop no-shows before they cost you"
- **Body:** "ShowUp flags high-risk clients automatically from their booking history. Deposits are collected upfront, so a no-show never means lost revenue."
- **Checklist:**
  - ✓ "New clients start Neutral until they build history" (NEW — sets day-1 expectations)
  - ✓ "Risk tier assigned from 90-day history"
  - ✓ "Deposit held on cancellation after cutoff"

**Risk monitor mockup:**
- Title: "Risk monitor" / Badge: "90-day history" (was "92% confidence")
- Jordan K. / Next booking · Thu 2:30 PM / Risk
- Late cancellations: 2 / 90d
- No-shows: 1 / 90d
- Avg. arrival delay: 14 min
- Recommended policy: "30% deposit + 24h cutoff"
- "Applied once a client has booking history" (was "Auto-applies to future bookings")
- 4-week risk trend: W1–W4
- "1 high-risk client today"

---

### Tab 2: Deposits

- **Kicker:** "Deposits"
- **H3:** ~~"Get paid before they ever show"~~ **Implemented:** "Get paid before they even show up" — EVOLUTION: more conversational.
- **Body:** "Deposits are collected at booking time via Stripe and scaled to the client's tier. A no-show can't cost you — you've already been paid."
- **Checklist:**
  - ✓ "Deposit scales with the client's reliability tier"
  - ✓ "Automatic refunds inside your cancellation window"
  - ✓ "Every payment reconciled in the outcome ledger"

**Ledger mockup:**
- Title: "The ledger" / Badge: "Reconciled"
- Today's deposits / 5 appointments → £58.50
- Sarah M. · Settled → £15.00
- Taylor R. · Voided → £22.50
- Priya N. · Settled → £12.00
- Refund policy: "Full refund before 24h cutoff" / "Issued automatically via Stripe"
- Deposits collected · 4 weeks: W1 W2 W3 W4
- "No-shows can't cost you"

---

### Tab 3: Slot recovery

- **Kicker:** "Slot recovery"
- **H3:** "Fill cancelled slots in minutes"
- **Body:** "Cancelled bookings trigger automatic SMS offers to fill the gap — top-tier clients get first refusal, then neutral, then risk."
- **Checklist:**
  - ✓ "SMS offers sent the moment a slot opens"
  - ✓ "Priority order by reliability tier"
  - ✓ "Cooldowns prevent re-offering to the same client"

**Slot recovery mockup:**
- Title: "Slot recovery" / Badge: "Active"
- Fri 2:00 PM / Boiler service · £45 → Offered
- Offered to: 1 of 3
- Status: Awaiting
- Expires: 30 min
- Next in queue: "Nadia R. · Neutral" / "Offered if Sarah doesn't reply"
- Slots recovered · 4 weeks: W1 W2 W3 W4
- "Top-tier clients get priority"

---

### Tab 4: Calendar

- **Kicker:** "Calendar"
- **H3:** "Your schedule, always full"
- **Body:** "Today's appointments at a glance, with booked, available, and held time all legible in one column. Syncs with Google Calendar in one click."
- **Checklist:**
  - ✓ "Week view with utilisation at a glance"
  - ✓ "Google Calendar two-way sync"
  - ✓ "Block time off without touching your booking link"

**Calendar mockup:**
- Title: "Week calendar" / Badge: "83% utilised"
- Wednesday 19 / 6 booked · 2 open → Today
- 09:00 · Patricia → Booked
- 10:30 · Open → —
- 14:30 · Waitlist → Held
- Openings to recover: "13:00 · Colour cancellation" / "17:30 · Nail refill cancellation"
- Utilisation · Mon–Thu: M T W T
- "2 cancellation windows detected"

## Token remapping

**Ghost tokens:**
- `bg-bg-dark-secondary` (L356, L374) → `--al-surface-container`
- `text-text-muted` (L374, L409, L414) → `--al-on-surface-variant`

**Defined tokens:**
- `bg-primary/15`, `text-primary` — stays (navy)
- `bg-primary`, `bg-white/10`, `border-white/10` → remap to `--al-*`

**Raw Tailwind utilities (phone mockup screens):**
All gray-*/teal-*/amber-*/rose-* classes in the 4 slide screens:
- `bg-gray-50/100` → `--al-surface-container-*`
- `text-gray-*/500/600/700/800/900` → `--al-on-surface-*`
- `border-gray-200` → `--al-outline-variant`
- `bg-teal-100/text-teal-700` → `--al-status-positive` pill
- `bg-rose-100/200/text-rose-700` → `--al-status-negative` pill
- `bg-amber-50/text-amber-600/700` → `--al-status-caution` pill

## Icon swaps

| Lucide | Material Symbols Outlined |
|--------|--------------------------|
| `CalendarDays` | `calendar_month` |
| `Check` | `check` |
| `RefreshCw` | `sync` |
| `ShieldAlert` | `shield` (fill 0) |

## ARIA tab pattern (CRITICAL)

Current: plain `<button>` elements for tab switching. No tab semantics.

Add:
- `role="tablist"` on the tab container (L367)
- `role="tab"` on each tab button (L369)
- `aria-selected={activeIndex === index}` on each tab
- `aria-controls="features-tabpanel"` on each tab
- `id={`features-tab-${index}`}` on each tab
- `role="tabpanel"` on the carousel content area
- `id="features-tabpanel"` on the panel
- `aria-labelledby={`features-tab-${activeIndex}`}` on the panel

## Eyebrow fixes

- L359–361: Replace tinted pill with bare eyebrow motif
- L405–407: Per-slide kicker — replace `text-xs font-semibold tracking-widest text-primary uppercase` with bare eyebrow (10px/800/.2em)

## Motion corrections

- **Spring physics must go:** `{ type: "spring", stiffness: 300, damping: 30 }` (L397) → `{ duration: 0.3, ease: "easeInOut" }` (or designer-chosen easing, max 0.5s)
- Drag gesture (`drag="x"`, L398–401): keep as interaction, but ensure exit animation uses tween not spring
- `slideVariants` x: 300/-300 (L308–312): fine, but transition must be tween
- `AnimatePresence mode="wait"` (L389): fine
- `useReducedMotion` already used (L333): verify `reducedMotionVariants` (L314–318) are properly applied

## Acceptance criteria

- [ ] 0 ghost tokens remain
- [ ] 0 raw Tailwind palette classes in phone mockup screens
- [ ] 0 Lucide imports
- [ ] Eyebrow: "Product features", H2: "Everything you need to run a full calendar"
- [ ] 4 tabs rendered: "No-show protection", "Deposits", "Slot recovery", "Calendar"
- [ ] Tab 1: H3, body, checklist, and risk monitor mockup match prototype
- [ ] Tab 2: H3 "Get paid before they ever show", body, checklist, ledger mockup match prototype
- [ ] Tab 3: H3 "Fill cancelled slots in minutes", body, checklist, slot recovery mockup match prototype
- [ ] Tab 4: H3 "Your schedule, always full", body, checklist, calendar mockup match prototype
- [ ] No-show protection checklist includes "New clients start Neutral until they build history"
- [ ] Risk monitor badge reads "90-day history" (not "92% confidence")
- [ ] Policy text reads "Applied once a client has booking history"
- [ ] `role="tablist"` / `role="tab"` / `role="tabpanel"` present
- [ ] `aria-selected` updates on tab change
- [ ] Spring physics replaced with tween (max 0.5s)
- [ ] `useReducedMotion` wired to all animations
- [ ] Bare eyebrow motif on kickers
- [ ] `aria-label` added to section
