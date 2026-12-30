## Spike: how a payment becomes a booking (#241)

### Questions

| # | Question |
|---|----------|
| **S1** | Where does the page decide the booking is confirmed? |
| **S2** | Which code paths move a paid booking from pending to booked, and what does each do? |
| **S3** | What happens to a paid booking whose webhook never arrives? |
| **S4** | What can trigger a sweep on the hosting plan? |

### Findings

**S1.** `src/components/booking/booking-form.tsx:283-310`: after `stripe.confirmPayment`, the page calls
`onSuccess()` when the intent is `succeeded` **or `processing`**, and the success view says
"Your booking is confirmed. £X deposit paid." (`:983-988`). ShowUp's record is not consulted.

**S2 — two paths, different behaviour (classified per H6).**

| Behaviour | Webhook (`payment-intent-events.ts`) | Reconcile button (`app/payments/reconcile/route.ts`) |
|---|---|---|
| Records payment status | yes | yes |
| `pending → booked` (guarded on `pending`) | yes | yes |
| Confirmation SMS and email | yes (`runPaymentIntentSideEffects`) | **no** |
| Calendar sync | yes | yes |
| Suspended-shop payout hold | yes | **no** |
| Refund when payment succeeded after the booking was cancelled before capture | **no** | yes, but its query skips payments already `succeeded` |
| Trigger | Stripe push | Merchant click |

**S3.** The booking stays `pending`. `resolve-outcomes` selects only `booked` (`route.ts:77`), so it is never
resolved. No confirmation, no reminders (reminder queries filter `booked`), not on the dashboard. The issue's
claim that it would be voided as a no-show was wrong (comment on #241).

**S4.** Vercel team plan: **hobby** (`vercel teams ls`). Cron runs at most once a day. Every scheduled job
already runs daily. The jobs are UC-2's; a twelfth job changes UC-2 AC-24 and AC-130, which count eleven.

### Acceptance

Complete. We can describe where the page decides, both booking paths and how they differ, the fate of a
stranded booking, and the triggers available.
