# Sooner Alert — Slices Document

## Slice Strategy

12 specs across 6 waves. Each wave contains specs that can run in parallel (no inter-dependencies within wave). Waves are sequential.

## Wave 1 — Foundation (1 spec)

| Slice | Spec | Title | Files |
|-------|------|-------|-------|
| 1a | 01 | Schema migration | `schema.ts`, `drizzle/XXXX_sooner_alerts.sql` |

**Strategy:** Single slice. Creates `soonerAlerts` table, `soonerAlertStatus` enum, `sooner_swap` appointment source, `priorityExpiresAt` on slotOpenings, `excludeCustomerId` on slotOpenings.

## Wave 2 — Core Logic + Leaf Nodes (4 specs, parallel)

| Slice | Spec | Title | Files |
|-------|------|-------|-------|
| 2a | 02 | Register/cancel API | `manage/[token]/sooner-alert/route.ts` (new), `queries/sooner-alerts.ts` (new) |
| 2b | 04 | Cancellation matching | `queries/sooner-alerts.ts`, `manage/[token]/cancel/route.ts`, `slot-recovery.ts` |
| 2c | 09 | Score exemption | `scoring.ts` |
| 2d | 12 | Dashboard + appointment detail | `appointments/[id]/page.tsx`, `dashboard/page.tsx`, `confirmation-status-badge.tsx`, `timeline-block.tsx` (new) |

**Strategy:** All 4 touch different primary files. 2a and 2b both write to `sooner-alerts.ts` (create/cancel vs matching query) — coordinate interface but logic is independent.

**Coordination note for 2a + 2b:** Both create functions in `queries/sooner-alerts.ts`. 2a writes `createSoonerAlert()`, `cancelSoonerAlert()`, `getActiveSoonerAlert()`. 2b writes `findMatchingSoonerAlert()`. No function overlap. Run sequentially in same file or merge after parallel implementation.

## Wave 3 — Priority + SMS + UI (3 specs, parallel)

| Slice | Spec | Title | Files |
|-------|------|-------|-------|
| 3a | 03 | Manage page UI | `manage/[token]/page.tsx`, `manage-booking-view.tsx` |
| 3b | 05 | Priority window + general loop guard | `slot-recovery.ts` |
| 3c | 06 | Sooner Alert SMS | `messages.ts`, `slot-recovery.ts` |

**Strategy:** 3a touches manage page only. 3b and 3c both touch `slot-recovery.ts` but at different points (eligibility filter vs offer creation). Run in parallel with coordination.

## Wave 4 — Accept + Expiry (2 specs, parallel)

| Slice | Spec | Title | Files |
|-------|------|-------|-------|
| 4a | 07 | Accept Sooner Alert (inbound SMS) | `twilio/inbound/route.ts`, `slot-recovery.ts`, `messages.ts` |
| 4b | 11 | Sooner Alert expiry | `jobs/expire-offers/route.ts`, `queries/sooner-alerts.ts` |

**Strategy:** No file overlap. 4a extends inbound SMS handler. 4b extends expiry cron.

## Wave 5 — Swap Execution (1 spec)

| Slice | Spec | Title | Files |
|-------|------|-------|-------|
| 5a | 08 | Sooner Swap execution | `sooner-swap.ts` (new), `stripe-refund.ts`, `google-calendar.ts` |

**Strategy:** New module. Reuses existing refund and calendar infrastructure.

## Wave 6 — Vacancy Guard (1 spec)

| Slice | Spec | Title | Files |
|-------|------|-------|-------|
| 6a | 10 | Vacancy guard | `sooner-swap.ts`, `slot-recovery.ts`, `schema.ts` |

**Strategy:** Extends swap execution to create vacancy slot opening with exclusion guard.

## Critical Path

```
01 (schema) → 04 (matching) → 06 (SMS) → 07 (accept) → 08 (swap execution) → 10 (vacancy guard)
```

6 sequential steps. The accept→swap→vacancy chain is the bottleneck.

## File Contention Map

| File | Waves touching it | Risk |
|------|------------------|------|
| `schema.ts` | 1, 6 | Low — wave 6 is additive (excludeCustomerId column). Wave 1 adds the table + enum + priorityExpiresAt. |
| `slot-recovery.ts` | 2b, 3b, 3c, 4a, 6a | High — 5 specs modify this file. Coordinate: 2b (matching call), 3b (eligibility filter), 3c (SMS call), 4a (accept flow), 6a (exclusion filter). |
| `queries/sooner-alerts.ts` | 2a, 2b, 4b | Medium — new file. 3 specs add functions. No overlap if functions are distinct. |
| `messages.ts` | 3c, 4a | Low — 3c adds offer template, 4a adds confirmation template. Different functions. |
| `manage-booking-view.tsx` | 3a | None — single spec. |
| `manage/[token]/cancel/route.ts` | 2b | None — single spec. |

## Acceptance Criteria Summary

| Wave | Specs | Total ACs |
|------|-------|-----------|
| 1 | 01 | 6 |
| 2 | 02, 04, 09, 12 | 7 + 5 + 5 + 12 = 29 |
| 3 | 03, 05, 06 | 15 + 5 + 7 = 27 |
| 4 | 07, 11 | 7 + 6 = 13 |
| 5 | 08 | 7 |
| 6 | 10 | 5 |
| **Total** | **12** | **87** |
