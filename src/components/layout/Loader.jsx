"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/** The footer's letter SVGs (public/images/common/footer/) and their drawn sizes */
const LETTERS = { z: [313, 313], e: [331, 332], r: [66, 109], o: [90, 109] };

/** The word on the loading screen, spelt with the footer's letter SVGs */
const WORD = "zerror";

/** Out-of-step delays (s) so no two letters flicker together */
const DELAYS = [0, 0.7, 0.25, 1.1, 0.45, 0.9];

/** How long the screen takes to fade away once the site has loaded (ms) */
const FADE = 600;

/**
 * The loading screen: a full black screen with "zerror" in white — the footer's letter SVGs in a
 * row — each letter flickering, until the window has loaded (every image, font and script of the
 * first page). Server-rendered, so it covers the page from the first paint; Lenis is held still
 * while it shows.
 */
export default function Loader() {
  const [state, setState] = useState("on"); // on → leaving → gone

  useEffect(() => {
    window.lenis?.stop();
    let timer = 0;
    const done = () => {
      setState("leaving");
      timer = setTimeout(() => {
        setState("gone");
        window.lenis?.start();
      }, FADE);
    };
    if (document.readyState === "complete") done();
    else window.addEventListener("load", done, { once: true });
    return () => {
      window.removeEventListener("load", done);
      clearTimeout(timer);
    };
  }, []);

  if (state === "gone") return null;

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`fixed inset-0 z-100 flex items-center justify-center bg-void transition-opacity duration-600 ${
        state === "leaving" ? "pointer-events-none opacity-0" : ""
      }`}
    >
      <div className="flex items-center gap-2 md:gap-3">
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
            className="h-10 w-auto animate-loader-flicker motion-reduce:animate-none md:h-10"
          />
        ))}
      </div>
    </div>
  );
}
