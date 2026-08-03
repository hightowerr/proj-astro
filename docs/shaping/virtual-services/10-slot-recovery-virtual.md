# Spec 10: Slot Recovery — Virtual Copy + Offer Loop Guard

**Wave:** 2 | **Depends on:** 01 (schema), 02 (calendar Meet link), 03 (transactional booking flow)
**Design:** [`design-files/Confirmation SMS Virtual.dc.html`](design-files/Confirmation%20SMS%20Virtual.dc.html) — section **3a** (3 of 4)

## What

Two changes: (1) virtual copy variant in slot recovery SMS, (2) offer loop skips `isVirtual` slot openings when Calendar OAuth is disconnected.

## Why

D10: fresh Meet link on recovered booking (handled automatically by spec 03 — `acceptOffer` calls `createAppointment` which generates a new Meet link). Q7: offering a virtual slot that can't produce a Meet link is a broken promise.

## Files

| File | Change |
|------|--------|
| `src/lib/slot-recovery.ts` (L337-415, `sendOffer`) | Query `isVirtual` from the event type on the slot opening. When virtual: swap template to the virtual variant below. |
| `src/lib/slot-recovery.ts` (L156-330, `getEligibleCustomers` or offer loop) | Before offering a virtual slot opening: check `getCalendarConnection(shopId)`. If null, skip the opening (log and continue to next). |
| `src/app/api/jobs/offer-loop/route.ts` | No change needed — the guard lives in the slot-recovery lib. |

## Templates

**In-person (unchanged):**
```
{{ tFirst }}, a {{ tTime }} {{ tService }} at {{ tShop }} just opened on {{ tDate }}. Reply YES in the next 30 min to claim it.
```
> Priya, a 14:00 Pre-quote consultation at Northgate Services just opened on Tue 4 Aug. Reply YES in the next 30 min to claim it.

**Virtual (new):**
```
{{ tFirst }}, a {{ tTime }} {{ tService }} video call just opened on {{ tDate }}. Reply YES in the next 30 min to claim it. Join link follows.
```
> Priya, a 14:00 Pre-quote consultation video call just opened on Tue 4 Aug. Reply YES in the next 30 min to claim it. Join link follows.

**"video call"** replaces `at {{ tShop }}`; the claim instruction is untouched. **"Join link follows."** is appended — no Meet link in this SMS because the link doesn't exist until someone claims the slot.

## Offer loop guard — Calendar disconnected

A virtual opening that can't produce a Meet link is a promise the product can't keep, so it is never offered. The loop skips it, logs the reason, and carries on with in-person openings in the same run — one bad connection doesn't stall recovery.

Expected log output:
```
skip opening 4f21 · Pre-quote consultation · virtual · no calendar connection
offer opening 4f22 · Boiler service · in-person · sent to 1 of 3 eligible
offer opening 4f23 · Mobile valet · in-person · sent to 1 of 5 eligible
```

The owner already sees the disconnection banner on Services; recovery doesn't raise a second alarm. Claiming a virtual slot mints a fresh Meet link (via spec 03) — the cancelled booking's link is never reused.

## Acceptance criteria

- [ ] Virtual slot recovery SMS says "video call" not "appointment at"
- [ ] Virtual SMS appends "Join link follows." after the claim instruction
- [ ] No Meet link appears in the offer SMS (link is minted on claim, not on offer)
- [ ] Recovered virtual booking gets a fresh Meet link (via spec 03)
- [ ] Offer loop skips virtual openings when Calendar OAuth disconnected
- [ ] Offer loop continues to process physical openings normally when Calendar disconnected
- [ ] Skipped openings are logged with reason (not silently dropped)
