"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/utils/cn";

/** The scramble's glyphs (docs/home-r83-storyboard.md) */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#*/<>_=+%&@?[]{}|~^-:;";

/** How long it scrambles out and fades before it's gone (ms), and the glitch once it's in */
const OUT = 300;
const GLITCH = 220;

/** A glyph for a letter on a frame: changes every frame, the same on every render of that frame */
const glyph = (index, frame) =>
  GLYPHS[((Math.imul(index + 1, 2654435761) ^ Math.imul(frame + 7, 2246822519)) >>> 0) % GLYPHS.length];

/**
 * Text that decodes in (the Home hero's corner lines): while `play` is on, its letters type in one
 * every `speed` ms after `delay`, behind a front of `front` letters flickering through random
 * glyphs in pale blue that lock in white; once it's all in, a short glitch. When `play` goes off it
 * scrambles out and fades. Each line is its own line; the whole text is there for screen readers
 * and search all along. With reduced motion it simply fades in and out.
 */
export default function DecodeText({ lines, play, speed = 34, delay = 0, front = 5, className, lineClassName }) {
  const calm = usePrefersReducedMotion();
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  const [state, setState] = useState({ count: 0, frame: 0, leaving: false, glitch: false });

  useEffect(() => {
    if (calm) return;
    let raf = 0;
    let timer = 0;

    if (play) {
      const start = performance.now() + delay;
      const type = (now) => {
        const typed = Math.max(0, Math.floor((now - start) / speed));
        const done = typed >= total + front;
        setState((current) => ({
          count: Math.min(typed, total),
          frame: current.frame + 1,
          leaving: false,
          glitch: done,
        }));
        if (!done) raf = requestAnimationFrame(type);
        else timer = window.setTimeout(() => setState((current) => ({ ...current, glitch: false })), GLITCH);
      };
      raf = requestAnimationFrame(type);
    } else {
      // Out: what's in scrambles while it fades, then it's empty
      const start = performance.now();
      const out = (now) => {
        const done = now - start >= OUT;
        setState((current) =>
          done
            ? { count: 0, frame: current.frame + 1, leaving: false, glitch: false }
            : { ...current, frame: current.frame + 1, leaving: current.count > 0 },
        );
        if (!done) raf = requestAnimationFrame(out);
      };
      raf = requestAnimationFrame(out);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [play, calm, total, speed, delay, front]);

  const count = calm ? (play ? total : 0) : state.count;
  const { frame, leaving, glitch } = state;
  let index = 0;

  return (
    <span
      className={cn(
        "relative block transition-opacity",
        calm ? "duration-500" : "duration-300",
        ((calm && !play) || leaving) && "opacity-0",
        className,
      )}
    >
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden="true" className={cn("block", glitch && "animate-glitch")}>
        {lines.map((line, lineIndex) => (
          <span key={lineIndex} className={cn("block", lineClassName)}>
            {[...line].map((char, charIndex) => {
              const at = index++;
              if (char === " ") return " ";
              const locked = at < count && !leaving;
              const scrambling = !calm && ((!locked && play && at < count + front) || (leaving && at < count));
              return (
                <span key={charIndex} className={cn(!locked && !scrambling && "opacity-0", scrambling && "text-glint")}>
                  {scrambling ? glyph(at, frame) : char}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </span>
  );
}
