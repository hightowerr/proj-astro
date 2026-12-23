import { describe, expect, it } from "vitest";
import { isCompletedVisit, isEvidentialVoid, isKeptStatus, isNoShow } from "@/lib/scoring-evidence";

// Every reason that writes a void today (#230 spike S1).
describe("isEvidentialVoid", () => {
  it.each([
    ["no_payment_required", false],
    ["payment_not_captured", true],
    ["cancelled_no_payment_captured", true],
    ["confirmation_expired", true],
    ["sooner_swap_vacated", true],
    [null, true],
  ])("void with reason %s → %s", (reason, expected) => {
    expect(isEvidentialVoid("voided", reason)).toBe(expected);
  });

  it.each(["settled", "refunded", "unresolved", null])("non-void outcome %s is never evidence of a void", (outcome) => {
    expect(isEvidentialVoid(outcome, "payment_not_captured")).toBe(false);
  });
});

describe("isNoShow", () => {
  it("counts a booked appointment that ended unpaid", () => {
    expect(isNoShow("booked", "voided", "payment_not_captured")).toBe(true);
  });

  it("counts a resolved no-show, which the outcome job moved to ended", () => {
    expect(isNoShow("ended", "voided", "payment_not_captured")).toBe(true);
  });

  it("does not count a free appointment", () => {
    expect(isNoShow("booked", "voided", "no_payment_required")).toBe(false);
  });

  it("does not count a cancellation", () => {
    expect(isNoShow("cancelled", "voided", "cancelled_no_payment_captured")).toBe(false);
  });
});

describe("isKeptStatus and isCompletedVisit", () => {
  it.each([
    ["booked", true],
    ["ended", true],
    ["cancelled", false],
    ["pending", false],
    [null, false],
  ])("status %s kept → %s", (status, expected) => {
    expect(isKeptStatus(status)).toBe(expected);
  });

  it("counts a settled visit the outcome job resolved", () => {
    expect(isCompletedVisit("ended", "settled")).toBe(true);
  });

  it("does not count a late cancellation that settled", () => {
    expect(isCompletedVisit("cancelled", "settled")).toBe(false);
  });
});
