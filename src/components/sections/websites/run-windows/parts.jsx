"use client";

import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiChat3Line,
  RiCursorFill,
  RiFigmaFill,
  RiFileLine,
  RiHashtag,
  RiLockLine,
  RiPenNibLine,
  RiPlayFill,
  RiReactjsLine,
  RiRefreshLine,
  RiSquareLine,
  RiText,
} from "@remixicon/react";
import { useLayoutEffect, useRef } from "react";
import { cn } from "@/utils/cn";

/**
 * Fits what it holds into its box, whole and centred: laid out at its own size, then scaled down to
 * fit (never up) — so a window shows everything in one screen, nothing to scroll.
 */
export function Fit({ className, children }) {
  const boxRef = useRef(null);
  const innerRef = useRef(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const inner = innerRef.current;
    const fit = () => {
      const scale = Math.min(box.clientWidth / inner.offsetWidth, box.clientHeight / inner.offsetHeight, 1);
      box.style.setProperty("--fit", scale.toFixed(4));
    };
    fit();
    // The box changes with the window, what it holds as its photos and fonts load
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} className={cn("relative min-h-0 min-w-0 overflow-hidden", className)}>
      <div ref={innerRef} className="absolute top-1/2 left-1/2 w-max -translate-1/2 scale-(--fit)">
        {children}
      </div>
    </div>
  );
}

/**
 * A frame on the Figma canvas: its name above it (with `badge`, a prototype flow's start), its
 * page cropped to its shape (`aspect`, an aspect-* class) and the blue outline when it's selected
 */
export function Frame({ name, badge, aspect, selected = false, className, children }) {
  return (
    <div className={cn("flex flex-col", className)}>
      <p className={cn("mb-1.5 flex items-center gap-2 text-ui-sm", selected ? "text-glint" : "text-paper/50")}>
        {badge && (
          <span className="flex items-center gap-1 rounded-sm bg-brand px-1.5 text-paper">
            <RiPlayFill className="size-3" />
            {badge}
          </span>
        )}
        <span className="truncate">{name}</span>
      </p>
      <div className={cn("relative flex-1 overflow-hidden", aspect, selected && "outline-2 outline-brand")}>
        {children}
      </div>
    </div>
  );
}

/** A teammate's cursor on the canvas, with their name */
export function Cursor({ name, className }) {
  return (
    <span className={cn("pointer-events-none absolute flex items-start", className)}>
      <RiCursorFill className="size-4 -scale-x-100 text-signal" />
      <span className="mt-3.5 rounded-sm bg-signal px-1.5 py-0.5 text-ui-sm text-paper">{name}</span>
    </span>
  );
}

/** A comment pinned on the canvas: who left it, and what they said */
export function Comment({ comment, className }) {
  return (
    <span className={cn("absolute flex items-start gap-2", className)}>
      <span className="center size-7 shrink-0 rounded-full rounded-bl-none bg-glint text-ui-sm text-ink shadow-lg">
        {comment.initial}
      </span>
      <span className="w-48 rounded-lg bg-paper p-2.5 text-ui-sm text-ink shadow-xl">
        <span className="block font-semibold">{comment.who}</span>
        {comment.text}
      </span>
    </span>
  );
}

/** Figma's tools, the move tool picked */
const TOOLS = [RiCursorFill, RiHashtag, RiSquareLine, RiPenNibLine, RiText, RiChat3Line];

/** Who's in the file, by their first letter: nobo.'s founder in the pale blue, the team in the brand blue */
const IN_FILE = [
  { initial: "L", team: true },
  { initial: "S", team: true },
  { initial: "R", team: false },
];

/**
 * Figma: its toolbar (the tools, the file, who's in it, Share), the file's pages and layers on the
 * left (md up) — `layer` the one selected, the first unless told — the canvas, fitted whole into
 * the window, and, given its sections (`panel`, then `extra` beneath), the Design / Prototype panel on
 * the right (lg up), `tab` the one open.
 */
export function Figma({ file, pages, page, layers, layer = layers[0], tab = "Design", panel, extra, children }) {
  return (
    <div className="flex h-full flex-col bg-app text-paper">
      <div className="relative flex h-11 shrink-0 items-center justify-between border-b border-app-line bg-app-panel px-3">
        <span className="flex items-center gap-1">
          <RiFigmaFill className="mr-2 size-4" />
          {TOOLS.map((Tool, index) => (
            <span key={index} className={cn("center size-7 rounded-md", index === 0 && "bg-brand")}>
              <Tool className="size-3.5" />
            </span>
          ))}
        </span>
        <span className="absolute inset-x-1/3 truncate text-center text-ui-sm text-paper/60 max-md:hidden">
          {file} / <span className="text-paper">{page}</span>
        </span>
        <span className="flex items-center gap-3">
          <span className="flex -space-x-1.5 max-md:hidden">
            {IN_FILE.map((person) => (
              <span
                key={person.initial}
                className={cn(
                  "center size-6 rounded-full text-ui-sm ring-2 ring-app-panel",
                  person.team ? "bg-brand text-paper" : "bg-glint text-ink",
                )}
              >
                {person.initial}
              </span>
            ))}
          </span>
          <RiPlayFill className="size-4 text-paper/70" />
          <span className="rounded-md bg-brand px-3 py-1 text-ui-sm">Share</span>
          <span className="text-ui-sm text-paper/60 max-md:hidden">25%</span>
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="w-52 shrink-0 border-r border-app-line bg-app-panel p-2 text-ui-sm max-md:hidden">
          <p className="flex gap-4 px-2 pt-1 pb-3">
            <span>Layers</span>
            <span className="text-paper/50">Assets</span>
          </p>
          <p className="border-t border-app-line px-2 pt-3 pb-2 text-paper/50">Pages</p>
          {pages.map((name) => (
            <p key={name} className={cn("rounded-md px-2 py-1.5", name === page && "bg-app-raised")}>
              {name}
            </p>
          ))}
          <p className="mt-3 border-t border-app-line px-2 pt-4 pb-2 text-paper/50">Layers</p>
          {layers.map((name) => (
            <p
              key={name}
              className={cn("flex items-center gap-2 rounded-md px-2 py-1.5", name === layer && "bg-brand/30")}
            >
              <RiHashtag className="size-3 text-paper/50" />
              {name}
            </p>
          ))}
        </div>
        <Fit className="flex-1">{children}</Fit>
        {panel && (
          <div className="w-60 shrink-0 border-l border-app-line bg-app-panel text-ui-sm max-lg:hidden">
            <p className="flex gap-4 border-b border-app-line px-4">
              {["Design", "Prototype"].map((name) => (
                <span key={name} className={cn("py-3", name === tab ? "border-b border-paper" : "text-paper/50")}>
                  {name}
                </span>
              ))}
            </p>
            {panel.map((section) => (
              <div key={section.title} className="border-b border-app-line p-4">
                <p className="font-semibold">{section.title}</p>
                <dl className="mt-3 flex flex-col gap-2.5">
                  {section.rows.map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-3">
                      <dt className="text-paper/50">{label}</dt>
                      <dd className="flex items-center gap-2">
                        {value.startsWith("#") && (
                          <span className="size-3 rounded-xs ring-1 ring-paper/20" style={{ backgroundColor: value }} />
                        )}
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
            {extra}
          </div>
        )}
      </div>
    </div>
  );
}

/** Chrome's toolbar: back, forward, reload and the address — `children` sit at its right end */
export function AddressBar({ url, children }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-3 border-b border-line bg-surface px-3 text-ink">
      <span className="flex gap-1 text-muted max-md:hidden">
        <RiArrowLeftSLine className="size-4" />
        <RiArrowRightSLine className="size-4" />
        <RiRefreshLine className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2 rounded-full bg-paper px-4 py-1.5 text-ui-sm">
        <RiLockLine className="size-3.5 shrink-0 text-muted" />
        <span className="truncate">{url}</span>
      </span>
      {children}
    </div>
  );
}

/** A file in VS Code: React files marked in the tag blue, the rest plain */
export function FileMark({ name }) {
  return name.endsWith(".jsx") ? (
    <RiReactjsLine className="size-3.5 shrink-0 text-code-tag" />
  ) : (
    <RiFileLine className="size-3.5 shrink-0 text-paper/50" />
  );
}
