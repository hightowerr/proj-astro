import { formatMoney } from "@/lib/money";

/** The Customer's refund confirmation, in the payment's own currency (UC-8 BR-16, #240). */
export function refundMessage(amountMinor: number, currency: string | null | undefined): string {
  return `Refunded ${formatMoney(amountMinor, currency)} to your card`;
}
