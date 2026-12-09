import { stampOf } from "@/utils/dates";

/*
 * A booked call as something a calendar takes: a link that opens Google Calendar's new-event form,
 * and an .ics file (Apple Calendar, Outlook) as a download link. `event` is { title, start, end,
 * details, location } — start and end anything Date reads.
 */

export function googleCalendarHref({ title, start, end, details = "", location = "" }) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${stampOf(start)}/${stampOf(end)}`,
    details,
    location,
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

/** Text as .ics wants it: its own marks escaped, new lines as "\n" */
const icsText = (value) => String(value).replace(/[\;,]/g, "\$&").replace(/\r?\n/g, "\n");

/** `uid` names the event (the same one again replaces it); `domain` is the site's host */
export function icsHref({ title, start, end, details = "", location = "", uid, domain }) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${domain}//Book a call//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid || stampOf(start)}@${domain}`,
    `DTSTAMP:${stampOf(Date.now())}`,
    `DTSTART:${stampOf(start)}`,
    `DTEND:${stampOf(end)}`,
    `SUMMARY:${icsText(title)}`,
    details && `DESCRIPTION:${icsText(details)}`,
    location && `LOCATION:${icsText(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}
