"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import ScrambleText from "@/components/ui/ScrambleText";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";
import { cn } from "@/utils/cn";
import { ENTER_FADE, enterSite } from "@/utils/entry";

/**
 * The name's definition (the copy deck, 2026-12-18), one line at a time in the same place: the
 * headword with its part of speech, then the four lines of it
 */
const LINES = [
  "zerror",
  "zero + error.",
  "A studio that starts every project at zero.",
  "No themes. No kits. Nothing borrowed.",
  "The only error you'll find is in our name.",
];

/** The button under the lines (the copy deck: "Start from zero") */
const LABEL = "Start from zero";

/**
 * One line at a time (the user, 2026-12-18: "only one single line… its words scrambled into the
 * next"): the first `start` (s) in, each next `step` after the one before — the line on screen
 * scrambles out (× `outScale`) and the next scrambles in over it `after` s later (× `scale`,
 * text-scramble.js: its glyphs settle in 0.75 s × scale); the last one stays, and the button comes
 */
const TYPE = { start: 0.35, step: 1.6, scale: 1.2, outScale: 0.6, after: 0.15 };

/** How long the last line takes to settle once it starts (s) */
const SETTLE = TYPE.after + 0.75 * TYPE.scale;

/**
 * The loading screen, and the site's first words (the copy deck, 2026-12-18): on black, everything
 * centred, the name's definition in one big line, each phrase scrambling into the next in the same
 * place — "zerror (n.)", then "zero + error." and the three lines after it — and under it the site's button, "Start from zero" (the user,
 * 2026-12-18), once the last line is in and the window has loaded (every image, font and script of
 * the first page). Pressing it opens the site — the screen fades and the page plays what it opens
 * with (src/utils/entry.js) — and turns the music on (the press is the gesture a browser needs before
 * sound may start; Sound: On / Off, bottom right, turns it off). A tap, click or key press while the
 * lines change skips to the last. Every load plays it from the first line.
 *
 * Server-rendered, so it covers the page from the first paint. Till it goes, the page behind it is
 * out of reach (inert) and Lenis is held still.
 */
export default function Loader() {
  const rootRef = useRef(null);
  const linesRef = useRef([]);
  const skipRef = useRef(null);
  const [read, setRead] = useState(false); // every line in
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState("open"); // open → leaving → gone
  const closed = state === "open";

  // The lines: typed in one by one — or there at once (seen this visit, reduced motion)
  useGSAP(
    () => {
      const scrambles = linesRef.current.map((line) => createScramble(line));
      const last = scrambles.length - 1;
      const all = () => {
        scrambles.forEach((scramble, i) => scramble.set(i === last));
        setRead(true);
      };
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Each line in, the one before it going as it comes — the same place, one line on screen
        const typing = scrambles.map((scramble, i) =>
          gsap.delayedCall(TYPE.start + i * TYPE.step, () => {
            scrambles[i - 1]?.hide({ scale: TYPE.outScale });
            scramble.show({ delay: i ? TYPE.after : 0, scale: TYPE.scale });
          }),
        );
        const done = gsap.delayedCall(TYPE.start + last * TYPE.step + SETTLE, () => setRead(true));
        skipRef.current = () => {
          typing.forEach((call) => call.kill());
          done.kill();
          all();
        };
        return () => (skipRef.current = null);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => all());
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  // A tap, a click or a key skips to the last line
  useEffect(() => {
    if (read) return undefined;
    const skip = () => skipRef.current?.();
    window.addEventListener("pointerdown", skip);
    window.addEventListener("keydown", skip);
    return () => {
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [read]);

  // The page behind it: out of reach, and still, till the screen goes — all but the sound toggle,
  // which sits above it meanwhile (the while-loading variant)
  useEffect(() => {
    if (!closed) return undefined;
    const root = rootRef.current;
    const behind = [...root.parentElement.children].filter(
      (element) => element !== root && !element.inert && !element.hasAttribute("data-sound-toggle"),
    );
    behind.forEach((element) => (element.inert = true));
    document.documentElement.setAttribute("data-loading", "");
    window.lenis?.stop();
    return () => {
      behind.forEach((element) => (element.inert = false));
      document.documentElement.removeAttribute("data-loading");
      window.lenis?.start();
    };
  }, [closed]);

  // The window has loaded
  useEffect(() => {
    const ready = () => setLoaded(true);
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    return () => window.removeEventListener("load", ready);
  }, []);

  // Pressed: the music on (in the press itself — a browser only lets sound start from one), the
  // screen fades — the site opens — then goes
  function enter() {
    siteSound.setOn(true);
    enterSite();
    setState("leaving");
  }
  const ready = read && loaded;

  useEffect(() => {
    if (state !== "leaving") return undefined;
    const timer = setTimeout(() => setState("gone"), ENTER_FADE);
    return () => clearTimeout(timer);
  }, [state]);

  if (state === "gone") return null;

  return (
    <div
      ref={rootRef}
      data-lenis-prevent
      className={cn(
        "fixed inset-0 z-100 flex flex-col items-center justify-center bg-void px-gutter text-center transition-opacity duration-600",
        state === "leaving" && "pointer-events-none opacity-0",
      )}
    >
      <p role="status" className="sr-only">
        {loaded ? "" : "Loading"}
      </p>
      {/* Every line in the same place (one grid cell), one shown at a time */}
      <p className="grid max-w-4xl text-title text-paper md:text-h3">
        {LINES.map((line, i) => (
          <span key={line} ref={(element) => (linesRef.current[i] = element)} className="[grid-area:1/1]">
            <ScrambleText lines={[line]} />
          </span>
        ))}
      </p>
      <div
        className={cn(
          "mt-10 transition duration-700 ease-out-expo md:mt-12",
          !ready && "invisible translate-y-3 opacity-0",
        )}
      >
        <Button onClick={enter} disabled={!ready}>
          {LABEL}
        </Button>
      </div>
    </div>
  );
}
