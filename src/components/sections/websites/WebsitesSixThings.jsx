"use client";

import { useRef, useState } from "react";
import { sixThings } from "@/data/sixThings";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** The steps' pixel icons, 11 × 11 — "#" on, "." off */
const ICONS = {
  cursor: [
    "..#........",
    "..##.......",
    "..###......",
    "..####.....",
    "..#####....",
    "..######...",
    "..#######..",
    "..####.....",
    "..##.##....",
    "..#...##...",
    ".......#...",
  ],
  terminal: [
    "...........",
    ".#########.",
    ".#########.",
    ".#.......#.",
    ".#.#.....#.",
    ".#..#....#.",
    ".#.#..##.#.",
    ".#.......#.",
    ".#########.",
    "...........",
    "...........",
  ],
  arrow: [
    "...........",
    "...........",
    ".....##....",
    "......##...",
    ".......##..",
    ".#.##.####.",
    ".......##..",
    "......##...",
    ".....##....",
    "...........",
    "...........",
  ],
  search: [
    "...........",
    "..####.....",
    ".##..##....",
    ".#....#....",
    ".#....#....",
    ".##..##....",
    "..####.....",
    "......##...",
    ".......##..",
    "........##.",
    "...........",
  ],
  check: [
    "...........",
    "...........",
    "........##.",
    ".......##..",
    ".##...##...",
    "..##.##....",
    "...###.....",
    "....#......",
    "...........",
    "...........",
    "...........",
  ],
  servers: [
    "...........",
    "...........",
    ".#########.",
    ".#.#######.",
    ".#########.",
    "...........",
    ".#########.",
    ".#.#######.",
    ".#########.",
    "...........",
    "...........",
  ],
};

const GRID = 11;

/** Ticks round the dial; each step fills its share */
const TICKS = 96;
const PER_STEP = TICKS / sixThings.length;

/** Milliseconds between neighbouring ticks as the fill sweeps round, and the longest a pixel waits to flip */
const TICK_STEP = 14;
const PIXEL_SPREAD = 320;

/** A steady pseudo-random 0–1 for an index — integer maths, so the server and the browser agree */
function noise(index) {
  let h = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * The dial: ticks round a thin ring, from 12 o'clock clockwise. The first `filled` are dark, each
 * its own length like a waveform; the rest faint and short. When the fill changes, the ticks
 * between `from` (where it was) and `filled` turn one after another, so it sweeps round.
 */
function Dial({ filled, from }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className="absolute inset-0 size-full">
      <circle r="80" fill="none" strokeWidth="0.5" className="stroke-ink/10" />
      {Array.from({ length: TICKS }, (_, index) => {
        const on = index < filled;
        const wait = on ? Math.max(0, index - from) : Math.max(0, from - 1 - index);
        const length = 5 + noise(index) * 9;
        return (
          <g key={index} transform={`rotate(${(index / TICKS) * 360})`}>
            <rect
              x="-0.5"
              y={-(86 + length)}
              width="1"
              height={length}
              style={{ transitionDelay: `${wait * TICK_STEP}ms` }}
              className={cn(
                "origin-bottom transition-[fill,scale] duration-500 ease-out-expo [transform-box:fill-box]",
                on ? "fill-ink" : "scale-y-40 fill-ink/20",
              )}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** A pixel icon on its grid of faint dots; switching icons, its pixels flip one by one in a scattered order */
function Glyph({ rows }) {
  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden="true" className="relative w-2/5">
      {rows.flatMap((row, r) =>
        [...row].map((char, c) => {
          const index = r * GRID + c;
          return (
            <g key={index}>
              <rect x={c + 0.42} y={r + 0.42} width="0.16" height="0.16" className="fill-ink/25" />
              <rect
                x={c + 0.1}
                y={r + 0.1}
                width="0.8"
                height="0.8"
                rx="0.05"
                style={{ transitionDelay: `${Math.round(noise(index + 1000) * PIXEL_SPREAD)}ms` }}
                className={cn(
                  "origin-center fill-ink/85 transition-[scale,opacity] duration-300 ease-out-expo [transform-box:fill-box]",
                  char === "#" ? "scale-100 opacity-100" : "scale-0 opacity-0",
                )}
              />
            </g>
          );
        }),
      )}
    </svg>
  );
}

/**
 * Six things. Every site. — a white section read one step at a time (src/data/sixThings.js): the
 * dial holds still on the left (on phones, at the top) while the six things scroll by on the
 * right. The one crossing the middle of the screen is the open step: its heading darkens and its
 * line shows beside it, the dial fills another sixth — sweeping round, or back on the way up —
 * and the icon's pixels flip over to the step's own.
 */
export default function WebsitesSixThings() {
  const listRef = useRef(null);
  // The open step, and the one before it — where the dial's sweep starts from
  const [step, setStep] = useState({ active: 0, from: 0 });

  useGSAP(
    () => {
      [...listRef.current.children].forEach((item, index) => {
        ScrollTrigger.create({
          trigger: item,
          start: "top center",
          end: "bottom center",
          onToggle: ({ isActive }) => {
            if (isActive)
              setStep((current) => (current.active === index ? current : { active: index, from: current.active }));
          },
        });
      });
    },
    { scope: listRef },
  );

  const { active, from } = step;

  return (
    <section className="relative bg-paper text-ink">
      <div className="container pt-stack">
        <h2 className="flex items-center gap-3 secondary-font text-caption" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          Six things. Every site.
        </h2>
      </div>

      <div className="container grid md:grid-cols-2">
        {/* The dial: held under the header on phones, in the middle of the screen from md up */}
        <div className="sticky top-header z-10 flex justify-center self-start bg-paper py-grid md:top-0 md:h-svh md:items-center md:bg-transparent md:py-0">
          <div className="relative center size-56 md:size-80">
            <Dial filled={(active + 1) * PER_STEP} from={(from + 1) * PER_STEP} />
            <Glyph rows={ICONS[sixThings[active].icon]} />
          </div>
        </div>

        {/* A step each, a step's room above the first and below the last so each can reach the middle */}
        <ol ref={listRef} className="pb-step md:py-step">
          {sixThings.map((thing, index) => {
            const open = index === active;
            return (
              <li
                key={thing.title}
                className="grid h-step content-center gap-2 md:grid-cols-2 md:items-center md:gap-grid"
              >
                <h3
                  data-heading-effect
                  className={cn(
                    "h4 leading-tight uppercase transition-colors duration-500",
                    open ? "text-ink" : "text-ink/30",
                  )}
                >
                  {thing.title}
                </h3>
                <p
                  className={cn(
                    "max-w-2xs text-caption text-muted transition-opacity duration-500",
                    !open && "md:opacity-0",
                  )}
                >
                  {thing.text}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
