# Deferred Connect Onboarding — Build Order

Source: Wayfinder map [#49](https://github.com/hightowerr/proj-astro/issues/49) (5 decisions, all closed).

---

## 1. Dependency Graph

```
01-prefill-enhancement ─────────────────────────────────── (standalone)

02-trigger-data-queries ──┬── 03-connect-card-visibility-gate ──┬── 04-data-driven-copy
                          │                                     ├── 05-appointments-banner-alignment
                          │                                     ├── 07-prompt-event-logging
                          │                                     └── 08-drip-alignment
                          │
06-prompt-events-schema ──┘── 07-prompt-event-logging
```

| Spec | Depends on |
|------|-----------|
| 01 — Prefill enhancement | — |
| 02 — Trigger data queries | — |
| 06 — Prompt events schema | — |
| 03 — Connect card visibility gate | 02 |
| 04 — Data-driven copy | 02, 03 |
| 05 — Appointments banner alignment | 03 |
| 07 — Prompt event logging | 03, 06 |
| 08 — Drip alignment | 03 |

---

## 2. Phased Build Order

### Phase 1 — Foundations (parallel, no dependencies)

| # | Spec | Files touched | Effort | Risk |
|---|------|--------------|--------|------|
| 01 | Prefill enhancement | `create-account/route.ts` | S | Zero |
| 02 | Trigger data queries | `dashboard/page.tsx`, query helpers | S | Zero |
| 06 | Prompt events schema | `schema.ts`, migration | S | Zero |

**Phase 1 exit:** Prefill live (KYC ~2 min). Dashboard has trigger data. Events table exists.

---

### Phase 2 — Trigger gate (depends on Phase 1)

| # | Spec | Files touched | Effort | Risk |
|---|------|--------------|--------|------|
| 03 | Connect card visibility gate | `connect-card.tsx`, `dashboard/page.tsx` (props) | M | Low |

**Phase 2 exit:** Dashboard Connect card hidden until no-show OR day 7. Nav dot still visible. Settings page unchanged.

---

### Phase 3 — Copy, logging, and alignment (parallel, depends on Phase 2)

| # | Spec | Files touched | Effort | Risk |
|---|------|--------------|--------|------|
| 04 | Data-driven copy | `connect-card.tsx` | S | Low |
| 05 | Appointments banner alignment | `appointments/page.tsx`, shared query helper | S | Low |
| 07 | Prompt event logging | `connect-card.tsx`, new API route | S | Low |
| 08 | Drip alignment | `onboarding-drips.ts` | S | Low |

**Phase 3 exit:** Feature complete. All UX aligned, events logging, drip updated.

---

## 3. Critical Path

```
02 Trigger data queries → 03 Visibility gate → 04 Data-driven copy
       (S)                      (M)                    (S)
```

3 specs deep. Prefill (#01) ships independently and can go to production in Phase 1 without waiting for anything else.

---

## 4. Design Briefs

| Page / Component | What changed | Prototype | Status |
|------------------|-------------|-----------|--------|
| **Dashboard** (all 3 ConnectCard states) | Gated/no-show/day-7 + TransferHeld toggle | [`Dashboard No Connect Card.dc (1).html`](<design/Dashboard No Connect Card.dc (1).html>) | ✅ v2 — 3-state toggle, section rhythm confirmed |
| **Dashboard Connect card** (copy variants) | Amber 3-line, navy 2-line, edge cases | [`Dashboard Connect Card Data Copy.dc.html`](design/Dashboard%20Connect%20Card%20Data%20Copy.dc.html) | ✅ Confirmed — all copy variants + 2 edge cases |
| **Appointments page** (no banner state) | Amber inline banner deferred until trigger | [`Appointments No Banner.dc.html`](design/Appointments%20No%20Banner.dc.html) | ✅ Confirmed — no layout shift |

**Design discoveries (v2 prototype):**
- **TransferHeldCard** — renders between ConnectCard and SummaryCards. Outside the deferred-connect mount (not changed by these specs), but slot position documented in spec 03.
- **Section rhythm** — dashboard uses `space-y-16` (64px) gaps. Confirmed in v2 prototype.
- **Table columns** — Attention Required and All Upcoming table columns in prototype are approximations; `attention-required-table.tsx` and `all-appointments-table.tsx` are outside the mount.

**Not impacted (no design needed):**
- Settings Stripe Connect page — unchanged
- Nav dot — unchanged (stays visible, owned by `app/layout.tsx`)
- Booking page — unchanged
- Onboarding drip email — copy only, no visual design

**Superseded prototypes:**
- `Dashboard No Connect Card.dc.html` — v1, replaced by `dc (1).html` (v2 adds day-7 state + TransferHeld toggle)

---

## 5. Document Updates Required

Do not apply yet — list for the loop contract.

| Document | Section | Update needed |
|----------|---------|---------------|
| `docs/context/architecture-context.md` | Key Flows — Connect Onboarding | Add trigger conditions (no-show OR day 7), document the visibility gate, add `connect_prompt_events` table to schema reference |
| `docs/context/architecture-context.md` | Cron Schedule | Note that `connect-reengagement` cron is NOT in vercel.json (bug from #51 audit) |
| `docs/context/architecture-context.md` | Non-Obvious Routes | Add `/api/connect-prompt-event` route |
| `docs/context/product-rules.md` | Connect Onboarding section | Add deferred prompting rules: trigger conditions, copy structure (endowment→loss), mental model rationale |
| `docs/context/product-rules.md` | Tripwires | Add 3 kill conditions from wayfinder #54 |
| `docs/context/progress-tracker.md` | Current Phase | Add `deferred-connect` as active feature |
| `docs/loops/feature-loop-contract.md` | Current Feature | Add `deferred-connect` as next wave (Wave 7) with 3 phases, 8 specs |

---

## Summary

| Metric | Value |
|--------|-------|
| Total specs | 8 |
| Phases | 3 |
| Critical path depth | 3 specs |
| Design briefs | 4 mockups needed |
| Doc updates | 7 sections across 4 files |
| Schema changes | 1 new table (no existing table changes) |
| Payment flow changes | 0 (invariant #16 preserved) |
| Risk | Low (soft nudge, no payment logic touched) |
