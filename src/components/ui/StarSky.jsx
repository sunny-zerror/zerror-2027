"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { CUT_SCROLL, cutEdge } from "@/lib/ice-cut";
import { cn } from "@/utils/cn";

/**
 * The Home hero's starry black sky as a section's backdrop (src/lib/webgl/star-sky.js): it fills its
 * section (absolute; the section is `relative` and black — what shows where WebGL can't run), one
 * screen tall and held on screen while the section scrolls past, so a tall section costs no more
 * pixels. three.js is only downloaded once the section comes near. `cut`: the section comes in
 * through the ice cut (IceCut arrive): the sky cuts its own side of the crack, as the worlds do
 */
export default function StarSky({ cut = false, className }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    let sky = null;
    let cancelled = false;
    // How far the cut into the section has gone, and its canvas's top down the screen (screens)
    const state = { progress: 0, top: 0 };
    const follow = ({ progress }) => {
      state.progress = progress;
      state.top = Math.max(0, cutEdge.arrive(progress));
      sky?.setCut(state.progress, state.top);
    };
    const trigger =
      cut &&
      ScrollTrigger.create({
        trigger: host.closest("section") ?? host,
        ...CUT_SCROLL.arrive,
        onUpdate: follow,
        onRefresh: follow,
      });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        import("@/lib/webgl/star-sky").then(({ createStarSky }) => {
          if (cancelled) return;
          sky = createStarSky(host);
          if (cut) sky?.setCut(state.progress, state.top);
        });
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(host);
    return () => {
      cancelled = true;
      observer.disconnect();
      if (trigger) trigger.kill();
      sky?.dispose();
    };
  }, [cut]);

  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      <div ref={hostRef} className="sticky top-0 h-screen w-full" />
    </div>
  );
}
