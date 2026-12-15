"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { siteSound } from "@/lib/audio/site-sound";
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

/**
 * The loading screen, and the site's door: a full black screen with "zerror" in white — the
 * footer's letter SVGs in a row — each letter flickering, for as long as it's up. Once the window
 * has loaded (every image, font and script of the first page) the site's button comes in at the
 * foot of the screen; the site only opens when the visitor presses it — the screen fades away and the page
 * plays what it opens with (src/utils/entry.js) — and the site's sound comes on with it (the user,
 * 2026-12-12: the press is the click a browser needs before it lets sound start; Sound: On / Off,
 * bottom right, turns it off again). Until then the word just goes on flickering.
 *
 * Server-rendered, so it covers the page from the first paint. Till the visitor enters, the page
 * behind it is out of reach (inert) and Lenis is held still.
 */
export default function Loader() {
  const rootRef = useRef(null);
  const [state, setState] = useState("loading"); // loading → ready → leaving → gone
  const closed = state === "loading" || state === "ready";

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
      <div role="img" aria-label={siteConfig.name} className="flex items-center gap-2 md:gap-3">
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

      {/* At the foot of the screen, in the middle: in once the site has loaded */}
      <div
        className={cn(
          "absolute bottom-8 left-1/2 -translate-x-1/2 transition duration-700 ease-out-expo",
          state === "loading" && "invisible translate-y-3 opacity-0",
        )}
      >
        <Button size="sm" onClick={enter} disabled={state === "loading"}>
          Start the journey
        </Button>
      </div>
    </div>
  );
}
