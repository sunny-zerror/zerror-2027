"use client";

import { useSyncExternalStore } from "react";
import { siteSound } from "@/lib/audio/site-sound";
import { cn } from "@/utils/cn";

/** The bars' resting heights (shares of their box), before they move */
const BARS = [0.45, 0.8, 0.6, 1];

/**
 * Sound: Off / On, bottom right on every page: it turns the site's sound on and off
 * (src/lib/audio/site-sound.js). Its bars move while the sound plays and lie low while it's off;
 * drawn in difference, so it reads on the dark pages and the white chapters alike — plain white on a
 * page that's dark throughout (Home), the same there, as that blend over a moving WebGL canvas costs
 * every frame. The sound is off till the visitor turns it on (the design team, 2026-12-18), so this
 * is there from the first paint — above the loading screen while it's up (while-loading), the
 * header still following a page's own intro (src/utils/chrome.js).
 */
export default function SoundToggle() {
  const on = useSyncExternalStore(
    siteSound.subscribe,
    () => siteSound.on,
    () => false,
  );

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => siteSound.setOn(!on)}
      data-sound-toggle
      className="fixed right-gutter bottom-5 z-30 flex items-center gap-2 text-label text-paper mix-blend-difference md:bottom-6 on-dark-page:mix-blend-normal while-loading:z-110"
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
