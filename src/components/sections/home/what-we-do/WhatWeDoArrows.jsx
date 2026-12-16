"use client";

import { useState } from "react";
import { cn } from "@/utils/cn";

/**
 * The IGLOO clone's arrows (scenes/entry/Arrows.js): a line with a short barb up from its tip, 0.065
 * of its units long — drawn here in those units, ×1000 — and white
 */
const ARROW = { length: 65, barb: 13 };

/** Coming on they blink over 0.2 s (--animate-blink-in); again under the pointer, or as the service changes their way, `pulse` of that */
const BLINK = { pulse: 0.75 };

/** Out beside the shape — on phones, where it's as wide as the screen, in the page's gutters over it */
const SIDES = [
  {
    direction: -1,
    label: "Previous service",
    place: "left-gutter md:left-[calc(50%-var(--spacing-service-arrow-at)-var(--spacing-service-arrow))]",
  },
  {
    direction: 1,
    label: "Next service",
    place: "right-gutter md:right-auto md:left-[calc(50%+var(--spacing-service-arrow-at))]",
  },
];

/**
 * What we do's two arrows, beside the shape, as the clone's links room has them: pointing out from
 * it, as far out and as long as the clone's (globals.css --spacing-service-arrow-at,
 * --spacing-service-arrow), level with its middle (`level`, a share of the section's height — on phones
 * `phoneLevel`, where the shape sits higher). They
 * come on with the room's controls (`on`) — each only while there's a service its way (`ways`, by
 * direction) — blinking on as the clone's do, and go off the same way; an arrow blinks again as the
 * pointer comes onto it (`onHover`) or the service changes its way (`blinks`: a count for each
 * direction). Each moves the room on or back (`onChange(1 | −1)`).
 */
export default function WhatWeDoArrows({ on, ways = {}, level, phoneLevel = level, blinks, onChange, onHover }) {
  const lit = Object.fromEntries(SIDES.map(({ direction }) => [direction, on && ways[direction] !== false]));
  // Each arrow shown yet (by direction): nothing to blink off before
  const [shown, setShown] = useState({});
  if (SIDES.some(({ direction }) => lit[direction] && !shown[direction])) {
    setShown((current) => ({
      ...current,
      ...Object.fromEntries(SIDES.map(({ direction }) => [direction, current[direction] || lit[direction]])),
    }));
  }

  return (
    <div
      style={{ "--level": `${level * 100}%`, "--phone-level": `${phoneLevel * 100}%` }}
      className="pointer-events-none absolute inset-0"
    >
      {SIDES.map(({ direction, label, place }) => {
        const blink = blinks[direction] ?? 0;
        const arrowOn = lit[direction];
        return (
          <button
            key={direction}
            type="button"
            inert={!arrowOn}
            aria-label={label}
            onClick={() => onChange(direction)}
            onPointerEnter={() => onHover(direction)}
            className={cn(
              "pointer-events-auto absolute top-(--phone-level) flex w-service-arrow -translate-y-1/2 cursor-pointer items-center py-5 outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand md:top-(--level)",
              place,
            )}
          >
            {/* Its line through the middle of the box, so it's level with the shape's; the barb above */}
            <svg
              key={blink}
              viewBox={`-0.5 ${-ARROW.barb - 0.5} ${ARROW.length + 1} ${2 * ARROW.barb + 1}`}
              aria-hidden="true"
              style={blink > 0 ? { animationDuration: `${0.2 * BLINK.pulse}s` } : undefined}
              className={cn(
                "block w-full overflow-visible text-paper",
                direction < 0 && "-scale-x-100",
                arrowOn
                  ? "motion-safe:animate-blink-in"
                  : shown[direction]
                    ? "motion-safe:animate-blink-out"
                    : "opacity-0",
                !arrowOn && "motion-reduce:opacity-0",
              )}
            >
              <path
                d={`M0 0H${ARROW.length}M${ARROW.length} 0L${ARROW.length - ARROW.barb} ${-ARROW.barb}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
