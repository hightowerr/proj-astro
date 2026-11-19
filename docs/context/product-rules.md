# Product & Business Rules

## The Booking Lifecycle
* **Booked:** Customer secures a slot, payment is captured, manage link generated, SMS sent.
* **Cancelled (Before Cutoff):** Full or partial refund issued.
* **Cancelled (After Cutoff):** Deposit retained by the business.
* **Completed:** After appointment time passes, the resolver auto-determines the final outcome (settled, voided, refunded, or unresolved).

## Customer Tiers & Scoring
Customer behavior determines their priority for slot recovery and pricing.
* **Top:** Score ≥ 80 AND 0 voided appointments in the last 90 days.
* **Risk:** Score < 40 OR ≥ 2 voided appointments in the last 90 days.
* **Neutral:** Default tier for everyone else.

## Slot Recovery System
Automatically tries to fill slots when a future paid appointment is cancelled.
* **Priority Order:** Top Tier → Neutral/Default → Risk Tier.
* **Connect Guard:** Slot recovery follows the same Connect guard as standard bookings. `paymentsEnabled` is derived from `shop.stripeOnboardingStatus === "complete"`. A non-Connect shop's slot recovery creates a free booking, not a paid one.
* **Status Flow:** * `pending` (customer receives SMS)
  * `accepted` (customer books it)
  * `expired` (offer TTL ran out)
  * `superseded` (slot filled by someone else).

## Payments, Pricing & Refunds
* **Fee model (direct charges, UC-8/#151):** A deposit is charged directly on the shop's connected Stripe account. The platform keeps a flat **50p application fee** per deposit, waived when the deposit is 50p or less. The merchant's account pays **Stripe's processing fee**, and keeps paying it even on a refunded deposit — a refund returns only the 50p application fee. A shop with no complete Connect account charges on the platform with no fee. Figures shown to a merchant say that Stripe's processing fee also applies.
* **Policy Snapshots:** Always use `policyVersions` (frozen snapshot at time of booking). Never join to current `shopPolicies`.
* **Idempotent Refunds:** Always verify `payment.stripeRefundId` exists before issuing a refund to prevent double-paying. Refund amount is strictly capped at the original payment amount.
* **No-Show Prediction:** Based on historical voided vs. settled ratio. Influences dashboard warnings and UI risk indicators.