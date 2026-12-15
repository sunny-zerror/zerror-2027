/*
 * Calendar maths on plain keys — a day is "YYYY-MM-DD", a month "YYYY-MM" — worked in UTC, so the
 * machine's own time zone never gets in: the same answer on the server and in every browser.
 */

const pad = (number) => String(number).padStart(2, "0");

export const isMonth = (value) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(value));

/** "2026-12", 1 → "2027-01" */
export function shiftMonth(month, by) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + by, 1)).toISOString().slice(0, 7);
}

/** "2026-12-31", 1 → "2027-01-01" */
export function shiftDay(day, by) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, date + by)).toISOString().slice(0, 10);
}

/** A month's first and last day */
export function monthEnds(month) {
  const [year, index] = month.split("-").map(Number);
  return [`${month}-01`, `${month}-${pad(new Date(Date.UTC(year, index, 0)).getUTCDate())}`];
}

/**
 * A month as a calendar's cells, weeks starting on Monday: `null` for the blanks before the 1st,
 * then each day's key
 */
export function monthGrid(month) {
  const [first, last] = monthEnds(month);
  const blanks = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  const days = Number(last.slice(8));
  return [...Array(blanks).fill(null), ...Array.from({ length: days }, (_, index) => `${month}-${pad(index + 1)}`)];
}

/* ---------- Words --------------------------------------------------------------------------- */

// Made once: a calendar asks for a month of labels at a time
const WORDS = {
  long: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }),
  short: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }),
  month: new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" }),
};

/** "2026-12-15" → "Tuesday, 15 December"; `short` → "Tue 15 Dec" */
export function dayLabel(day, short = false) {
  const parts = Object.fromEntries(
    WORDS[short ? "short" : "long"].formatToParts(new Date(`${day}T00:00:00Z`)).map((part) => [part.type, part.value]),
  );
  return `${parts.weekday}${short ? "" : ","} ${parts.day} ${parts.month}`;
}

/** "2026-12" → "December 2026" */
export const monthLabel = (month) => WORDS.month.format(new Date(`${month}-01T00:00:00Z`));

/** A time with its zone's offset, "2026-12-15T11:00:00.000+05:30" → the clock there: "11:00" */
export const clockOf = (iso) => String(iso).slice(11, 16);

/** A zone's name at a moment, as that English writes it — "" where it can't be had */
function zoneName(timeZone, at, style, locale = "en-US") {
  try {
    return (
      new Intl.DateTimeFormat(locale, { timeZone, timeZoneName: style })
        .formatToParts(at)
        .find((part) => part.type === "timeZoneName")?.value || ""
    );
  } catch {
    return "";
  }
}

/**
 * A time zone's names at a moment (they change with daylight saving): { long: "India Standard
 * Time", short: "IST", offset: "GMT+5:30" } — `short` is the offset where the zone has no letters
 */
export function zoneNames(timeZone, at) {
  const offset = zoneName(timeZone, at, "shortOffset") || "GMT";
  // Each English knows its own zones' letters (EST, IST, AEDT); a zone none of them names keeps the offset
  const short =
    ["en-US", "en-IN", "en-GB", "en-AU"]
      .map((locale) => zoneName(timeZone, at, "short", locale))
      .find((name) => name && !/^(GMT|UTC)[+−-]/.test(name)) || offset;
  return { long: zoneName(timeZone, at, "long") || timeZone, short, offset };
}

/** Every time zone the browser knows, `current` among them */
export function listTimeZones(current) {
  let zones = [];
  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    // An older browser: the one it's in is all it can offer
  }
  return zones.includes(current) ? zones : [current, ...zones];
}

/** A moment as calendars write it, in UTC: "20261215T053000Z" */
export const stampOf = (date) => new Date(date).toISOString().replace(/[-:]|\.\d{3}/g, "");
