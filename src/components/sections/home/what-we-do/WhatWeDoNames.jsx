"use client";

import { Link } from "next-view-transitions";
import { useState } from "react";
import DecodeSwap from "@/components/ui/DecodeSwap";
import { cn } from "@/utils/cn";

/** The frame's corner marks, just inside it (the clone's VisitButton frame) */
const CORNERS = [
  "top-0 left-0 border-t-2 border-l-2",
  "top-0 right-0 border-t-2 border-r-2",
  "bottom-0 left-0 border-b-2 border-l-2",
  "right-0 bottom-0 border-r-2 border-b-2",
];

/** The three names in view: the one before, the current one, the one after — one step apart */
const SLOTS = [
  { offset: -1, place: "left-[calc(50%-var(--spacing-ticker-step))]" },
  { offset: 0, place: "left-1/2" },
  { offset: 1, place: "left-[calc(50%+var(--spacing-ticker-step))]" },
];

/**
 * What we do's names at the foot of the room, as the IGLOO clone shows its links' titles (LinkTexts,
 * in its VisitButton's frame): the current service in the middle, framed by four corner marks, the
 * one before and the one after at either side, fading out towards the edges — all in IBM Plex Mono
 * (text-ticker). As the room's controls come on (`on`) the frame glitches in and the names decode in
 * letter by letter (DecodeSwap — the clone scrambles its in); as the service changes (`active`) each
 * decodes into its new name. The frame is the link to the current service's page (named by its
 * button label, `cta`): under the pointer or keyboard focus it glitches again and the current name
 * decodes in once more (`onHover`). Off, it fades and can't be reached.
 */
export default function WhatWeDoNames({ on, active, services, onHover }) {
  // The pointer (or focus) on the frame, counted: each time it glitches and the name decodes again
  const [hovers, setHovers] = useState(0);
  const count = services.length;
  const hover = () => {
    if (!on) return;
    setHovers((current) => current + 1);
    onHover?.();
  };

  return (
    <div
      inert={!on}
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-ticker h-ticker-frame-height translate-y-1/2 text-paper transition-opacity duration-150",
        on ? "opacity-100" : "opacity-0",
      )}
    >
      {/* The names, fading out either side of the middle (the link says the current one) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 mask-[linear-gradient(to_right,transparent_calc(50%-var(--spacing-ticker-fade-out)),#000_calc(50%-var(--spacing-ticker-fade)),#000_calc(50%+var(--spacing-ticker-fade)),transparent_calc(50%+var(--spacing-ticker-fade-out)))]"
      >
        {SLOTS.map(({ offset, place }) => {
          const service = services[(active + offset + count) % count];
          return (
            <DecodeSwap
              key={offset}
              text={on ? service.name : ""}
              replay={offset === 0 ? hovers : undefined}
              className={cn("absolute top-1/2 -translate-1/2 text-ticker", place)}
            />
          );
        })}
      </div>

      {/* The frame round the current one — the link to its page; its marks glitch in afresh each time */}
      <Link
        href={services[active].href}
        aria-label={services[active].cta}
        onPointerEnter={hover}
        onFocus={(event) => event.target.matches(":focus-visible") && hover()}
        className={cn(
          "absolute top-0 left-1/2 h-full w-ticker-frame -translate-x-1/2 outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand",
          on && "pointer-events-auto",
        )}
      >
        <span key={hovers} aria-hidden="true" className={cn("absolute inset-0", on && "motion-safe:animate-glitch-in")}>
          {CORNERS.map((corner) => (
            <span key={corner} className={cn("absolute size-3.5 border-paper", corner)} />
          ))}
        </span>
      </Link>
    </div>
  );
}
