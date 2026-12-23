import { and, eq, inArray, isNull, ne, or, type SQL } from "drizzle-orm";
import { appointments } from "@/lib/schema";

/**
 * The one place the "what counts as evidence" rule lives (UC-11, #230).
 *
 * A free appointment (no payment required) resolves as `voided`, but it is no
 * evidence of what the customer did: ShowUp cannot see attendance without a
 * payment. Scoring, the outcome job and the dashboard all read through here so
 * the rule cannot drift between them.
 */
export const NO_PAYMENT_REQUIRED_REASON = "no_payment_required";

/** UC-11 BR-2, BR-6: a void counts against a customer unless no payment was required. */
export function isEvidentialVoid(
  financialOutcome: string | null | undefined,
  resolutionReason: string | null | undefined
): boolean {
  return financialOutcome === "voided" && resolutionReason !== NO_PAYMENT_REQUIRED_REASON;
}

/**
 * Statuses of an appointment the customer kept on the books. The outcome job moves a
 * booked appointment to `ended` when it resolves it, so a resolved no-show reads `ended`.
 */
const KEPT_STATUSES = ["booked", "ended"] as const;

/** UC-11 BR-9: a resolved appointment (`ended`) still counts as kept, as a `booked` one does. */
export function isKeptStatus(status: string | null | undefined): boolean {
  return (KEPT_STATUSES as readonly string[]).includes(status ?? "");
}

/** UC-11 BR-9, BR-10: a completed visit is a kept appointment whose payment settled. */
export function isCompletedVisit(
  status: string | null | undefined,
  financialOutcome: string | null | undefined
): boolean {
  return isKeptStatus(status) && financialOutcome === "settled";
}

/** UC-11 BR-3: a no-show is a booked (not cancelled) appointment with an evidential void. */
export function isNoShow(
  status: string | null | undefined,
  financialOutcome: string | null | undefined,
  resolutionReason: string | null | undefined
): boolean {
  return isKeptStatus(status) && isEvidentialVoid(financialOutcome, resolutionReason);
}

/** UC-11 BR-3 as a query condition. A null reason counts as evidence, as `isEvidentialVoid` does. */
export function noShowWhere(): SQL {
  return and(
    inArray(appointments.status, [...KEPT_STATUSES]),
    eq(appointments.financialOutcome, "voided"),
    or(
      isNull(appointments.resolutionReason),
      ne(appointments.resolutionReason, NO_PAYMENT_REQUIRED_REASON)
    )
  ) as SQL;
}
