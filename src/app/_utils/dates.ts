// Booking dates are calendar days written as YYYY-MM-DD. They are read and
// written in the guest's local time: `new Date("2027-01-10")` is UTC midnight,
// which is the previous day for guests west of Greenwich.

export const parseISODate = (value: string): Date => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return new Date(NaN);
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

export const toISODate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const todayISO = (): string => toISODate(new Date());

export const addDaysISO = (value: string, days: number): string => {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
};

/** Whole nights between two dates; counted in UTC so a clock change can't add one. */
export const nightsBetween = (checkIn: string, checkOut: string): number => {
  const a = parseISODate(checkIn);
  const b = parseISODate(checkOut);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  const utc = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.max(0, Math.round((utc(b) - utc(a)) / 86400000));
};

export const isValidISODate = (value: string): boolean =>
  !Number.isNaN(parseISODate(value).getTime());

export const formatDisplayDate = (value: string, withWeekday = true): string => {
  const date = parseISODate(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    ...(withWeekday ? { weekday: "short" as const } : {}),
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

/**
 * Keeps a saved stay only if it can still be booked: check-in today or later,
 * check-out at least a night after check-in. Drafts saved weeks ago would
 * otherwise come back with dates in the past.
 */
export const keepBookableDates = (checkIn: string, checkOut: string) => {
  const today = todayISO();
  const validIn = isValidISODate(checkIn) && checkIn >= today ? checkIn : "";
  const validOut =
    validIn && isValidISODate(checkOut) && checkOut > validIn ? checkOut : "";
  return { checkIn: validIn, checkOut: validOut };
};
