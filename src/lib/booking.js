import { siteConfig } from "@/config/site";
import { isMonth, monthEnds, shiftDay, shiftMonth } from "@/utils/dates";

/*
 * Booking a call, for the API routes (src/app/api/book): the open times of the Cal.com event in
 * siteConfig.menuActions.calLink, and booking one of them — through Cal.com's public API, so the
 * call's length, the open hours and the video link stay whatever the event says in Cal.com, and
 * Cal.com emails both sides the invite. Server only: the page asks our routes, never Cal.com.
 *
 * Each function answers { status, body } — body.ok, and body.error when it isn't.
 */

const API = "https://api.cal.com/v2";
/** Cal.com versions each endpoint by date */
const VERSIONS = { slots: "2024-09-04", bookings: "2024-08-13" };

const [username = "", eventTypeSlug = ""] = (siteConfig.menuActions.calLink || "").split("/");

/** How many months past this one can be looked at */
const MONTHS_AHEAD = 5;
/** Seconds a month's open times are kept before asking Cal.com again */
const FRESH_FOR = 30;
/** Milliseconds to wait for Cal.com */
const TIMEOUT = 12000;

const fail = (status, error, extra = {}) => ({ status, body: { ok: false, error, ...extra } });

function isTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Today's date where that time zone is: "2026-12-09" */
const todayIn = (timeZone) =>
  new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

/**
 * A month's open times in a time zone: { month, today, firstMonth, lastMonth, timeZone, duration,
 * days } — `days` maps each day with any ("2026-12-15") to its slots, { start, end } as ISO times
 * in that zone ("2026-12-15T11:00:00.000+05:30"); `duration` is the call's length in minutes (null
 * in a month with no times). Without `month`, this month. `fresh` skips the short cache.
 */
export async function getSlots({ month, timeZone = siteConfig.timeZone, fresh = false } = {}) {
  if (!username || !eventTypeSlug) return fail(503, "Booking isn't connected yet.");
  if (!isTimeZone(timeZone)) return fail(400, "That time zone isn't one we know.");

  const today = todayIn(timeZone);
  const firstMonth = today.slice(0, 7);
  const lastMonth = shiftMonth(firstMonth, MONTHS_AHEAD);
  const shown = month || firstMonth;
  if (!isMonth(shown) || shown < firstMonth || shown > lastMonth) return fail(400, "That month can't be booked.");

  // A day either side, so no day at the month's edges is lost to the time zone
  const [first, last] = monthEnds(shown);
  const params = new URLSearchParams({
    eventTypeSlug,
    username,
    timeZone,
    format: "range",
    start: shiftDay(first, -1),
    end: shiftDay(last, 1),
  });

  let data;
  try {
    const response = await fetch(`${API}/slots?${params}`, {
      headers: { "cal-api-version": VERSIONS.slots },
      signal: AbortSignal.timeout(TIMEOUT),
      ...(fresh ? { cache: "no-store" } : { next: { revalidate: FRESH_FOR } }),
    });
    const result = await response.json();
    if (!response.ok || !result.data) throw new Error(result.error?.message || `Cal.com answered ${response.status}`);
    data = result.data;
  } catch (error) {
    console.error("[book] slots:", error);
    return fail(502, "We couldn't load the open times just now.");
  }

  // By the day each starts on in the visitor's zone (the ISO time carries it)
  const days = {};
  for (const slot of Object.values(data).flat()) {
    const day = String(slot.start).slice(0, 10);
    if (day.startsWith(shown)) (days[day] ??= []).push({ start: slot.start, end: slot.end });
  }
  const sample = Object.values(days)[0]?.[0];
  const duration = sample ? Math.round((Date.parse(sample.end) - Date.parse(sample.start)) / 60000) : null;

  return { status: 200, body: { ok: true, month: shown, today, firstMonth, lastMonth, timeZone, duration, days } };
}

/**
 * Books the call starting at `start` (an ISO time, one of getSlots') for the visitor: Cal.com
 * emails them the invite with the call link, and the studio its copy. Answers { booking: { uid,
 * meetingUrl } } — or `taken` when that time is no longer open.
 */
export async function createBooking({ start, timeZone, name, email, brand, topic }) {
  if (!username || !eventTypeSlug) return fail(503, "Booking isn't connected yet.");
  if (!isTimeZone(timeZone)) return fail(400, "That time zone isn't one we know.");

  const startsAt = new Date(start);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
    return fail(409, "That time has passed. Pick another one.", { taken: true });
  }

  try {
    const response = await fetch(`${API}/bookings`, {
      method: "POST",
      cache: "no-store",
      headers: { "cal-api-version": VERSIONS.bookings, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(TIMEOUT),
      body: JSON.stringify({
        start: startsAt.toISOString(),
        eventTypeSlug,
        username,
        attendee: { name, email, timeZone, language: "en" },
        // The event's own "Additional notes": the brand, then what they'd like to talk about
        bookingFieldsResponses: { notes: [`Brand or company: ${brand}`, topic].filter(Boolean).join("\n\n") },
        metadata: { brand: brand.slice(0, 500), source: "website" },
      }),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.data) {
      console.error("[book] booking:", response.status, result.error?.message);
      // Cal.com turns down a time that's gone (or was never open) with a 400
      return response.status === 400 || response.status === 409
        ? fail(409, "That time is no longer open. Pick another one.", { taken: true })
        : fail(502, "We couldn't book the call just now.");
    }

    return {
      status: 200,
      body: { ok: true, booking: { uid: String(result.data.uid || ""), meetingUrl: result.data.meetingUrl || "" } },
    };
  } catch (error) {
    console.error("[book] booking:", error);
    return fail(502, "We couldn't book the call just now.");
  }
}
