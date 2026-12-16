"use client";

import { RiCheckLine, RiFileCopyLine } from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import { runWindows } from "@/data/runWindows";
import { cn } from "@/utils/cn";
import { FigmaLayout, KilnSite, PanelTitle, Toolbar } from "./parts";

const { options, picked: pickedLine } = runWindows.directions;

const SWATCHES = [
  { key: "page", name: "Page" },
  { key: "text", name: "Text" },
  { key: "accent", name: "Accent" },
  { key: "soft", name: "Soft" },
];

function Swatches({ colors, className }) {
  return (
    <span aria-hidden="true" className={cn("flex", className)}>
      {SWATCHES.map(({ key }) => (
        <span
          key={key}
          className="size-5 rounded-full border-2 border-paper not-first:-ml-1.5"
          style={{ backgroundColor: colors[key] }}
        />
      ))}
    </span>
  );
}

/**
 * Tue, weeks 1–2 — three directions for Kiln, in Figma: pick one on the left (or the tabs on
 * phones) and the homepage on the canvas turns to it; its colours (click to copy), type and corners
 * on the right, the corners draggable. "Pick this direction" settles it, as Friday does.
 */
export default function DirectionsApp() {
  const [current, setCurrent] = useState(options[0].id);
  const [radius, setRadius] = useState(options[0].radius);
  const [picked, setPicked] = useState(null);
  const [copied, setCopied] = useState(null);
  const copyTimer = useRef(null);
  const option = options.find((item) => item.id === current);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const choose = (id) => {
    setCurrent(id);
    setRadius(options.find((item) => item.id === id).radius);
  };

  const copy = (hex) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopied(hex);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1500);
  };

  const pick = (
    <>
      <button
        type="button"
        onClick={() => setPicked(current)}
        disabled={picked === current}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 text-ui font-medium text-paper transition-opacity hover:opacity-90 disabled:bg-ink"
      >
        {picked === current ? (
          <>
            <RiCheckLine className="size-4" /> Picked
          </>
        ) : (
          `Pick ${option.name}`
        )}
      </button>
      {picked === current && (
        <p role="status" className="mt-2 animate-fade text-center text-ui-sm text-muted">
          {pickedLine}
        </p>
      )}
    </>
  );

  return (
    <FigmaLayout
      left={
        <>
          <PanelTitle>Directions</PanelTitle>
          <ul className="flex flex-col gap-1 px-2">
            {options.map((item, index) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => choose(item.id)}
                  aria-pressed={current === item.id}
                  className={cn(
                    "w-full rounded-lg p-3 text-left transition-colors",
                    current === item.id ? "bg-surface" : "hover:bg-surface/60",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-ui font-medium">
                      <span className="text-muted">0{index + 1}</span> {item.name}
                    </span>
                    {picked === item.id && (
                      <span className="rounded-full bg-brand px-2 py-0.5 text-ui-sm text-paper">Picked</span>
                    )}
                  </span>
                  <span className="mt-1 block text-ui-sm text-muted">{item.line}</span>
                  <Swatches colors={item.colors} className="mt-2.5" />
                </button>
              </li>
            ))}
          </ul>
        </>
      }
      right={
        <>
          <PanelTitle>Colour styles</PanelTitle>
          <ul className="flex flex-col px-2">
            {SWATCHES.map(({ key, name }) => {
              const hex = option.colors[key];
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => copy(hex)}
                    className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-surface"
                  >
                    <span
                      aria-hidden="true"
                      className="size-7 shrink-0 rounded-md border border-ink/10 transition-colors duration-500"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="flex-1 text-ui">{name}</span>
                    <span className="font-mono text-ui-sm text-muted uppercase">{copied === hex ? "Copied" : hex}</span>
                    <RiFileCopyLine
                      aria-hidden="true"
                      className="size-3.5 text-muted opacity-0 group-hover:opacity-100"
                    />
                  </button>
                </li>
              );
            })}
          </ul>

          <PanelTitle className="mt-2 border-t border-line">Text styles</PanelTitle>
          <dl className="flex flex-col gap-2 px-4 text-ui">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Faces</dt>
              <dd className="text-right">{option.fontName}</dd>
            </div>
          </dl>

          <PanelTitle className="mt-4 border-t border-line">Corners</PanelTitle>
          <label className="flex items-center gap-3 px-4">
            <span className="sr-only">Corner radius</span>
            <input
              type="range"
              min="0"
              max="32"
              value={radius}
              onChange={(event) => setRadius(Number(event.target.value))}
              className="flex-1 accent-brand"
            />
            <span className="w-10 text-right font-mono text-ui-sm text-muted">{radius}px</span>
          </label>

          <div className="mt-auto border-t border-line p-4">{pick}</div>
        </>
      }
    >
      <div
        role="tablist"
        aria-label="Directions"
        className="flex shrink-0 gap-1 border-b border-line bg-paper p-2 md:hidden"
      >
        {options.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={current === item.id}
            onClick={() => choose(item.id)}
            className={cn(
              "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-ui transition-colors",
              current === item.id ? "bg-ink text-paper" : "text-ink/70",
            )}
          >
            {item.name}
            {picked === item.id && <RiCheckLine className="size-3.5" />}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 pb-24 md:p-8 md:pb-24">
        <p className="mb-2 text-ui-sm text-muted">
          Home — {option.name}
          <span className="max-md:hidden"> · {option.line}</span>
        </p>
        <KilnSite look={{ ...option, radius }} className="mx-auto max-w-5xl overflow-hidden rounded-md shadow-xl" />
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center p-3 md:p-5">
        <Toolbar className="max-md:hidden" />
        <div className="w-full rounded-xl bg-paper p-2 shadow-lg md:hidden">{pick}</div>
      </div>
    </FigmaLayout>
  );
}
