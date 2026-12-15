export type KwitaIzinaDetails = {
  ceremonyDate?: string;
  dateStatus: "confirmed" | "projected";
  eventNumber?: number;
  babiesNamed?: number;
  theme?: string;
};

export type ActiveKwitaIzina = {
  year: number;
  details: KwitaIzinaDetails;
};

const confirmedEvents: Record<number, KwitaIzinaDetails> = {
  2026: {
    ceremonyDate: "2026-09-04",
    dateStatus: "confirmed",
    eventNumber: 21,
    babiesNamed: 22,
    theme: "Conservation is Life: Sustaining the Future",
  },
};

// The announcement runs from June 1 through the ceremony day, Kigali time,
// then stays hidden until the next year's window opens.
const ANNOUNCEMENT_OPENS = "06-01";

// Since 2016, the normal pattern has been the first Friday of September.
// Confirmed dates above override this forecast when RDB publishes an official
// schedule or an exceptional event date.
const getFirstFridayOfSeptember = (year: number) => {
  const date = new Date(Date.UTC(year, 8, 1));
  const daysUntilFriday = (5 - date.getUTCDay() + 7) % 7;
  date.setUTCDate(1 + daysUntilFriday);
  return date.toISOString().slice(0, 10);
};

const kigaliDate = (now: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Kigali",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

/** The Kwita Izina event to announce on `now`, or null outside its window. */
export const getActiveKwitaIzina = (
  now = new Date(),
): ActiveKwitaIzina | null => {
  const today = kigaliDate(now);
  const year = Number(today.slice(0, 4));
  const details = confirmedEvents[year] ?? {
    ceremonyDate: getFirstFridayOfSeptember(year),
    dateStatus: "projected" as const,
  };
  const closes = details.ceremonyDate ?? `${year}-09-30`;
  const opens = `${year}-${ANNOUNCEMENT_OPENS}`;

  return today >= opens && today <= closes ? { year, details } : null;
};
