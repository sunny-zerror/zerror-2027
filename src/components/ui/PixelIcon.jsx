import { cn } from "@/utils/cn";

/** Four 10×10 pixel patterns, each the last shifted a step: shown in turn, they shimmer */
const FRAMES = [
  "M3 8H1v2h2V8ZM5 6H3v2h2V6ZM7 8H5v2h2V8ZM9 6H7v2h2V6ZM7 4H5v2h2V4ZM3 4H1v2h2V4ZM9 2H7v2h2V2ZM5 2H3v2h2V2ZM7 0H5v2h2V0ZM10 8H9v2h1V8ZM10 4H9v2h1V4ZM10 0H9v2h1V0ZM3 0H1v2h2V0ZM1 6H0v2h1V6ZM1 2H0v2h1V2Z",
  "M4 8H2v2h2V8ZM6 6H4v2h2V6ZM8 8H6v2h2V8ZM10 6H8v2h2V6ZM8 4H6v2h2V4ZM4 4H2v2h2V4ZM10 2H8v2h2V2ZM6 2H4v2h2V2ZM8 0H6v2h2V0ZM4 0H2v2h2V0ZM2 6H0v2h2V6ZM2 2H0v2h2V2Z",
  "M1 8H0v2h1V8ZM3 6H1v2h2V6ZM5 8H3v2h2V8ZM9 8H7v2h2V8ZM7 6H5v2h2V6ZM5 4H3v2h2V4ZM9 4H7v2h2V4ZM1 4H0v2h1V4ZM7 2H5v2h2V2ZM3 2H1v2h2V2ZM10 6H9v2h1V6ZM10 2H9v2h1V2ZM5 0H3v2h2V0ZM1 0H0v2h1V0ZM9 0H7v2h2V0Z",
  "M2 8H0v2h2V8ZM4 6H2v2h2V6ZM6 8H4v2h2V8ZM10 8H8v2h2V8ZM8 6H6v2h2V6ZM6 4H4v2h2V4ZM10 4H8v2h2V4ZM2 4H0v2h2V4ZM8 2H6v2h2V2ZM4 2H2v2h2V2ZM6 0H4v2h2V0ZM2 0H0v2h2V0ZM10 0H8v2h2V0Z",
];

/** A shimmering pixel glyph in the text colour — marks menu links on hover (the pixel-frame keyframes in globals.css) */
export default function PixelIcon({ className }) {
  return (
    <svg viewBox="0 0 10 10" fill="currentColor" aria-hidden="true" className={cn("size-2.5 shrink-0", className)}>
      {FRAMES.map((d, i) => (
        <path
          key={d}
          d={d}
          style={{ animationDelay: `${i * 0.1}s` }}
          // With reduced motion the loop stops and the last pattern stays
          className={cn("animate-pixel-frame opacity-0", i === FRAMES.length - 1 && "motion-reduce:opacity-100")}
        />
      ))}
    </svg>
  );
}
