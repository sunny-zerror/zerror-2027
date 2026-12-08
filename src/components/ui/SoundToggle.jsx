"use client";

import { useRef, useSyncExternalStore } from "react";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, useGSAP } from "@/lib/gsap";
import { chromeHeld, onChromeIn } from "@/utils/chrome";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/** The bars' resting heights (shares of their box), before they move */
const BARS = [0.45, 0.8, 0.6, 1];

/** Showing, where a page's intro has held it back: a fade over `duration` s */
const SHOW = { duration: 0.5, ease: "power2.out" };

/**
 * Sound: Off / On, bottom right on every page (the IGLOO clone's "Sound: Off", in Zerror's type):
 * it turns the site's sound on and off (src/lib/audio/site-sound.js) and remembers the choice. Its
 * bars move while the sound plays and lie low while it's off; drawn in difference, so it reads on
 * the dark pages and the white chapters alike — plain white on a page that's dark throughout (Home),
 * the same there, as that blend over a moving WebGL canvas costs every frame. On a page with an intro of its own (the Home hero)
 * it waits, hidden, till that lets the site's chrome in (src/utils/chrome.js) — then it shows, the
 * header following.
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
      return onChromeIn(
        contextSafe(() => {
          gsap.to(button, { autoAlpha: 1, duration: prefersReducedMotion() ? 0 : SHOW.duration, ease: SHOW.ease });
        }),
      );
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
