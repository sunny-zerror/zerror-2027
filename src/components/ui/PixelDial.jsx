import { cn } from "@/utils/cn";

/** The pixel icons, 11 × 11 — "#" on, "." off. Lists name theirs (src/data/sixThings.js, disciplines.js) */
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
  /** "Aa": a typeface, as in a brand's guidelines */
  type: [
    "...........",
    "...........",
    ".###.......",
    "#...#......",
    "#...#..##..",
    "#####....#.",
    "#...#..###.",
    "#...#.#..#.",
    "#...#..###.",
    "...........",
    "...........",
  ],
  /** A speech bubble, typing */
  chat: [
    "...........",
    "..#######..",
    ".#.......#.",
    ".#.......#.",
    ".#.#.#.#.#.",
    ".#.......#.",
    ".#.......#.",
    "..#######..",
    "...#.......",
    "..#........",
    "...........",
  ],
  target: [
    "...........",
    "...#####...",
    "..#.....#..",
    ".#..###..#.",
    ".#.#...#.#.",
    ".#.#.#.#.#.",
    ".#.#...#.#.",
    ".#..###..#.",
    "..#.....#..",
    "...#####...",
    "...........",
  ],
  /** Three bars climbing */
  growth: [
    "...........",
    "........##.",
    "........##.",
    ".....##.##.",
    ".....##.##.",
    "..##.##.##.",
    "..##.##.##.",
    "..##.##.##.",
    "..##.##.##.",
    ".#########.",
    "...........",
  ],
};

const GRID = 11;

/** Ticks round the dial; each step fills its share */
const TICKS = 96;

/** Milliseconds between neighbouring ticks as the fill sweeps round, and the longest a pixel waits to flip */
const TICK_STEP = 14;
const PIXEL_SPREAD = 320;

/**
 * The dial's colours: "ink" on a light section (Six things), "paper" on night (Five disciplines) —
 * there light shows up more, so the ticks still to come and the grid's dots are fainter, and the
 * icon is full white
 */
const TONES = {
  ink: { ring: "stroke-ink/10", on: "fill-ink", off: "fill-ink/20", dot: "fill-ink/25", pixel: "fill-ink/85" },
  paper: { ring: "stroke-paper/10", on: "fill-paper", off: "fill-paper/30", dot: "fill-paper/15", pixel: "fill-paper" },
};

/** A steady pseudo-random 0–1 for an index — integer maths, so the server and the browser agree */
function noise(index) {
  let h = Math.imul(index ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * The dial: ticks round a thin ring, from 12 o'clock clockwise. The first `filled` are lit, each
 * its own length like a waveform; the rest faint and short. When the fill changes, the ticks
 * between `from` (where it was) and `filled` turn one after another, so it sweeps round.
 */
function Dial({ filled, from, colors }) {
  return (
    <svg viewBox="-100 -100 200 200" aria-hidden="true" className="absolute inset-0 size-full">
      <circle r="80" fill="none" strokeWidth="0.5" className={colors.ring} />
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
              style={{ transitionDelay: `${Math.round(wait * TICK_STEP)}ms` }}
              className={cn(
                "origin-bottom transition-[fill,scale] duration-500 ease-out-expo transform-fill",
                on ? colors.on : `scale-y-40 ${colors.off}`,
              )}
            />
          </g>
        );
      })}
    </svg>
  );
}

/** A pixel icon on its grid of faint dots; switching icons, its pixels flip one by one in a scattered order */
function Glyph({ rows, colors, className = "relative w-2/5" }) {
  return (
    <svg viewBox={`0 0 ${GRID} ${GRID}`} aria-hidden="true" className={className}>
      {rows.flatMap((row, r) =>
        [...row].map((char, c) => {
          const index = r * GRID + c;
          return (
            <g key={index}>
              <rect x={c + 0.42} y={r + 0.42} width="0.16" height="0.16" className={colors.dot} />
              <rect
                x={c + 0.1}
                y={r + 0.1}
                width="0.8"
                height="0.8"
                rx="0.05"
                style={{ transitionDelay: `${Math.round(noise(index + 1000) * PIXEL_SPREAD)}ms` }}
                className={cn(
                  `origin-center ${colors.pixel} transition-[scale,opacity] duration-300 ease-out-expo transform-fill`,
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

/** An `icon` (ICONS) on its own, without the dial — sized with `className` (Six things' list for reduced motion) */
export function PixelGlyph({ icon, tone = "ink", className }) {
  return <Glyph rows={ICONS[icon]} colors={TONES[tone]} className={cn("block shrink-0", className)} />;
}

/**
 * A dial filled to the open step, `step` of `steps` (counting from 0), round its `icon` (ICONS) —
 * as in Six things and Five disciplines, which find the step with useActiveStep (src/lib). Moving
 * from step `from`, the fill sweeps round and the icon's pixels flip over to the new one. Size it
 * with `className`; `tone` suits the section's colours (TONES).
 */
export default function PixelDial({ icon, step, from, steps, tone = "ink", className }) {
  const perStep = TICKS / steps;
  const colors = TONES[tone];

  return (
    <div className={cn("relative center", className)}>
      <Dial filled={(step + 1) * perStep} from={(from + 1) * perStep} colors={colors} />
      <Glyph rows={ICONS[icon]} colors={colors} />
    </div>
  );
}
