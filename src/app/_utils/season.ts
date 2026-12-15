// Seasonal decorations. The window is checked in the visitor's browser on every
// page load, because most pages are prerendered and a build-time check would
// freeze on the build date.

// Returns "christmas" from December 1 through January 1 inclusive, Kigali time.
// `override` (the NEXT_PUBLIC_SEASON env var, read when a page is rendered) and
// a `?season=` query param accept "christmas" or "off"; the query param wins.
// Must stay self-contained: seasonScript inlines its source.
export function seasonFor(now: Date, search: string, override = "") {
  const forced = new URLSearchParams(search).get("season") ?? override;
  if (forced === "christmas") return "christmas";
  if (forced === "off") return "";

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Africa/Kigali",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);
  return month === 12 || (month === 1 && day === 1) ? "christmas" : "";
}

// Runs in <head> before first paint and sets <html data-season>, so seasonal
// elements (hidden by default, shown by the `christmas:` Tailwind variant)
// appear without a flash or a layout shift.
export const seasonScript = `document.documentElement.dataset.season=(${seasonFor.toString()})(new Date(),location.search,${JSON.stringify(process.env.NEXT_PUBLIC_SEASON ?? "")})`;
