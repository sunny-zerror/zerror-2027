"use client";

import { useEffect, useRef } from "react";

/**
 * The contact page's backdrop: the Home and About calls' planet, live (src/lib/webgl/closing-world.js),
 * filling ContactBrief's one-screen backdrop over its still (which stays where WebGL can't run) and
 * following the pointer anywhere on the section. Nothing cuts into it here, so its side of the ice
 * cut is set all the way in (setCut 1): the whole world shows
 */
export default function ContactWorld() {
  const hostRef = useRef(null);

  useEffect(() => {
    let world = null;
    let cancelled = false;
    import("@/lib/webgl/closing-world")
      .then(({ createClosingWorld }) => {
        if (cancelled) return;
        world = createClosingWorld(hostRef.current, { surface: hostRef.current.closest("section") });
        world?.setCut(1);
      })
      .catch((error) => console.warn("The contact page's world could not load:", error));
    return () => {
      cancelled = true;
      world?.dispose();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />;
}
