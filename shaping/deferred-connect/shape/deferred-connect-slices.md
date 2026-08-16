# Deferred Connect Onboarding — Slices

Source: `shaping/deferred-connect/BUILD-ORDER.md`

## Wave 1 — Foundations (parallel, no dependencies)

| Slice | Spec | Files | Effort |
|-------|------|-------|--------|
| 1a | 01 — Prefill enhancement | `create-account/route.ts` | S |
| 1b | 02 — Trigger data queries | `dashboard/page.tsx` | S |
| 1c | 06 — Prompt events schema | `schema.ts`, migration | S |

Exit: Prefill live. Dashboard has trigger data. Events table exists.

## Wave 2 — Trigger gate (depends on Wave 1)

| Slice | Spec | Files | Effort |
|-------|------|-------|--------|
| 2a | 03 — Connect card visibility gate | `connect-card.tsx`, `dashboard/page.tsx` | M |

Exit: Dashboard Connect card hidden until no-show OR day 7.

## Wave 3 — Copy, logging, alignment (parallel, depends on Wave 2)

| Slice | Spec | Files | Effort |
|-------|------|-------|--------|
| 3a | 04 — Data-driven copy | `connect-card.tsx` | S |
| 3b | 05 — Appointments banner alignment | `appointments/page.tsx` | S |
| 3c | 07 — Prompt event logging | `connect-card.tsx`, new API route | S |
| 3d | 08 — Drip alignment | `onboarding-drips.ts` | S |

Exit: Feature complete. All UX aligned, events logging, drip updated.

## Critical Path

```
02 Trigger data queries → 03 Visibility gate → 04 Data-driven copy
```

3 specs deep. Spec 01 ships independently.
