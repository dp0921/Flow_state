import { addDays, format, parseISO } from "date-fns";

/** Format a local Date as YYYY-MM-DD without UTC conversion. */
export function toLocalDateKey(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

/** Parse a YYYY-MM-DD key into a local Date at noon to avoid DST edge cases. */
export function parseLocalDateKey(dateKey: string): Date {
  return parseISO(`${dateKey}T12:00:00`);
}

/** Shift a YYYY-MM-DD key by N days and return the new YYYY-MM-DD key. */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return toLocalDateKey(addDays(parseLocalDateKey(dateKey), deltaDays));
}

/** Format a YYYY-MM-DD key for the toolbar stepper, e.g. "4 Jan 2027". */
export function formatToolbarDate(dateKey: string): string {
  return format(parseLocalDateKey(dateKey), "d MMM yyyy");
}

/** Format a YYYY-MM-DD key for the hero banner eyebrow, e.g. "MONDAY, JANUARY 4 · 2027". */
export function formatBannerDate(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return `${format(date, "EEEE, MMMM d").toUpperCase()} · ${format(date, "yyyy")}`;
}
