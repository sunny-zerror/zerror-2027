"use client";

import { RiCheckLine, RiComputerLine, RiSmartphoneLine } from "@remixicon/react";
import { useEffect, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { AddressBar, Fit } from "./parts";
import { ShopHome } from "./Shop";

const { summary, url, captured, scores, metrics, filmstrip, checks, result } = runWindows.lighthouse;

/** How long the scores take to count up (ms) */
const COUNT_TIME = 1400;

/** A gauge's ring: its radius and length (the SVG's units) */
const RADIUS = 36;
const RING = 2 * Math.PI * RADIUS;

/** A score in its green ring, filled as far as it has counted */
function Gauge({ name, value }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <span className="relative center size-14 md:size-24">
        <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90">
          <circle cx="40" cy="40" r={RADIUS} fill="none" strokeWidth="5" className="stroke-score-good/15" />
          <circle
            cx="40"
            cy="40"
            r={RADIUS}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - value / 100)}
            className="stroke-score-good"
          />
        </svg>
        <span className="text-ui text-score-good md:text-h6">{value}</span>
      </span>
      <span className="text-center text-ui-sm">{name}</span>
    </div>
  );
}

/** A heading in the report */
function Heading({ children }) {
  return <p className="border-b border-line pb-2 text-ui-sm tracking-wide text-muted uppercase">{children}</p>;
}

/**
 * Wed, weeks 5–6 — tested and set up for search: a Lighthouse report on the finished site, fitted
 * whole into the window — its four scores counting up, the speed metrics, the page loading frame by
 * frame, the search checks passed, and how it shows on Google.
 */
export default function LighthouseApp() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // With reduced motion the scores are simply there, on the first frame
    const length = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : COUNT_TIME;
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const time = length ? Math.min((now - start) / length, 1) : 1;
      setProgress(1 - (1 - time) ** 3);
      if (time < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="flex h-full flex-col bg-paper text-ink">
      <p className="sr-only">{summary}</p>
      <div aria-hidden="true" className="flex min-h-0 flex-1 flex-col">
        <AddressBar url={url}>
          <span className="shrink-0 rounded-md border border-line bg-paper px-2.5 py-1 text-ui-sm max-md:hidden">
            DevTools · Lighthouse
          </span>
        </AddressBar>
        <Fit className="flex-1">
          <div className="flex w-88 flex-col gap-6 p-5 md:w-240 md:gap-8 md:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-h6">Lighthouse report</p>
                <p className="mt-1 text-ui-sm text-muted">https://{url}</p>
                <p className="text-ui-sm text-muted max-md:hidden">{captured}</p>
              </div>
              <span className="flex rounded-md border border-line p-0.5 text-ui-sm">
                <span className="flex items-center gap-1.5 rounded-sm bg-surface px-2.5 py-1">
                  <RiSmartphoneLine className="size-3.5" />
                  Mobile
                </span>
                <span className="flex items-center gap-1.5 px-2.5 py-1 text-muted">
                  <RiComputerLine className="size-3.5" />
                  Desktop
                </span>
              </span>
            </div>

            <div className="grid grid-cols-4 gap-3 border-y border-line py-5 md:gap-6 md:py-6">
              {scores.map((score) => (
                <Gauge key={score.name} name={score.name} value={Math.round(score.value * progress)} />
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-5 md:gap-10">
              <div className="flex flex-col gap-6 md:col-span-3">
                <div>
                  <Heading>Metrics</Heading>
                  <dl className="mt-3 grid gap-x-8 gap-y-2.5 md:grid-cols-2 md:gap-y-4">
                    {metrics.map((metric) => (
                      <div key={metric.name} className="flex items-center justify-between gap-3 md:block">
                        <dt className="flex items-center gap-2 text-ui-sm">
                          <span className="size-2 shrink-0 rounded-full bg-score-good" />
                          {metric.name}
                        </dt>
                        <dd className="text-ui-sm md:mt-1 md:ml-4 md:text-h6">{metric.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div>
                  <Heading>Loading, frame by frame</Heading>
                  <ul className="mt-3 flex gap-1.5 md:gap-3">
                    {filmstrip.map((frame) => (
                      <li key={frame.time} className="flex-1">
                        <div className="relative aspect-phone overflow-hidden border border-line">
                          {frame.shown > 0 && <ShopHome phone sizes="4rem" />}
                          <span
                            style={{ height: `${(1 - frame.shown) * 100}%` }}
                            className="absolute inset-x-0 bottom-0 bg-paper"
                          />
                        </div>
                        <p className="mt-1 text-center text-ui-sm text-muted">{frame.time}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-col gap-6 md:col-span-2">
                <div>
                  <Heading>On Google</Heading>
                  <div className="mt-3 rounded-lg border border-line p-4">
                    <p className="truncate text-ui-sm">
                      {result.site} <span className="text-muted">· {result.url}</span>
                    </p>
                    <p className="mt-1 text-ui text-brand md:text-h6">{result.title}</p>
                    <p className="mt-1 text-ui-sm text-muted">{result.text}</p>
                    <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-ui-sm text-brand">
                      {result.links.map((link) => (
                        <span key={link}>{link}</span>
                      ))}
                    </p>
                  </div>
                </div>
                <div className="max-md:hidden">
                  <Heading>SEO checks passed</Heading>
                  <ul className="mt-3 flex flex-col gap-2.5">
                    {checks.map((check) => (
                      <li key={check} className="flex items-center gap-2 text-ui-sm">
                        <RiCheckLine className="size-4 shrink-0 text-score-good" />
                        {check}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </Fit>
      </div>
    </div>
  );
}
