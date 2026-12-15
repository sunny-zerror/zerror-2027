"use client";

import { useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { IGLOO_LAND_FILES } from "@/lib/igloo-land";
import { warmUp } from "@/lib/webgl/cover";
import { cn } from "@/utils/cn";

/** The engine — asked for as soon as this runs in the browser, rather than once the page has hydrated */
const loadEngine = () => import("@/lib/webgl/night-world");
if (typeof window !== "undefined") loadEngine().catch(() => {});

/**
 * The planet at night as a section's backdrop (src/lib/webgl/night-world.js): the Home hero's land
 * and sky without its gate, solid blue crystals on the snow — behind Home's and About's calls and
 * the contact page. It fills its section (absolute; the section is `relative` and black — what shows
 * till the world fades in, no picture first), and the pointer anywhere on the section turns its view.
 *
 * It's made at once — behind Home's loading curtain if that's down (cover.js), so it's live long
 * before anyone scrolls to it — or, given `ahead` (an IntersectionObserver rootMargin), once its
 * section comes that near. `preload`: the land's model is fetched with the page's HTML (the full one
 * or the phones', whichever the engine will ask for) — for a page that opens on it. `rise`: the view
 * comes down out of the stars onto the snow as its section scrolls in, scrubbed (night-world.js
 * RISE) — for a call the page scrolls to. `sky`: the page has one sky behind it all (Home:
 * page-sky.js) — no stars of its own, see-through over its land, and nothing standing in for it.
 * Elsewhere, where WebGL can't run, the night's haze stands in.
 */
export default function NightWorld({ ahead, preload: early = false, rise = false, sky = false, className }) {
  const hostRef = useRef(null);
  // "live" once it's in, "none" where it can't run
  const [state, setState] = useState(null);

  if (early) {
    const fetched = { as: "fetch", crossOrigin: "anonymous" };
    preload(IGLOO_LAND_FILES.url, { ...fetched, media: IGLOO_LAND_FILES.wide });
    preload(IGLOO_LAND_FILES.small, { ...fetched, media: `not all and ${IGLOO_LAND_FILES.wide}` });
  }

  useEffect(() => {
    const host = hostRef.current;
    let world = null;
    let observer = null;
    let cancelled = false;
    const make = () =>
      loadEngine()
        .then(({ createNightWorld }) => {
          if (cancelled) return undefined;
          world = createNightWorld(host, { surface: host.closest("section") ?? host, rise, sky });
          return world?.ready ?? false;
        })
        .then((shown) => {
          if (!cancelled) setState(shown ? "live" : "none");
        })
        .catch((error) => {
          console.warn("The night world could not load:", error);
          if (!cancelled) setState("none");
        });

    if (ahead) {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          make();
        },
        { rootMargin: ahead },
      );
      observer.observe(host);
    } else if (!warmUp(make)) {
      make();
    }
    return () => {
      cancelled = true;
      observer?.disconnect();
      world?.dispose();
    };
  }, [ahead, rise, sky]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      data-world={state ?? undefined}
      className={cn("absolute inset-0", !sky && "data-[world=none]:bg-night-haze", className)}
    />
  );
}
