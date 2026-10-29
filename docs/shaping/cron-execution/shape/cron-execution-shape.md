# Cron Execution — Shaping

**Feature:** cron-execution. **Issue:** #118. **Date:** 2026-10-18.
**Rigor:** spec-anchored. **Reason:** the slice rewrites route authorization (auth), and it switches on jobs
that write payment state and reopen availability. Both are spec-anchored domains in the Project Profile.
**Surface:** backend. **Spike:** [spike-first-run-blast-radius.md](./spike-first-run-blast-radius.md).
**Status:** shaped. D1 and D2 answered 2026-10-18. Awaiting `shape:approved`. Not approved.

---

## Frame

### Source

> Cron jobs never execute in production. Vercel invokes a cron path with a `GET` request. Every route under
> `src/app/api/jobs/` exports `POST` only and reads a custom `x-cron-secret` header, so each scheduled
> invocation returns 405 and the job body never runs. (#118, filed 2026-10-15)

### Problem

- No reminder has ever sent. Reminders are the product's no-show promise.
- No appointment outcome has ever resolved, so customer scores and tiers rest on nothing.
- No unconfirmed appointment has ever expired, and no offer has ever expired.
- Two further job routes carry a cron guard but reach no schedule and no caller.
- The defect rests on a written assumption that nobody checked against a real invocation.

### Outcome

- Vercel's scheduler executes every job on its schedule.
- A manual run still works, so the existing runbook and tests keep their value.
- Switching the jobs on does not refund or cancel a stale booking.

---

## Requirements

| ID | Requirement | Status |
|----|-------------|--------|
| R0 | Vercel's scheduler executes every scheduled job. | Core goal |
| R1 | An operator runs a single named job by hand. | Must-have |
| R2 | Only a caller holding `CRON_SECRET` executes a job. | Must-have |
| R3 | The first execution does not act on rows that predate activation. | Must-have |
| R4 | A job stays safe to run twice and safe to miss. | Must-have |
| R5 | The two unscheduled jobs reach a schedule, or leave the codebase. | Must-have |
| R6 | The change alters no job's own work, only how a job is reached. | Must-have |
| R7 | A newly added job cannot repeat this defect. | Must-have |
| R8 | An operator sees that a job ran and what it changed. | Nice-to-have |

**Notes on R3:** the spike found that `resolve-outcomes` and `expire-confirmations` scan all history. Both
change money or bookings. R3 exists because of that finding, not as a general precaution.

**Notes on R4:** every job already takes a Postgres advisory lock, and Vercel never retries a failed
invocation. R4 therefore holds today and must survive the change.

**Notes on R8:** the project has no error tracking. R8 stays a nice-to-have here and belongs to the
monitoring gate, not to this slice.

---

## CURRENT

| Part | Mechanism |
|------|-----------|
| CURRENT1 | Each route under `src/app/api/jobs/` exports `POST` only. |
| CURRENT2 | Each route reads `x-cron-secret` and compares it to `process.env.CRON_SECRET`. |
| CURRENT3 | Each route takes a Postgres advisory lock under its own `LOCK_ID`, then does its work. |
| CURRENT4 | `vercel.json` schedules nine paths. Vercel requests each with `GET`. |
| CURRENT5 | `offer-loop` is reached in process by `slot-recovery.ts:220` and `sooner-swap.ts:138`. |

Vercel's request meets no `GET` export, so the platform receives 405 and the body never runs.

---

## Shapes

### A: Add a GET export to each route

| Part | Mechanism | Flag |
|------|-----------|:----:|
| A1 | In each of the 11 routes, add a `GET` export that repeats the existing secret check inline. | |
| A2 | Accept `Authorization: Bearer ${CRON_SECRET}` in that check, beside `x-cron-secret`. | |
| A3 | Add the two unscheduled paths to `vercel.json`. | |

### B: Shared auth helper, per-route method exports

| Part | Mechanism | Flag |
|------|-----------|:----:|
| B1 | New `src/lib/cron-auth.ts` exports `authorizeCronRequest(req)`, which accepts either transport. | |
| B2 | Each route lifts its body into a local handler, then exports `GET` and `POST` through it. | |
| B3 | Add the two unscheduled paths to `vercel.json`. | |

### C: Shared route factory

| Part | Mechanism | Flag |
|------|-----------|:----:|
| **C1** | **Transport** | |
| C1.1 | New `src/lib/cron-route.ts` exports `defineCronRoute(handler)`. | |
| C1.2 | `defineCronRoute` returns `{ GET, POST }`, both of which authorize and then call `handler`. | |
| C1.3 | Authorization accepts `Authorization: Bearer ${CRON_SECRET}` or `x-cron-secret`. | |
| C1.4 | Each route replaces its `export async function POST` with `export const { GET, POST } = defineCronRoute(...)`. The body moves into the handler unchanged. | |
| **C2** | **Schedule** | |
| C2.1 | Add `connect-reengagement` and `expire-pending-recoveries` to `vercel.json`. | |
| **C3** | **Activation floor** (alternatives below) | ⚠️ |
| C3 | Stop `resolve-outcomes` and `expire-confirmations` from acting on pre-activation rows. | ⚠️ |

---

## Fit Check

| Req | Requirement | Status | A | B | C |
|-----|-------------|--------|---|---|---|
| R0 | Vercel's scheduler executes every scheduled job. | Core goal | ✅ | ✅ | ✅ |
| R1 | An operator runs a single named job by hand. | Must-have | ✅ | ✅ | ✅ |
| R2 | Only a caller holding `CRON_SECRET` executes a job. | Must-have | ✅ | ✅ | ✅ |
| R3 | The first execution does not act on rows that predate activation. | Must-have | ❌ | ❌ | ❌ |
| R4 | A job stays safe to run twice and safe to miss. | Must-have | ✅ | ✅ | ✅ |
| R5 | The two unscheduled jobs reach a schedule, or leave the codebase. | Must-have | ✅ | ✅ | ✅ |
| R6 | The change alters no job's own work, only how a job is reached. | Must-have | ✅ | ✅ | ✅ |
| R7 | A newly added job cannot repeat this defect. | Must-have | ❌ | ❌ | ✅ |
| R8 | An operator sees that a job ran and what it changed. | Nice-to-have | ❌ | ❌ | ❌ |

**Notes:**

- A fails R7: the secret check lives in 11 copies, so the next job copies whichever copy it finds.
- B fails R7: the check is shared, but each route still wires its own methods, so a new job can export `POST` alone and look correct.
- C passes R7: a route that uses the factory cannot omit `GET`.
- All three fail R3 while C3 carries a flag. Decision D1 resolves it.
- All three fail R8. The monitoring gate owns that requirement.

---

## C3: Activation floor — alternatives

| Req | Requirement | Status | C3-A | C3-B | C3-C | C3-D |
|-----|-------------|--------|------|------|------|------|
| R3 | The first execution does not act on rows that predate activation. | Must-have | ✅ | ❌ | ✅ | ✅ |
| R6 | The change alters no job's own work, only how a job is reached. | Must-have | ❌ | ✅ | ✅ | ✅ |

| ID | Approach |
|----|----------|
| C3-A | Add `CRON_ACTIVATED_AT`. The two history-scanning jobs ignore rows that end or expire before it. |
| C3-B | Add a dry-run query parameter. The operator inspects the output, then schedules the job. |
| C3-C | Schedule the seven safe jobs now. Keep the two risky jobs manual until the owner clears the backlog. |
| C3-D | Clear the backlog by hand in SQL before the first scheduled run. |

**Notes:**

- C3-A fails R6: it changes each job's selection, which is the job's own work.
- C3-B fails R3 on its own: a dry run reveals the backlog but prevents nothing. It pairs with C3-C or C3-D.
- C3-C and C3-D hold the transport change at the transport layer. They differ in who clears the backlog.

---

## Decisions taken

| ID | Decision | Answer (owner, 2026-10-18) |
|----|----------|----------------------------|
| D1 | How does the first run avoid stale rows? | **C3-C paired with C3-B.** Schedule only the jobs with no backlog, and hold the rest for a manual run after inspection. The slice stays at the transport layer. |
| D2 | Do the two unscheduled jobs get a schedule? | **Schedule `expire-pending-recoveries`. Hold `connect-reengagement`**, which emails merchants and deserves its own decision. |

### Correction to D2 after the second spike pass

D2 rested on four jobs traced. Tracing the rest found two more hazards, so the owner's principle in D1
("do not act on stale rows") now covers four jobs, not two.

- `expire-pending-recoveries` calls the offer loop after it reopens a slot. The offer loop never checks
  whether the slot has passed, so a backlog produces SMS offers for slots that have gone. It therefore
  joins the held set rather than the schedule, which reverses the schedule half of D2.
- `expire-offers` carries the same hazard and already sits in the scheduled nine. The slice removes it.

The owner may override this correction. Shipping D2 as answered sends stale offers to real customers.

### Final classification

| Disposition | Jobs |
|-------------|------|
| Scheduled (6) | `send-reminders`, `send-email-reminders`, `send-confirmations`, `recompute-scores`, `recompute-no-show-stats`, `scan-calendar-conflicts` |
| Transport fixed, held off the schedule (4) | `resolve-outcomes`, `expire-confirmations` (money), `expire-offers`, `expire-pending-recoveries` (stale SMS) |
| Transport fixed, no schedule wanted (1) | `connect-reengagement` |
| Unchanged | `offer-loop`, called in process; `resend-booking-confirmation`, a verification helper |

`vercel.json` therefore moves from nine schedules to six.

---

## C3: resolved

C3 is now C3-C. The flag clears. No job's selection changes, so R6 holds.

| Part | Mechanism | Flag |
|------|-----------|:----:|
| C3.1 | Remove `resolve-outcomes`, `expire-confirmations` and `expire-offers` from `vercel.json`. | |
| C3.2 | Leave `expire-pending-recoveries` and `connect-reengagement` unscheduled. | |
| C3.3 | A held job keeps its route and its manual transport, so the owner runs it by hand. | |

## Fit check after the decisions (R × C)

| Req | Requirement | Status | C |
|-----|-------------|--------|---|
| R0 | Vercel's scheduler executes every scheduled job. | Core goal | ✅ |
| R1 | An operator runs a single named job by hand. | Must-have | ✅ |
| R2 | Only a caller holding `CRON_SECRET` executes a job. | Must-have | ✅ |
| R3 | The first execution does not act on rows that predate activation. | Must-have | ✅ |
| R4 | A job stays safe to run twice and safe to miss. | Must-have | ✅ |
| R5 | The two unscheduled jobs reach a schedule, or leave the codebase. | Must-have | ✅ |
| R6 | The change alters no job's own work, only how a job is reached. | Must-have | ✅ |
| R7 | A newly added job cannot repeat this defect. | Must-have | ✅ |
| R8 | An operator sees that a job ran and what it changed. | Nice-to-have | ❌ |

**Notes:**

- R3 passes by holding the four hazardous jobs off the schedule, not by changing any selection.
- R5 passes as a decision: one job waits for its backlog, and one waits for a product decision.
- R8 stays with the monitoring gate.

---

## Out of scope

- The offer loop's missing past-slot guard. The spike found it. It needs its own issue and its own slice.
- A dry-run mode for the held jobs. The owner inspects the backlog by query first. A dry-run mode would
  change each job's own work, which R6 forbids in this slice.
- Error tracking, which R8 names and the monitoring gate owns.

---

## Next

1. The owner answers D1 and D2.
2. SHAPE writes `UC-2` with `BR` rules and `AC` identifiers.
3. SHAPE writes the slice plans.
4. The owner records `shape:approved` on the loop contract Phase line.
5. IMPLEMENT begins.
