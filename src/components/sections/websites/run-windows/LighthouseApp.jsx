"use client";

import { RiCheckboxCircleFill, RiLoader4Line, RiRestartLine } from "@remixicon/react";
import { useEffect, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { AddressBar, KilnSite } from "./parts";

const { url, steps, scores, metrics, search, result } = runWindows.lighthouse;

/** How long each step of the run shows (ms), and how long the scores take to count up */
const STEP_TIME = 800;
const COUNT_TIME = 1000;

const DEVTOOLS = ["Elements", "Console", "Sources", "Network", "Lighthouse"];

/** A score's colour, as Lighthouse marks it */
const tone = (value) => (value >= 90 ? "text-score-good" : value >= 50 ? "text-score-average" : "text-score-poor");

/** A score's ring, filled as far as `shown` (0–1) of the way to its value */
function Gauge({ name, value, shown }) {
  const now = Math.round(value * shown);
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <div className={cn("relative size-18 md:size-20", tone(value))}>
        <svg viewBox="0 0 64 64" aria-hidden="true" className="size-full -rotate-90">
          <circle cx="32" cy="32" r="28" fill="currentColor" opacity="0.1" />
          <circle cx="32" cy="32" r="28" fill="none" stroke="currentColor" strokeWidth="5" opacity="0.2" />
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
            pathLength="100"
            strokeDasharray={`${now} 100`}
          />
        </svg>
        <span className="absolute inset-0 center font-mono text-h6">{now}</span>
      </div>
      <p className="text-ui">{name}</p>
    </div>
  );
}

/**
 * Wed, weeks 5–6 — tested and set up for search: Chrome with the finished site on the left (from md
 * up) and DevTools' Lighthouse beside it. "Analyze page load" runs it step by step; the scores count
 * up, then the lab metrics, what's set up for search, and how the page shows in a search result.
 */
export default function LighthouseApp() {
  const [phase, setPhase] = useState("idle"); // idle | running | done
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(0);

  // The run: a step at a time, then the report
  useEffect(() => {
    if (phase !== "running") return;
    const id = setTimeout(() => {
      if (step < steps.length - 1) setStep(step + 1);
      else setPhase("done");
    }, STEP_TIME);
    return () => clearTimeout(id);
  }, [phase, step]);

  // The scores count up
  useEffect(() => {
    if (phase !== "done") return;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / COUNT_TIME);
      setShown(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const run = () => {
    setStep(0);
    setShown(0);
    setPhase("running");
  };

  return (
    <div className="flex h-full flex-col bg-paper text-ink">
      <AddressBar url={url} />

      <div className="flex min-h-0 flex-1">
        <div className="relative no-scrollbar hidden min-w-0 flex-1 overflow-y-auto overscroll-contain md:block">
          <KilnSite />
          {phase === "running" && <div aria-hidden="true" className="absolute inset-0 animate-fade bg-brand/8" />}
        </div>

        <div className="flex w-full min-w-0 flex-col border-line md:w-1/2 md:border-l lg:w-3/5">
          <div className="no-scrollbar flex h-9 shrink-0 items-end gap-1 overflow-x-auto border-b border-line bg-surface px-2">
            {DEVTOOLS.map((tab) => (
              <span
                key={tab}
                className={cn(
                  "shrink-0 border-b-2 px-3 pb-2 text-ui",
                  tab === "Lighthouse" ? "border-brand text-ink" : "border-transparent text-muted max-md:hidden",
                )}
              >
                {tab}
              </span>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {phase === "idle" && (
              <div className="mx-auto flex max-w-md animate-fade flex-col gap-6 p-6 md:p-10">
                <div>
                  <p className="h5">Lighthouse</p>
                  <p className="mt-2 text-body text-muted">
                    Test how fast {url} loads, how easy it is to use, and how well it&apos;s set up for search.
                  </p>
                </div>
                <ul className="grid grid-cols-2 gap-3">
                  {scores.map((score) => (
                    <li key={score.name} className="flex items-center gap-2 text-ui">
                      <RiCheckboxCircleFill aria-hidden="true" className="size-4 text-brand" />
                      {score.name}
                    </li>
                  ))}
                </ul>
                <p className="text-ui text-muted">Mode: Navigation · Device: Mobile</p>
                <button
                  type="button"
                  onClick={run}
                  className="h-11 rounded-lg bg-brand px-6 text-ui font-medium text-paper transition-opacity hover:opacity-90"
                >
                  Analyze page load
                </button>
              </div>
            )}

            {phase === "running" && (
              <div className="flex h-full flex-col items-center justify-center gap-5 p-6 text-center" role="status">
                <RiLoader4Line aria-hidden="true" className="size-8 animate-spin text-brand" />
                <p key={step} className="animate-fade text-body">
                  {steps[step]}…
                </p>
                <div className="h-1 w-56 overflow-hidden rounded-full bg-line">
                  <div
                    className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out"
                    style={{ width: `${((step + 1) / steps.length) * 100}%` }}
                  />
                </div>
              </div>
            )}

            {phase === "done" && (
              <div className="flex animate-fade flex-col gap-8 p-5 md:p-8">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-ui text-muted">{url} · just now</p>
                  <button
                    type="button"
                    onClick={run}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-ui transition-colors hover:bg-surface"
                  >
                    <RiRestartLine className="size-4" /> Run again
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
                  {scores.map((score) => (
                    <Gauge key={score.name} {...score} shown={shown} />
                  ))}
                </div>

                <section aria-label="Metrics">
                  <p className="text-label text-muted">Metrics</p>
                  <ul className="mt-3 grid gap-x-8 border-t border-line lg:grid-cols-2">
                    {metrics.map((metric) => (
                      <li key={metric.name} className="flex items-center gap-3 border-b border-line py-3 text-ui">
                        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-score-good" />
                        <span className="flex-1">{metric.name}</span>
                        <span className="font-mono text-score-good">{metric.value}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section aria-label="Set up for search">
                  <p className="text-label text-muted">Set up for search</p>
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {search.map((item, index) => (
                      <li
                        key={item}
                        className="flex animate-rise items-start gap-2.5 text-ui"
                        style={{ animationDelay: `${400 + index * 90}ms` }}
                      >
                        <RiCheckboxCircleFill aria-hidden="true" className="mt-px size-4 shrink-0 text-score-good" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </section>

                <section aria-label="In a search result">
                  <p className="text-label text-muted">In a search result</p>
                  <div className="mt-3 rounded-xl border border-line p-4 md:p-5">
                    <p className="flex items-center gap-2.5 text-ui">
                      <span className="center size-7 rounded-full bg-surface text-ui-sm font-medium">
                        {result.site[0]}
                      </span>
                      <span>
                        {result.site}
                        <span className="block text-ui-sm text-muted">{result.url}</span>
                      </span>
                    </p>
                    <p className="mt-2 text-body-lg text-brand">{result.title}</p>
                    <p className="mt-1 text-ui text-ink/70">{result.text}</p>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
