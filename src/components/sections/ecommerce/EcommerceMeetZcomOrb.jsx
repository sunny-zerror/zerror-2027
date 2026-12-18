"use client";

import { useEffect, useRef } from "react";
import { createOrb } from "@/lib/orb";
import { cn } from "@/utils/cn";

/**
 * Meet Zcom's Ask Zcom card: the assistant itself — the dotted ball with glowing eyes from the
 * same three problems (src/lib/orb.js) — floating in its glow in the card's corner, in place of a
 * picture (the user, 2026-12-16). Awake (looking at the pointer, blinking) only while the card is on
 * screen; for visitors who prefer reduced motion it stays a still picture.
 */
export default function EcommerceMeetZcomOrb({ className }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const orb = createOrb(canvasRef.current);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !calm) orb.wake();
      else orb.sleep();
    });
    watch.observe(boxRef.current);
    return () => {
      watch.disconnect();
      orb.destroy();
    };
  }, []);

  return (
    <div ref={boxRef} aria-hidden="true" className={cn("pointer-events-none aspect-square", className)}>
      <span className="absolute inset-0 animate-breathe rounded-full bg-radial-[closest-side] from-glint via-glint/50 via-60% to-transparent" />
      <div className="absolute inset-1/8 motion-safe:animate-bob">
        <canvas ref={canvasRef} className="block size-full" />
      </div>
    </div>
  );
}
