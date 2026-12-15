"use client";

import { useRef, useSyncExternalStore } from "react";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, useGSAP } from "@/lib/gsap";
import { chromeHeld } from "@/utils/chrome";
import { cn } from "@/utils/cn";
import { whenEntered } from "@/utils/entry";
import { prefersReducedMotion } from "@/utils/motion";

/** The bars' resting heights (shares of their box), before they move */
const BARS = [0.45, 0.8, 0.6, 1];

/** Showing, on a page whose intro holds the site's chrome back: a fade over `duration` s */
const SHOW = { duration: 0.5, ease: "power2.out" };

/**
 * Sound: Off / On, bottom right on every page (the IGLOO clone's "Sound: Off", in Zerror's type):
 * it turns the site's sound on and off (src/lib/audio/site-sound.js) and remembers the choice. Its
 * bars move while the sound plays and lie low while it's off; drawn in difference, so it reads on
 * the dark pages and the white chapters alike — plain white on a page that's dark throughout (Home),
 * the same there, as that blend over a moving WebGL canvas costs every frame. Entering the site turns
 * the sound on (Loader), so this is there from that moment to turn it off (the user, 2026-12-12): on a
 * page with an intro of its own (the Home hero), which holds the rest of the site's chrome back
 * (src/utils/chrome.js), it no longer waits for that — it fades in as the visitor enters
 * (src/utils/entry.js), the header still following the intro.
 */
export default function SoundToggle() {
  const buttonRef = useRef(null);
  const on = useSyncExternalStore(
    siteSound.subscribe,
    () => siteSound.on,
    () => false,
  );

  useGSAP(
    (context, contextSafe) => {
      const button = buttonRef.current;
      if (!chromeHeld()) return undefined;
      gsap.set(button, { autoAlpha: 0 });
      button.setAttribute("data-animated", "");
      let gone = false;
      const show = contextSafe(() => {
        gsap.to(button, { autoAlpha: 1, duration: prefersReducedMotion() ? 0 : SHOW.duration, ease: SHOW.ease });
      });
      whenEntered().then(() => !gone && show());
      return () => {
        gone = true;
      };
    },
    { scope: buttonRef },
  );

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-pressed={on}
      onClick={() => siteSound.setOn(!on)}
      data-sound-toggle
      className="fixed right-gutter bottom-5 z-30 flex items-center gap-2 text-label text-paper mix-blend-difference md:bottom-6 on-dark-page:mix-blend-normal"
    >
      <span aria-hidden="true" className="flex h-3 items-end gap-0.5">
        {BARS.map((height, index) => (
          <span
            key={index}
            style={{ height: `${height * 100}%`, animationDelay: `${index * -0.27}s` }}
            className={cn(
              "w-0.5 origin-bottom bg-current transition-transform duration-500",
              on ? "animate-sound-bar" : "scale-y-25",
            )}
          />
        ))}
      </span>
      Sound: {on ? "On" : "Off"}
    </button>
  );
}
