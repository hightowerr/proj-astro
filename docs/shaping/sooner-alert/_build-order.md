# Sooner Alert — Build Order

## Dependency Graph

```
01 (schema migration)                        — independent
├── 02 (register/cancel API)                 — depends on 01
│   └── 03 (manage page UI)                  — depends on 02
├── 04 (cancellation matching)               — depends on 01
│   ├── 05 (priority window)                 — depends on 04
│   │   └── 11 (expiry)                      — depends on 05
│   └── 06 (Sooner Alert SMS)                — depends on 04
│       └── 07 (accept Sooner Alert)         — depends on 06
│           └── 08 (Sooner Swap execution)   — depends on 07
│               └── 10 (vacancy guard)       — depends on 08
├── 09 (score exemption)                     — depends on 01
└── 12 (dashboard visibility)                — depends on 01
```

## Phased Build Order

### Phase 1 — Foundation (1 spec)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 01 | Schema migration (`soonerAlerts` + `priorityExpiresAt` + `excludeCustomerId`) | none | `schema.ts`, `drizzle/migrations/` |

### Phase 2 — Core Logic + Leaf Nodes (4 specs, all parallel)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 02 | Register/cancel Sooner Alert API | 01 | `manage/[token]/sooner-alert/route.ts`, `queries/sooner-alerts.ts` |
| 04 | Cancellation matching | 01 | `queries/sooner-alerts.ts`, `manage/[token]/cancel/route.ts`, `slot-recovery.ts` |
| 09 | Score exemption | 01 | `scoring.ts` |
| 12 | Dashboard + appointment detail | 01 | `appointments/[id]/page.tsx`, `dashboard/page.tsx` |

**Parallelism:** All 4 touch different files. 02 writes to `sooner-alerts.ts` (create/cancel), 04 writes to `sooner-alerts.ts` (matching query) — coordinate interface but logic is independent.

```
     ┌── 02 (register API)
     ├── 04 (cancellation matching)
01 ──┤
     ├── 09 (score exemption)
     └── 12 (dashboard)
```

### Phase 3 — Priority + SMS + UI (3 specs, all parallel)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 03 | Manage page UI (Sooner Alert toggle) | 02 | `manage/[token]/page.tsx`, `manage-booking-view.tsx` |
| 05 | Priority window + general loop guard | 04 | `schema.ts` (additive), `slot-recovery.ts` |
| 06 | Sooner Alert SMS | 04 | `messages.ts`, `slot-recovery.ts` |

**Parallelism:** 03 touches manage page only. 05 + 06 both touch `slot-recovery.ts` but at different points (eligibility filter vs offer creation) — can run in parallel with coordination.

```
02 → 03 (manage UI)
     ┌── 05 (priority window)
04 ──┤
     └── 06 (SMS)
```

### Phase 4 — Accept + Expiry (2 specs, parallel)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 07 | Accept Sooner Alert (inbound SMS) | 06 | `twilio/inbound/route.ts`, `slot-recovery.ts`, `messages.ts` |
| 11 | Sooner Alert expiry | 05 | `jobs/expire-offers/route.ts`, `queries/sooner-alerts.ts` |

**Parallelism:** 07 extends inbound SMS handler. 11 extends expiry cron. No file overlap.

```
06 → 07 (accept)
05 → 11 (expiry)
```

### Phase 5 — Swap Execution (1 spec)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 08 | Sooner Swap execution | 07 | `sooner-swap.ts` (new), `stripe-refund.ts`, `google-calendar.ts` |

### Phase 6 — Vacancy Guard (1 spec)

| Spec | Title | Depends on | Key files |
|------|-------|------------|-----------|
| 10 | Vacancy guard | 08 | `sooner-swap.ts`, `slot-recovery.ts`, `schema.ts` |

---

## Critical Path

```
01 (schema) → 04 (matching) → 06 (SMS) → 07 (accept) → 08 (swap execution) → 10 (vacancy guard)
```

**Longest sequential chain: 6 specs across 6 phases.**

Alternate chain (same depth): `01 → 04 → 05 → 11` is only 4 deep — the accept→swap→vacancy path is the bottleneck.

---

## Design Briefs

### Pages impacted

| Page | Component | What changes | Spec | Design |
|------|-----------|-------------|------|--------|
| `/manage/[token]` | `ManageBookingView` | "Get seen sooner" toggle section — 10 states (1A–1D, 2A–2C, 3A–3B, 4A–4B) | 03 | [`Manage Sooner Alert (standalone).html`](design/Manage%20Sooner%20Alert%20(standalone).html) (core 1A–1D) + [`(2).html`](design/Manage%20Sooner%20Alert%20(standalone)%20(2).html) (saving/error 2A–2C, cancelled/past 3A–3B, swap accepted 4A–4B) |
| `/app/appointments/[id]` | Appointment detail | "⚡ Sooner Swap" badge + timeline block (2 states) + new generic timeline component | 12 | [`Sooner Swap Visibility (standalone).html`](design/Sooner%20Swap%20Visibility%20(standalone).html) (core 1A–1B + dashboard) |
| `/app/appointments/[id]` (ledger) | Appointment list | Vacated row stays greyed with forward link (2 options) | 12 | [`Sooner Swap Visibility (standalone) (1).html`](design/Sooner%20Swap%20Visibility%20(standalone)%20(1).html) (ledger 2A–2B + timeline scope note) |
| `/app/dashboard` | Dashboard overview | Swap count pill in recovery card count line + optional row SWAP tags | 12 | [`Sooner Swap Visibility (standalone).html`](design/Sooner%20Swap%20Visibility%20(standalone).html) |
| SMS (no page) | Sooner Alert offer template | "X days earlier than your {date} booking. Reply YES to swap." | 06 | No (text only) |
| SMS (no page) | Swap confirmation template | "Swapped! You're now booked for {date}. Your {originalDate} booking cancelled." | 07 | No (text only) |

### Design files inventory

| File | Contents | Referenced by |
|------|----------|---------------|
| [`Manage Sooner Alert (standalone).html`](design/Manage%20Sooner%20Alert%20(standalone).html) | Core states 1A–1D with live toggle interaction | Spec 03 |
| [`Manage Sooner Alert (standalone) (1).html`](design/Manage%20Sooner%20Alert%20(standalone)%20(1).html) | Duplicate of main file (identical content) | — |
| [`Manage Sooner Alert (standalone) (2).html`](design/Manage%20Sooner%20Alert%20(standalone)%20(2).html) | Extended: saving/error (2A–2C), cancelled/past (3A–3B), swap accepted (4A–4B), plus core 1A–1D repeated | Spec 03 |
| [`Sooner Swap Visibility (standalone).html`](design/Sooner%20Swap%20Visibility%20(standalone).html) | Appointment detail (1A–1B), dashboard recovery card (with/without swaps) | Spec 12 |
| [`Sooner Swap Visibility (standalone) (1).html`](design/Sooner%20Swap%20Visibility%20(standalone)%20(1).html) | Ledger options (2A–2B), timeline scope note, plus core 1A–1B and dashboard repeated | Spec 12 |

### Design status: COMPLETE — REVIEWED

All required mockups delivered and reviewed against specs. Open questions resolved from prototypes:

- **Spec 03 OQ1 (error feedback) → Inline (2B).** App has no toast primitive; inline error under the switch clears on next toggle.
- **Spec 03 OQ2 (show offered time in matched state) → No.** Matched state points to texts; manage page stays read-only.
- **Spec 12 OQ1 (timeline block scope) → In scope for spec 12.** New generic component; Messages table untouched.
- **Spec 12 OQ2 (vacated in ledger) → Stays visible (2A).** Ledger is the audit surface; hiding cancellations undermines it.

---

## Document Updates Needed

> Do NOT apply yet — list for the loop contract.

### `docs/context/architecture-context.md`

**§5 Content Model — NEW row:**
Add `Sooner Alerts` row: `soonerAlerts` table, Dashboard + Manage page, Yes (customer self-service + system-driven matching).

**§6 State Machines — NEW: Sooner Alert lifecycle:**
```
active ──→ matched  (cancellation creates matching opening)
       ──→ expired  (original appointment passes without match)
       ──→ cancelled (customer cancels alert)

matched ──→ accepted (customer replies YES — triggers Sooner Swap)
        ──→ expired  (30-min priority window lapses)
```

**§7 Key Flows — NEW: Sooner Alert + Sooner Swap:**
```
### Sooner Alert

1. Top-tier customer registers alert from manage page (same event type, future booking)
2. When any cancellation creates a slot opening matching the alert's event type:
   a. System sets 30-minute priority window on the opening
   b. Sends priority SMS to alert holder
3. Alert holder replies YES → new appointment created (source: sooner_swap)
4. Original appointment auto-cancelled (sooner_swap_vacated — no score impact)
5. Refund on original deposit, new charge for earlier slot
6. Vacated slot enters general recovery (with customer exclusion guard)
```

**§10 Invariants — NEW (2):**
```
27. **Sooner Swap cancellations are score-neutral** — `sooner_swap_vacated` appointment events
    are excluded from the reliability scoring pipeline. A system-initiated cancellation must
    not penalise the customer. `src/lib/scoring.ts`.

28. **Vacancy guard excludes swap originator** — when a Sooner Swap vacates a slot,
    `excludeCustomerId` on the slot opening prevents offering the vacated slot back
    to the customer who just swapped out. `src/lib/slot-recovery.ts`.
```

**§4 Cron Schedule — UPDATE:**
Add Sooner Alert expiry to the `expire-offers` cron description (no new cron — extends existing job).

### `docs/context/progress-tracker.md`

After loop completion, add to **Completed** section.

### `docs/context/roadmap.md`

Add Sooner Alert to **Shaped — Customer Lifecycle** section with implementation summary.

### `CONTEXT.md` (project root)

Already contains Sooner Alert and Sooner Swap definitions — no changes needed.
