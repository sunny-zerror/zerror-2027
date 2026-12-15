"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";

/**
 * One of the site's voxel shapes (src/lib/webgl/shapes.js) as a 3D model built of particles, the
 * way the hero's ParticleVolume builds its own, for a shape that's a small part of a page
 * (src/lib/webgl/particle-shape.js): lit beads on a see-through canvas that gather the first time
 * it's seen, shimmer, scatter and light up where the pointer sweeps through them and shiver at a
 * click, the model leaning to face the mouse. It only runs while it's on screen. `className` sizes
 * and places it (keep it positioned) — leave room round the shape for the beads that stray. `ref`
 * gives `ride(position, degrees)`: tell it how far it's ridden (px) and its speed shakes beads
 * loose behind it — and how far it's turned, if it is, so it finds the pointer. Without WebGL 2
 * it shows `fallback` instead. Decorative: say what it shows beside it.
 */
export default function ParticleShape({ shape = "cart", ref, fallback = null, className }) {
  const hostRef = useRef(null);
  const shapeRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let made;
    let cancelled = false;

    // three.js is only downloaded once the shape is nearly on screen
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watch.disconnect();
        import("@/lib/webgl/particle-shape").then(({ createParticleShape }) => {
          if (cancelled) return;
          made = createParticleShape(host, { shape });
          shapeRef.current = made;
          if (!made) setFailed(true);
        });
      },
      { rootMargin: "50%" },
    );
    watch.observe(host);

    return () => {
      cancelled = true;
      watch.disconnect();
      made?.destroy();
      shapeRef.current = null;
    };
  }, [shape]);

  useImperativeHandle(ref, () => ({ ride: (position, degrees) => shapeRef.current?.ride(position, degrees) }), []);

  if (failed) return fallback;
  return <div ref={hostRef} aria-hidden="true" className={className} />;
}
