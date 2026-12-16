"use client";

import { RiCheckboxCircleFill, RiCustomerService2Line, RiLoader4Line, RiSendPlane2Line } from "@remixicon/react";
import { useState } from "react";
import { siteConfig } from "@/config/site";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { AddressBar, KilnSite } from "./parts";

const { url, daysLeft, days, fixes, reply, after } = runWindows.care;

/**
 * After launch — 30 days of free fixes, then monthly care: the live site in Chrome, and the care
 * panel beside it (on phones, a tab): the days of free fixes left, uptime, what's been fixed so far,
 * and a box to report something — sent, it joins the list with the team's reply.
 */
export default function CareApp() {
  const [view, setView] = useState("care"); // phones: site | care
  const [draft, setDraft] = useState("");
  const [reported, setReported] = useState([]);

  const send = (event) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setReported([{ id: reported.length, text }, ...reported]);
    setDraft("");
  };

  return (
    <div className="flex h-full flex-col bg-paper text-ink">
      <AddressBar url={url}>
        <span className="flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-ui-sm text-paper max-md:hidden">
          <RiCustomerService2Line aria-hidden="true" className="size-3.5" />
          Care
        </span>
      </AddressBar>

      <div role="tablist" aria-label="View" className="flex shrink-0 gap-1 border-b border-line p-2 md:hidden">
        {["site", "care"].map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={view === tab}
            onClick={() => setView(tab)}
            className={cn(
              "h-9 flex-1 rounded-lg text-ui transition-colors",
              view === tab ? "bg-ink text-paper" : "text-ink/70",
            )}
          >
            {tab === "site" ? "The site" : "Care"}
          </button>
        ))}
      </div>

      <div className="flex min-h-0 flex-1">
        <div
          className={cn(
            "no-scrollbar min-w-0 flex-1 overflow-y-auto overscroll-contain",
            view !== "site" && "max-md:hidden",
          )}
        >
          <KilnSite />
        </div>

        <aside
          aria-label="Care"
          className={cn(
            "flex w-full shrink-0 flex-col overflow-y-auto overscroll-contain border-line bg-surface md:w-96 md:border-l",
            view !== "care" && "max-md:hidden",
          )}
        >
          <div className="flex flex-col gap-5 p-5">
            <div>
              <p className="text-label text-muted">Care · {siteConfig.name}</p>
              <p className="mt-3 flex items-baseline gap-2">
                <span className="h3">{daysLeft}</span>
                <span className="text-body text-muted">of {days} days of free fixes left</span>
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full rounded-full bg-brand" style={{ width: `${(daysLeft / days) * 100}%` }} />
              </div>
            </div>

            <div className="rounded-xl bg-paper p-4">
              <p className="flex items-center justify-between text-ui">
                <span>Uptime since launch</span>
                <span className="font-mono text-score-good">100%</span>
              </p>
              <div aria-hidden="true" className="mt-3 flex h-7 gap-0.5">
                {Array.from({ length: days }, (_, index) => (
                  <span
                    key={index}
                    className={cn("flex-1 rounded-xs", index < days - daysLeft ? "bg-score-good" : "bg-line")}
                  />
                ))}
              </div>
            </div>

            <form onSubmit={send} className="rounded-xl bg-paper p-4">
              <label htmlFor="care-report" className="text-ui font-medium">
                Something not right?
              </label>
              <textarea
                id="care-report"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                rows={3}
                placeholder="Tell us what you saw and where."
                className="mt-2 w-full resize-none rounded-lg border border-line bg-surface p-3 text-ui transition-colors outline-none focus:border-brand"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-brand text-ui font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <RiSendPlane2Line className="size-4" /> Send
              </button>
            </form>

            <div>
              <p className="text-label text-muted">Your reports</p>
              <ul className="mt-3 flex flex-col gap-2">
                {reported.map((item) => (
                  <li key={item.id} className="animate-pop rounded-xl bg-paper p-4 text-ui">
                    <p className="flex items-start gap-2.5">
                      <RiLoader4Line aria-hidden="true" className="mt-0.5 size-4 shrink-0 animate-spin text-brand" />
                      <span className="min-w-0 wrap-break-word">{item.text}</span>
                    </p>
                    <p className="mt-2 pl-6.5 text-ui-sm text-brand">{reply}</p>
                  </li>
                ))}
                {fixes.map((fix) => (
                  <li key={fix.text} className="flex items-start gap-2.5 rounded-xl bg-paper p-4 text-ui">
                    <RiCheckboxCircleFill aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-score-good" />
                    <span>
                      {fix.text}
                      <span className="block text-ui-sm text-muted">{fix.took}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <p className="border-t border-line pt-4 text-ui text-muted">{after}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
