"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/utils/cn";

/** The scramble's glyphs */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#*/<>_=+%&@?[]{}|~^-:;";

/** A glyph for a letter on a frame: changes every frame, the same on every render of that frame */
const glyph = (index, frame) =>
  GLYPHS[((Math.imul(index + 1, 2654435761) ^ Math.imul(frame + 7, 2246822519)) >>> 0) % GLYPHS.length];

/** How many letters two texts share from the start */
const sharedStart = (a, b) => {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) n++;
  return n;
};

/**
 * Text that changes letter by letter (What we do's button label): when `text` changes, what stays
 * the same holds still and, from the first letter that differs, each letter flickers through
 * glyphs in pale blue a moment — `front` letters ahead — and locks in as the new text's, one every
 * `speed` ms, left to right. Screen readers get the new text at once; with reduced motion it simply
 * changes. A new `replay` (any value — a count, say) decodes the text in again from nothing.
 */
export default function DecodeSwap({ text, speed = 40, front = 3, replay, className }) {
  const calm = usePrefersReducedMotion();
  // `from` → `to`: how many of the changing letters are in (`typed`), and the frame for the glyphs
  const [state, setState] = useState({ from: text, to: text, typed: 0, frame: 0, replay });

  // A new text: decode from what's showing now — or, asked to replay, from nothing
  if (state.to !== text || state.replay !== replay) {
    const from = state.replay !== replay ? "" : state.to;
    setState({ from, to: text, typed: 0, frame: state.frame, replay });
  }

  const keep = sharedStart(state.from, state.to);
  const length = Math.max(state.from.length, state.to.length);
  const done = calm || state.from === state.to || state.typed >= length - keep;

  // The letters lock in, counted from when the new text came; it starts over for each new text
  useEffect(() => {
    if (done) return;
    const start = performance.now();
    let raf = 0;
    const step = (now) => {
      const typed = Math.floor((now - start) / speed);
      setState((current) => ({ ...current, typed, frame: current.frame + 1 }));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [state.to, state.replay, done, speed]);

  return (
    <span className={cn("block", className)}>
      <span className="sr-only">{state.to}</span>
      <span aria-hidden="true">
        {done
          ? state.to
          : Array.from({ length }, (_, index) => {
              if (index < keep) return state.to[index];
              const at = index - keep;
              if (at < state.typed) return state.to[index] ?? "";
              if (at < state.typed + front && index < state.to.length && state.to[index] !== " ") {
                return (
                  <span key={index} className="text-glint">
                    {glyph(index, state.frame)}
                  </span>
                );
              }
              return state.from[index] ?? "";
            })}
      </span>
    </span>
  );
}
