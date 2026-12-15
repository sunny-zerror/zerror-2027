"use client";

import { RiCheckLine } from "@remixicon/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import ContactCallCalendar from "@/components/sections/contact/ContactCallCalendar";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { cn } from "@/utils/cn";
import { clockOf, dayLabel, listTimeZones, shiftMonth, zoneNames } from "@/utils/dates";
import { googleCalendarHref, icsHref } from "@/utils/invite";
import { isEmail } from "@/utils/validate";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

const STEPS = 3;
const KIND = "Video call";

const CARD = "rounded-xl border border-paper/10 bg-ink p-5 md:p-6";
const FIELD =
  "w-full border-b border-paper/25 bg-transparent py-2 text-body text-paper outline-none transition-colors duration-300 focus:border-paper aria-invalid:border-glint";
const LINK = "shrink-0 text-glint underline underline-offset-2 transition-colors duration-200 hover:text-paper";
const UNREACHED = "We couldn’t load the open times. Check your connection and try again.";

/** The visitor's own time zone — known in the browser only, so the first paint waits for it */
const subscribe = () => () => {};
const noZone = () => "";
function browserZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || siteConfig.timeZone;
  } catch {
    return siteConfig.timeZone;
  }
}

function Field({ name, label, error, textarea = false, ...props }) {
  const Input = textarea ? "textarea" : "input";
  return (
    <label className="flex flex-col gap-1 text-caption text-paper/70">
      {label}
      <Input
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `book-${name}-error` : undefined}
        className={cn(FIELD, textarea && "resize-none")}
        {...props}
      />
      {error && (
        <span id={`book-${name}-error`} className="text-caption text-glint">
          {error}
        </span>
      )}
    </label>
  );
}

/**
 * The contact page's "Schedule a call" (ContactPaths), three steps: a day (ContactCallCalendar), a
 * time, then who's calling. The open times are the studio's Cal.com event's, asked a month at a
 * time from src/app/api/book/slots and shown in the visitor's own time zone (which they can
 * change); the last step books the time through src/app/api/book, and Cal.com emails the invite.
 * Then the confirmation, with the call for their own calendar, and the way to the work. `lead`
 * (Back to the contact page’s question) sits at the start of the step row.
 */
export default function ContactCall({ lead }) {
  const formRef = useRef(null);
  const fresh = useRef(false);
  const detected = useSyncExternalStore(subscribe, browserZone, noZone);
  const [chosenZone, setChosenZone] = useState("");
  const [zoneOpen, setZoneOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [month, setMonth] = useState(""); // "" asks for this month, whichever that is there
  const [months, setMonths] = useState({}); // "zone|month" → what the API answered
  const [range, setRange] = useState(null); // { today, firstMonth, lastMonth, duration }
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState(null);
  const [values, setValues] = useState({ name: "", email: "", brand: "", topic: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | error
  const [failure, setFailure] = useState("");
  const [booked, setBooked] = useState(null); // { google, ics }

  const timeZone = chosenZone || detected;
  const key = `${timeZone}|${month}`;
  const data = months[key];
  const waiting = Boolean(timeZone) && !data;
  const shown = data?.ok ? data.month : month;

  // A month's open times, asked once per time zone
  useEffect(() => {
    if (!waiting) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ timeZone });
    if (month) params.set("month", month);
    if (fresh.current) params.set("fresh", "1");

    fetch(`/api/book/slots?${params}`, { signal: controller.signal })
      .then((response) => response.json().catch(() => ({})))
      .then((body) => {
        fresh.current = false;
        if (!body.ok) {
          setMonths((current) => ({ ...current, [key]: { ok: false, error: body.error || UNREACHED } }));
          return;
        }
        setRange((current) => ({
          today: body.today,
          firstMonth: body.firstMonth,
          lastMonth: body.lastMonth,
          duration: body.duration ?? current?.duration,
        }));
        setMonths((current) => ({ ...current, [key]: body, [`${timeZone}|${body.month}`]: body }));
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setMonths((current) => ({ ...current, [key]: { ok: false, error: UNREACHED } }));
      });
    return () => controller.abort();
  }, [waiting, key, timeZone, month]);

  const slots = (day && months[`${timeZone}|${day.slice(0, 7)}`]?.days?.[day]) || [];
  const zone =
    timeZone && (slot || day || shown)
      ? zoneNames(timeZone, new Date(slot?.start || `${day || `${shown}-15`}T12:00:00Z`))
      : null;
  const length = range?.duration ? `${range.duration} min · ` : "";
  const when = slot ? `${clockOf(slot.start)}–${clockOf(slot.end)} ${zone.short}` : "";

  const change = (event) => setValues((current) => ({ ...current, [event.target.name]: event.target.value }));

  // A step's first stop, for keyboards and screen readers, once it shows
  const focusStep = () =>
    requestAnimationFrame(() => formRef.current?.querySelector("[data-step-first]")?.focus({ preventScroll: true }));

  function goTo(next) {
    setErrors({});
    setFailure("");
    setStatus("idle");
    setStep(next);
    focusStep();
  }

  function pickDay(picked) {
    if (picked !== day) setSlot(null);
    setDay(picked);
  }

  function changeZone(next) {
    setChosenZone(next);
    setDay("");
    setSlot(null);
  }

  /** Forgets what's been loaded, so the times are asked for again — straight from Cal.com */
  function reload() {
    fresh.current = true;
    setMonths({});
  }

  async function send(event) {
    event.preventDefault();
    if (step === 1) return day && goTo(2);
    if (step === 2) return slot && goTo(3);
    if (status === "sending") return;

    const found = {
      name: !values.name.trim() && "We’ll need your name.",
      email: !isEmail(values.email) && "Enter an email we can send the invite to.",
      brand: !values.brand.trim() && "Which brand or company is this for?",
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      requestAnimationFrame(() => formRef.current?.querySelector("[aria-invalid]")?.focus());
      return;
    }
    if (navigator.onLine === false) {
      setFailure("You seem to be offline. Check your connection and try again.");
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const website = new FormData(formRef.current).get("website");
      const response = await fetch("/api/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, start: slot.start, timeZone, website }),
      });
      const result = await response.json().catch(() => ({}));

      // Someone else took it meanwhile: back to the times, asked for afresh
      if (result.taken) {
        reload();
        setSlot(null);
        goTo(2);
        setFailure(result.error);
        setStatus("error");
        return;
      }
      if (!response.ok || !result.ok) throw new Error(result.error);

      const call = {
        title: `Call with ${siteConfig.name}`,
        start: slot.start,
        end: slot.end,
        details: [KIND, result.booking?.meetingUrl].filter(Boolean).join("\n"),
        location: result.booking?.meetingUrl || "",
      };
      setBooked({
        google: googleCalendarHref(call),
        ics: icsHref({ ...call, uid: result.booking?.uid, domain: new URL(siteConfig.url).host }),
      });
    } catch (error) {
      const email = siteConfig.contact.email;
      setFailure(
        `${error.message || "That didn’t go through."} Try again in a moment${email ? `, or write to us at ${email}` : ""}.`,
      );
      setStatus("error");
    }
  }

  if (booked) {
    return (
      <div role="status" className="flex flex-col items-center gap-6 text-center">
        <div className={cn(CARD, "w-full")}>
          <span className="mx-auto center size-10 rounded-full bg-brand">
            <RiCheckLine aria-hidden="true" className="size-6" />
          </span>
          <h2 className="h6 mt-5">
            <ScrambleReveal lines={["You’re booked."]} />
          </h2>
          <p className="mx-auto mt-2 max-w-md text-caption text-paper/75">
            {dayLabel(day)} · {when} · {KIND}. The invite with the call link is on its way to your email.
          </p>
          <p className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-caption">
            <a href={booked.google} target="_blank" rel="noopener noreferrer" className={LINK}>
              Add to Google Calendar
            </a>
            <a href={booked.ics} download="call.ics" className={LINK}>
              Download for Apple / Outlook (.ics)
            </a>
          </p>
        </div>
        <Button href="/work">See our work</Button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={send} noValidate className="flex grow flex-col">
      {/* Back to the question (ContactPaths), then where you are: the step, three bars, this one blue */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        {lead}
        <div className="flex items-center gap-3">
          <p className="text-label text-paper/60" aria-live="polite">
            Step {step} of {STEPS}
          </p>
          <span aria-hidden="true" className="flex gap-1">
            {Array.from({ length: STEPS }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "h-0.5 w-6 transition-colors duration-300",
                  index + 1 === step ? "bg-brand" : index < step ? "bg-paper/50" : "bg-paper/20",
                )}
              />
            ))}
          </span>
        </div>
      </div>

      <div className={cn(CARD, "mt-6")}>
        {step === 1 && (
          <>
            <ContactCallCalendar
              month={shown}
              days={data?.ok ? data.days : undefined}
              today={range?.today}
              picked={day}
              loading={!data}
              canPrev={Boolean(range && shown > range.firstMonth)}
              canNext={Boolean(range && shown && shown < range.lastMonth)}
              onPick={pickDay}
              onShift={(by) => setMonth(shiftMonth(shown, by))}
            />

            {data && !data.ok && (
              <p role="alert" className="mt-4 text-caption text-glint">
                {data.error}{" "}
                <button type="button" onClick={reload} className={LINK}>
                  Try again
                </button>
              </p>
            )}
            {data?.ok && !Object.keys(data.days).length && (
              <p className="mt-4 text-caption text-paper/60">No open times this month. Try the next one.</p>
            )}

            <div className="mt-5 flex min-h-8 items-center justify-between gap-4 border-t border-paper/10 pt-4 text-caption text-paper/70">
              {zoneOpen ? (
                <label className="flex min-w-0 grow items-center gap-3">
                  Time zone
                  <select
                    value={timeZone}
                    onChange={(event) => changeZone(event.target.value)}
                    className="min-w-0 grow rounded-sm border border-paper/25 bg-ink px-2 py-1 text-paper outline-none focus:border-paper"
                  >
                    {listTimeZones(timeZone).map((name) => (
                      <option key={name} value={name}>
                        {name.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p>{zone && `${length}${KIND} · Times in ${zone.long} (${zone.offset})`}</p>
              )}
              {timeZone && (
                <button type="button" onClick={() => setZoneOpen((current) => !current)} className={LINK}>
                  {zoneOpen ? "Done" : "Change"}
                  <span className="sr-only"> time zone</span>
                </button>
              )}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="h6">{dayLabel(day)}</h2>
            <p id="book-times" className="mt-2 text-label text-paper/60">
              Pick a time
            </p>
            {slots.length ? (
              <div role="group" aria-labelledby="book-times" className="mt-5 grid grid-cols-3 gap-2">
                {slots.map((item, index) => {
                  const picked = slot?.start === item.start;
                  return (
                    <button
                      key={item.start}
                      type="button"
                      data-step-first={(slot ? picked : index === 0) ? "" : undefined}
                      aria-pressed={picked}
                      onClick={() => setSlot(item)}
                      className={cn(
                        "rounded-md border py-3 text-caption transition-colors duration-200",
                        picked
                          ? "border-brand bg-brand text-paper"
                          : "border-paper/15 text-paper hover:border-paper/50",
                      )}
                    >
                      {clockOf(item.start)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-5 text-caption text-paper/60">
                {waiting ? "Loading the open times…" : "No open times left on this day. Go back and pick another."}
              </p>
            )}
            <p className="mt-5 border-t border-paper/10 pt-4 text-caption text-paper/70">
              {zone && `${length}${KIND} · ${zone.long} (${zone.offset})`}
            </p>
          </>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4 rounded-md border border-paper/15 px-4 py-3 text-caption">
              <p>
                {dayLabel(day, true)} · {when} · {KIND}
              </p>
              <button type="button" onClick={() => goTo(1)} className={LINK}>
                Change<span className="sr-only"> the day or time</span>
              </button>
            </div>
            <Field
              data-step-first
              name="name"
              label="Name *"
              autoComplete="name"
              maxLength={200}
              value={values.name}
              onChange={change}
              error={errors.name}
            />
            <Field
              name="email"
              label="Email *"
              type="email"
              autoComplete="email"
              maxLength={200}
              value={values.email}
              onChange={change}
              error={errors.email}
            />
            <Field
              name="brand"
              label="Brand or company *"
              autoComplete="organization"
              maxLength={200}
              value={values.brand}
              onChange={change}
              error={errors.brand}
            />
            <Field
              name="topic"
              label="What would you like to talk about? (optional)"
              textarea
              rows={2}
              maxLength={2000}
              value={values.topic}
              onChange={change}
            />
          </div>
        )}
      </div>

      {/* Hidden from people, filled in by bots — the API quietly drops those */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {status === "error" && (
        <p role="alert" className="mt-4 text-caption text-glint">
          {failure}
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-end gap-x-6 gap-y-3 pt-6">
        {step > 1 && (
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            className="text-cta text-paper/70 transition-colors hover:text-paper"
          >
            Previous
          </button>
        )}
        <Button type="submit" disabled={status === "sending" || (step === 1 && !day) || (step === 2 && !slot)}>
          {step < STEPS ? "Next" : status === "sending" ? "Booking…" : "Confirm the call"}
        </Button>
      </div>
    </form>
  );
}
