"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import { siteConfig } from "@/config/site";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";
import { cn } from "@/utils/cn";
import { ENTER_FADE, enterSite } from "@/utils/entry";

/** The footer's letter SVGs (public/images/common/footer/) and their drawn sizes */
const LETTERS = { z: [313, 313], e: [331, 332], r: [66, 109], o: [90, 109] };

/** The word on the loading screen, spelt with the footer's letter SVGs */
const WORD = "zerror";

/** Out-of-step delays (s) so no two letters flicker together */
const DELAYS = [0, 0.7, 0.25, 1.1, 0.45, 0.9];

/** How long the screen takes to fade away once the visitor has entered (ms) */
const FADE = ENTER_FADE;

/** Its button's words */
const LABEL = "Enter the experience";

/** The words scramble in (text-scramble.js) as the button comes: `delay` (s) after, the clone's timings × `scale` */
const SCRAMBLE = { delay: 0.15, scale: 1.75 };

/** …and again, quicker, each time it's hovered */
const HOVER_SCRAMBLE = { scale: 1 };

/**
 * The loading screen, and the site's door: a full black screen with "zerror" in white — the
 * footer's letter SVGs in a row — each letter flickering, for as long as it's up. Once the window
 * has loaded (every image, font and script of the first page) its door comes in at the foot of the
 * screen — "Enter the experience", scrambling in, in a near-square black box with a still 1px
 * border; on hover the words scramble again and the brand's blue glows round all four sides, the
 * box staying black (no shine across it, no light running round the border): its own button rather
 * than the site's one (the user, 2026-12-16); the site only opens when the visitor presses it — the screen fades away and the page
 * plays what it opens with (src/utils/entry.js) — and the site's sound comes on with it (the user,
 * 2026-12-12: the press is the click a browser needs before it lets sound start; Sound: On / Off,
 * bottom right, turns it off again). Until then the word just goes on flickering.
 *
 * Server-rendered, so it covers the page from the first paint. Till the visitor enters, the page
 * behind it is out of reach (inert) and Lenis is held still.
 */
export default function Loader() {
  const rootRef = useRef(null);
  const labelRef = useRef(null);
  const scrambleRef = useRef(null); // the words' scramble, while motion is allowed
  const [state, setState] = useState("loading"); // loading → ready → leaving → gone
  const closed = state === "loading" || state === "ready";
  const loaded = state !== "loading";

  // The button's words: hidden till it comes, then scrambled in (at once with reduced motion)
  useGSAP(
    () => {
      if (!loaded) return;
      const scramble = createScramble(labelRef.current);
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        scramble.show(SCRAMBLE);
        scrambleRef.current = scramble;
        return () => (scrambleRef.current = null);
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        scramble.set(true);
      });
      return () => mm.revert();
    },
    { scope: labelRef, dependencies: [loaded] },
  );

  // Hovered: the words scramble again
  function rescramble() {
    scrambleRef.current?.show(HOVER_SCRAMBLE);
  }

  // The page behind it: out of reach, and still, till the visitor enters
  useEffect(() => {
    if (!closed) return undefined;
    const root = rootRef.current;
    const behind = [...root.parentElement.children].filter((element) => element !== root && !element.inert);
    behind.forEach((element) => (element.inert = true));
    window.lenis?.stop();
    return () => {
      behind.forEach((element) => (element.inert = false));
      window.lenis?.start();
    };
  }, [closed]);

  // Its button comes once the window has loaded
  useEffect(() => {
    const ready = () => setState((current) => (current === "loading" ? "ready" : current));
    if (document.readyState === "complete") ready();
    else window.addEventListener("load", ready, { once: true });
    return () => window.removeEventListener("load", ready);
  }, []);

  // Entered: the screen fades away, then goes
  useEffect(() => {
    if (state !== "leaving") return undefined;
    const timer = setTimeout(() => setState("gone"), FADE);
    return () => clearTimeout(timer);
  }, [state]);

  function enter() {
    // In the press itself: a browser only lets sound start from a click
    siteSound.setOn(true);
    enterSite();
    setState("leaving");
  }

  if (state === "gone") return null;

  return (
    <div
      ref={rootRef}
      data-lenis-prevent
      className={cn(
        "fixed inset-0 z-100 center bg-void transition-opacity duration-600",
        state === "leaving" && "pointer-events-none opacity-0",
      )}
    >
      <p role="status" className="sr-only">
        {state === "loading" ? "Loading" : ""}
      </p>
      <div role="img" aria-label={siteConfig.name} className="flex items-center gap-2">
        {[...WORD].map((letter, i) => (
          <Image
            key={i}
            src={`/images/common/footer/${letter}.svg`}
            alt=""
            width={LETTERS[letter][0]}
            height={LETTERS[letter][1]}
            unoptimized
            priority
            style={{ animationDelay: `${DELAYS[i % DELAYS.length]}s` }}
            className="h-10 w-auto animate-loader-flicker motion-reduce:animate-none"
          />
        ))}
      </div>

      {/* Below the word, in the middle: in once the site has loaded */}
      <div
        className={cn(
          "absolute bottom-24 left-1/2 -translate-x-1/2 transition duration-700 ease-out-expo md:bottom-32",
          state === "loading" && "invisible translate-y-3 opacity-0",
        )}
      >
        <button
          type="button"
          onClick={enter}
          onMouseEnter={rescramble}
          onFocus={rescramble}
          disabled={state === "loading"}
          className="group inline-flex rounded-sm bg-paper/20 p-px font-mono text-eyebrow tracking-widest whitespace-nowrap text-paper transition duration-500 ease-out-expo hover:bg-paper/40 hover:shadow-brand-glow focus-visible:bg-paper/40 focus-visible:shadow-brand-glow focus-visible:outline-none active:scale-97 disabled:pointer-events-none"
        >
          <span ref={labelRef} className="relative rounded-xs bg-void px-3.5 py-1.5 md:px-4 md:py-2">
            <ScrambleText lines={[LABEL]} />
          </span>
        </button>
      </div>
    </div>
  );
}
