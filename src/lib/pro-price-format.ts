/** Client-safe formatting for ShowUp Pro prices (UC-10 BR-13). */

/** Whole pounds when exact, else two decimals: 49 → "49", 39.5 → "39.50". */
export const formatAmount = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(2);
