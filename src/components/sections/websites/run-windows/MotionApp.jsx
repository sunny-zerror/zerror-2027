"use client";

import { RiRestartLine, RiShapeLine } from "@remixicon/react";
import { useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { FigmaLayout, KilnSite, PanelTitle } from "./parts";

const { layers, easing, note } = runWindows.motion;

/** The layers by id, as KilnSite reads them */
const MOTION = Object.fromEntries(layers.map((layer) => [layer.id, layer]));

/** The timeline's length (ms): the last layer's end, with the products' stagger, rounded up */
const TOTAL = 2000;
const TICKS = [0, 500, 1000, 1500, 2000];

const seconds = (ms) => `${(ms / 1000).toFixed(1)}s`;

/** The easing curve, drawn: the curve, its two handles and their ends */
function Curve() {
  const [x1, y1, x2, y2] = easing.curve.split(",").map(Number);
  const point = (x, y) => [x * 100, 100 - y * 100];
  const [ax, ay] = point(x1, y1);
  const [bx, by] = point(x2, y2);
  return (
    <svg viewBox="-4 -4 108 108" aria-hidden="true" className="w-full rounded-lg bg-surface">
      <path d="M0 100H100M0 0V100" stroke="currentColor" className="text-line" fill="none" />
      <path
        d={`M0 100L${ax} ${ay}M100 0L${bx} ${by}`}
        stroke="currentColor"
        className="text-muted"
        strokeDasharray="2 2"
        fill="none"
      />
      <path
        d={`M0 100C${ax} ${ay} ${bx} ${by} 100 0`}
        stroke="currentColor"
        strokeWidth="2.5"
        className="text-brand"
        fill="none"
      />
      <circle cx={ax} cy={ay} r="3" className="fill-paper stroke-brand" strokeWidth="1.5" />
      <circle cx={bx} cy={by} r="3" className="fill-paper stroke-brand" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Thu, weeks 2–3 — the approved homepage in Figma, with its motion planned in: what moves as the
 * page opens set out on a timeline under it. Play runs the page and the playhead together; pick a
 * layer (on the timeline or in the list) to see its from, to, timing and easing.
 */
export default function MotionApp() {
  const [play, setPlay] = useState(0);
  const [selected, setSelected] = useState(layers[0].id);
  const layer = MOTION[selected];

  const rows = (
    <>
      {layers.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setSelected(item.id)}
          aria-pressed={selected === item.id}
          className={cn(
            "flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-ui transition-colors",
            selected === item.id ? "bg-brand/10 text-brand" : "hover:bg-surface",
          )}
        >
          <RiShapeLine aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{item.name}</span>
        </button>
      ))}
    </>
  );

  return (
    <FigmaLayout
      left={
        <>
          <PanelTitle>Moves on load</PanelTitle>
          <div className="flex flex-col px-2">{rows}</div>
        </>
      }
      right={
        <>
          <PanelTitle>Interaction</PanelTitle>
          <p className="px-4 text-ui">
            On page load <span className="text-muted">→</span> {layer.name}
          </p>
          <PanelTitle className="mt-4 border-t border-line">{layer.effect}</PanelTitle>
          <dl key={layer.id} className="flex animate-fade flex-col gap-2 px-4 text-ui">
            {[
              ["From", layer.from],
              ["To", layer.to],
              ["Delay", `${layer.delay} ms`],
              ["Duration", `${layer.duration} ms`],
              ["Easing", easing.name],
            ].map(([term, value]) => (
              <div key={term} className="flex justify-between gap-3">
                <dt className="text-muted">{term}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4 px-4">
            <Curve />
            <p className="mt-2 text-center font-mono text-ui-sm text-muted">cubic-bezier({easing.curve})</p>
          </div>
          <p className="mt-auto border-t border-line p-4 text-ui text-ink/70">{note}</p>
        </>
      }
    >
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 md:p-8">
        <p className="mb-2 text-ui-sm text-muted">Home — approved</p>
        <KilnSite key={play} motion={MOTION} className="mx-auto max-w-5xl overflow-hidden rounded-md shadow-xl" />
      </div>

      <div className="shrink-0 border-t border-line bg-paper">
        <div className="flex items-center gap-3 border-b border-line px-3 py-2 md:px-4">
          <button
            type="button"
            onClick={() => setPlay(play + 1)}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-ui font-medium text-paper transition-opacity hover:opacity-90"
          >
            <RiRestartLine className="size-4" />
            Replay
          </button>
          <p className="min-w-0 truncate text-ui text-muted">
            <span className="text-ink">{layer.name}</span> · {layer.effect} · {layer.duration} ms
          </p>
          <p className="ml-auto font-mono text-ui-sm text-muted max-md:hidden">{seconds(TOTAL)}</p>
        </div>

        <div className="flex max-h-48 gap-3 overflow-y-auto px-3 py-2 md:max-h-56 md:px-4">
          <div className="hidden w-36 shrink-0 flex-col pt-6 md:flex">{rows}</div>

          <div className="@container relative min-w-0 flex-1">
            <div className="relative h-6 text-ui-sm text-muted">
              {TICKS.map((tick) => (
                <span
                  key={tick}
                  className={cn(
                    "absolute top-0",
                    tick === 0 ? "left-0" : tick === TOTAL ? "right-0" : "-translate-x-1/2",
                  )}
                  style={tick > 0 && tick < TOTAL ? { left: `${(tick / TOTAL) * 100}%` } : undefined}
                >
                  {seconds(tick)}
                </span>
              ))}
            </div>
            {layers.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelected(item.id)}
                aria-label={`${item.name}: ${item.effect}, ${item.duration} ms`}
                className="relative block h-8 w-full"
              >
                <span
                  className={cn(
                    "absolute inset-y-1.5 flex items-center overflow-hidden rounded-md border px-2 text-ui-sm whitespace-nowrap transition-colors",
                    selected === item.id
                      ? "border-brand bg-brand text-paper"
                      : "border-brand/40 bg-brand/10 text-brand",
                  )}
                  style={{ left: `${(item.delay / TOTAL) * 100}%`, width: `${(item.duration / TOTAL) * 100}%` }}
                >
                  <span className="md:hidden">{item.name}</span>
                  <span className="max-md:hidden">{item.effect}</span>
                </span>
              </button>
            ))}
            <span
              key={play}
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-0.5 animate-playhead bg-signal"
              style={{ animationDuration: `${TOTAL}ms` }}
            />
          </div>
        </div>
      </div>
    </FigmaLayout>
  );
}
