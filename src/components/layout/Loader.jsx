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
 * The name's definition (the copy deck, 2026-12-18), set as a dictionary entry: the headword, its
 * part of speech, what it's made of, then what it means
 */
const HEADWORD = "zerror";
const SENSE = "(n)"; // a noun, set superscript after the headword
const ETYMOLOGY = "zero + error.";
const MEANING = [
  "A studio that starts every project at zero.",
  "No themes. No kits. Nothing borrowed.",
  "The only error you'll find is in our name.",
];

/** The button under the entry (the copy deck: "Start from zero") */
const LABEL = "Start from zero";

/**
 * The whole entry scrambles in in one go (the user, 2026-12-19: "all the things will come in a single
 * shot… and be there"): `start` (s) in, every line at once, over the scramble's timings × `scale`
 * (text-scramble.js), and then it stays
 */
const TYPE = { start: 0.35, scale: 1.2 };

/**
 * The loading screen, and the site's first words (the copy deck, 2026-12-18): on black, everything
 * centred, the name's definition as a dictionary entry — "zerror", noun; "zero + error."; the three
 * lines of what it means — scrambling in all at once and staying, and under it the site's button,
 * "Start from zero", there from the first paint (the user, 2026-12-19). Pressing it turns the music
 * on (the press is the gesture a browser needs before sound may start; Sound: On / Off, bottom right,
 * turns it off) and opens the site — the screen fades and the page plays what it opens with
 * (src/utils/entry.js) — as soon as the window has loaded (every image, font and script of the first
 * page): straight away, or the moment it has. A tap, click or key press while the entry scrambles in
 * shows it whole. Every load plays it again.
 *
 * Server-rendered, so it covers the page from the first paint. Till it goes, the page behind it is
 * out of reach (inert) and Lenis is held still.
 */
export default function Loader() {
  const rootRef = useRef(null);
  const linesRef = useRef([]);
  const skipRef = useRef(null);
  const [read, setRead] = useState(false); // the entry in
  const [loaded, setLoaded] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [state, setState] = useState("open"); // open → leaving → gone
  const closed = state === "open";

  // The entry: scrambling in all at once — or there at once (reduced motion)
  useGSAP(
    () => {
      const scrambles = linesRef.current.map((line) => createScramble(line));
      const all = () => {
        scrambles.forEach((scramble) => scramble.set(true));
        setRead(true);
      };
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const typing = gsap.delayedCall(TYPE.start, () =>
          scrambles.forEach((scramble) => scramble.show({ scale: TYPE.scale })),
        );
        const done = gsap.delayedCall(TYPE.start + 0.75 * TYPE.scale, () => setRead(true));
        skipRef.current = () => {
          typing.kill();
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

  // A tap, a click or a key shows the entry whole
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

  // Pressed: the music on, in the press itself (a browser only lets sound start from one); the screen
  // fades — the site opens — then goes, now or once the window has loaded
  function press() {
    siteSound.setOn(true);
    setPressed(true);
    const open = () => {
      enterSite();
      setState("leaving");
    };
    if (document.readyState === "complete") open();
    else window.addEventListener("load", open, { once: true });
  }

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
      {/* The entry: headword and part of speech, what it's made of, what it means */}
      <div className="flex max-w-3xl flex-col items-center text-paper">
        <p className="flex items-start gap-1.5 md:gap-2">
          <span ref={(element) => (linesRef.current[0] = element)} className="primary-font text-display">
            <ScrambleText lines={[HEADWORD]} />
          </span>
          <span ref={(element) => (linesRef.current[1] = element)} className="mt-1 font-mono text-caption text-mist md:mt-3 md:text-body-lg">
            <ScrambleText lines={[SENSE]} />
          </span>
        </p>
        <p ref={(element) => (linesRef.current[2] = element)} className="mt-4 font-mono text-body-lg md:mt-5">
          <ScrambleText lines={[ETYMOLOGY]} />
        </p>
        <p ref={(element) => (linesRef.current[3] = element)} className="mt-6 text-body-lg text-mist md:mt-8">
          <ScrambleText lines={MEANING} />
        </p>
      </div>
      <div className="mt-10 md:mt-12">
        <Button onClick={press} disabled={pressed}>
          {LABEL}
        </Button>
      </div>
    </div>
  );
}
