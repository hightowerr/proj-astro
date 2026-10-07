import { parseTimeToMinutes } from "@/lib/booking";

/** Shown when an open day closes at or before it opens (UC-1 BR-1). */
export const CLOSE_BEFORE_OPEN_MESSAGE = "Close time must be after open time";

/** Shown when an open day's time is not 24-hour `HH:MM` (UC-1 BR-4, BR-5). */
export const MALFORMED_TIME_MESSAGE = "Use HH:MM";

const TIME_PATTERN = /^\d{2}:\d{2}$/;

export type DayHours = {
  dayOfWeek: number;
  isClosed: boolean;
  openTime: string;
  closeTime: string;
};

/**
 * Validate weekly hours against BR-1 (close after open) and BR-4/BR-5 (HH:MM).
 * Closed days are never checked (BR-2). Returns one message per invalid open
 * day, keyed by `dayOfWeek`. An empty object means every open day is valid.
 *
 * Client-safe: imports only `parseTimeToMinutes` (date-fns-tz, no server deps),
 * so the page and the server action share one rule (BR-5).
 */
export function validateDayHours(days: DayHours[]): Record<number, string> {
  const errors: Record<number, string> = {};

  for (const day of days) {
    if (day.isClosed) {
      continue;
    }

    if (!TIME_PATTERN.test(day.openTime) || !TIME_PATTERN.test(day.closeTime)) {
      errors[day.dayOfWeek] = MALFORMED_TIME_MESSAGE;
      continue;
    }

    const openMinutes = parseTimeToMinutes(day.openTime);
    const closeMinutes = parseTimeToMinutes(day.closeTime);
    if (openMinutes >= closeMinutes) {
      errors[day.dayOfWeek] = CLOSE_BEFORE_OPEN_MESSAGE;
    }
  }

  return errors;
}
