# Sooner Alert: general preference, not slot watching

The original design for priority rebooking had top-tier end-customers select specific occupied appointment slots to "watch" during the booking flow — when the slot holder cancelled, the watcher would be offered it. We rejected this in favour of a general preference model ("Sooner Alert"): the end-customer registers interest in any earlier opening for the same event type, via the manage page.

## Considered Options

**Slot watching (rejected):** End-customer sees a list of occupied earlier slots during booking and selects ones to watch. The system targets those specific appointments and notifies on cancellation.

Problems (from mental models analysis — `wiki/synthesis/showup-priority-rebooking.md`):
- **Self-defeating structure:** Feature utility degrades as the tier system matures, because success shrinks the pool of non-top-tier cancellations
- **Fairness fragility:** Non-top-tier appointments are implicitly marked as "displaceable." One transparency event triggers disproportionate trust erosion in ShowUp's intimate service-business context
- **Adverse selection:** Surfacing watchable slots during booking incentivises "backfill hunting" — booking far out purely to activate the watch mechanism
- **Booking flow pollution:** Adds a branching decision point to the critical conversion path

**General preference (accepted):** End-customer registers a Sooner Alert from the manage page. Any cancellation for the same event type before the original booking date triggers a priority offer. The system does not know or reveal whose slot was cancelled.

This captures ~80% of the value (top-tier gets first crack at earlier openings) with ~20% of the risk (no fairness exposure, no booking flow changes, no slot-specific targeting).

## Consequences

- The `soonerAlerts` table references an appointment and event type, not a target appointment or target customer
- The booking flow is entirely untouched — registration happens post-booking on the manage page
- Non-top-tier end-customers cannot tell that Sooner Alerts exist — the feature is invisible to them
- The feature plugs into existing slot recovery via a 30-minute priority window before general offers begin
