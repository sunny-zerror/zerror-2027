"use client";

import { useEffect, useRef } from "react";

/**
 * A voxel shape drawn by WebGL particles that gather onto it, shimmer, and scatter and light up
 * where the pointer sweeps through them; a click makes them shiver, and the shape leans in 3D to
 * face the mouse. Behind it, a night-blue
 * gradient drifts on its own. The shape is centred in the box `className` gives it (keep it
 * positioned); the canvas also reaches up behind whatever sits above it in its section — give that
 * z-10 — so no particle meets an edge there. Moving over anywhere in the section stirs the
 * particles, or over `surfaceRef`'s element when given. `view` ({ left, width, scale }, a mutable
 * object the page keeps) puts the shape in part of the box instead — see updateView() in
 * src/lib/webgl/particle-volume.js — and `view.hidden` pauses it while something covers it;
 * `view.targets` and `view.split` split it into other shapes, at elements on the page (ParticleStage).
 * `morph` turns the running shape into another (its particles scatter and gather again) — the way
 * the page went to it `direction` (1 on, −1 back), which a landing's floor spins by — and
 * `landRef`'s element is where it lands when `view.land` is on — its platform stands in it.
 * Shapes are pixel art in src/lib/webgl/shapes.js, colours the --color-particle-* and
 * --color-night* tokens in globals.css. Without WebGL 2 it stays empty and the section's
 * background shows.
 */
export default function ParticleVolume({ shape = "gear", morph, direction, view, surfaceRef, landRef, className }) {
  const hostRef = useRef(null);
  const volumeRef = useRef(null);
  // The latest shape asked for (and the way there), for an engine that finishes loading after the ask
  const morphRef = useRef({ morph, direction });

  useEffect(() => {
    const host = hostRef.current;
    let volume;
    let cancelled = false;

    // three.js is only downloaded by pages that show a particle shape
    import("@/lib/webgl/particle-volume").then(({ createParticleVolume }) => {
      if (cancelled) return;
      volume = createParticleVolume(host, { shape, view, surface: surfaceRef?.current, landTarget: landRef?.current });
      volumeRef.current = volume;
      if (morphRef.current.morph) volume?.morph(morphRef.current.morph, morphRef.current.direction);
    });

    return () => {
      cancelled = true;
      volume?.dispose();
      volumeRef.current = null;
    };
  }, [shape, view, surfaceRef, landRef]);

  // Another shape for the one that's running, rather than starting over (the engine may still be loading)
  useEffect(() => {
    morphRef.current = { morph, direction };
    if (morph) volumeRef.current?.morph(morph, direction);
  }, [morph, direction]);

  return <div ref={hostRef} aria-hidden="true" className={className} />;
}
