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

/**
 * The row: the current name's column as wide as it is, plus the frame's room either side of it
 * (px-ticker-pad: the user, 2026-12-11 — "add padding in x axis"), centred; the names before and
 * after running out from its edges. The frame's row is laid out the same, so it sits round the name —
 * its side columns never widened by a long name beside it (minmax(0, 1fr): that runs out past its
 * cell), or the middle would slip off the frame (phones: the user, 2026-12-16)
 */
const ROW = "absolute inset-0 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-ticker-gap";

/** The current name's cell: at least the clone's frame wide, the name and the frame's room either side of it */
const MIDDLE = "grid min-w-ticker-frame justify-items-center px-ticker-pad";

/**
 * What we do's names at the foot of the room, as the IGLOO clone shows its links' titles (LinkTexts,
 * in its VisitButton's frame): the current service in the middle, framed by four corner marks with
 * room either side of it, the one before and the one after beside the frame, fading out towards the
 * edges — all in IBM Plex Mono (text-ticker). As the room's controls come on (`on`) the frame
 * glitches in and the names decode in letter by letter (DecodeSwap — the clone scrambles its in); as
 * the service changes (`active`) each decodes into its new name. The frame is the link to the
 * current service's page (named by its button label, `cta`): under the pointer or keyboard focus it
 * glitches again and the current name decodes in once more (`onHover`). Off, it fades and can't be
 * reached.
 */
export default function WhatWeDoNames({ on, active, services, onHover }) {
  // The pointer (or focus) on the frame, counted: each time it glitches and the name decodes again
  const [hovers, setHovers] = useState(0);
  const count = services.length;
  const current = services[active];
  const before = services[(active - 1 + count) % count];
  const after = services[(active + 1) % count];
  const hover = () => {
    if (!on) return;
    setHovers((value) => value + 1);
    onHover?.();
  };
  // The current name, unseen: what sizes the middle column of each row (it doesn't jitter as the name decodes)
  const sizer = (
    <span aria-hidden="true" className="invisible text-ticker [grid-area:1/1]">
      {current.name}
    </span>
  );

  return (
    <div
      inert={!on}
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-ticker h-ticker-frame-height translate-y-1/2 overflow-x-clip text-paper transition-opacity duration-150",
        on ? "opacity-100" : "opacity-0",
      )}
    >
      {/* The names, those either side fading out away from the middle (the link says the current one) */}
      <div aria-hidden="true" className={ROW}>
        <DecodeSwap
          text={on ? before.name : ""}
          className="justify-self-end mask-[linear-gradient(to_left,#000_25%,transparent)] text-ticker"
        />
        <span className={MIDDLE}>
          {sizer}
          <DecodeSwap text={on ? current.name : ""} replay={hovers} className="text-ticker [grid-area:1/1]" />
        </span>
        <DecodeSwap
          text={on ? after.name : ""}
          className="justify-self-start mask-[linear-gradient(to_right,#000_25%,transparent)] text-ticker"
        />
      </div>

      {/* The frame round the current one — the link to its page; its marks glitch in afresh each time */}
      <div className={ROW}>
        <Link
          href={current.href}
          aria-label={current.cta}
          onPointerEnter={hover}
          onFocus={(event) => event.target.matches(":focus-visible") && hover()}
          className={cn(
            "relative col-start-2 h-ticker-frame-height outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand",
            MIDDLE,
            "items-center",
            on && "pointer-events-auto",
          )}
        >
          {sizer}
          <span
            key={hovers}
            aria-hidden="true"
            className={cn("absolute inset-0", on && "motion-safe:animate-glitch-in")}
          >
            {CORNERS.map((corner) => (
              <span key={corner} className={cn("absolute size-2.5 border-paper md:size-3.5", corner)} />
            ))}
          </span>
        </Link>
      </div>
    </div>
  );
}
