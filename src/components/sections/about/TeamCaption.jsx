"use client";

import { useRef } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { siteSound } from "@/lib/audio/site-sound";
import { useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";

/** The role follows the name by `delay` (s); out a touch quicker than in (text-scramble.js timings × scale) */
const HOVER = { delay: 0.12, scale: 1, outScale: 0.6 };

/**
 * A team card's name and role: hidden till the card (its parent) is hovered, then scrambled in as
 * the IGLOO clone's manifesto does (text-scramble.js) with its cue, and out again as the pointer
 * leaves (the user, 2026-12-14). With reduced motion they simply appear and go; where there's no
 * hover (touch) they're simply there.
 */
export default function TeamCaption({ name, role, className }) {
  const ref = useRef(null);
  const calm = usePrefersReducedMotion();

  useGSAP(
    () => {
      const card = ref.current.parentElement;
      const [first, second] = Array.from(ref.current.querySelectorAll("[data-scramble]"), (root) =>
        createScramble(root),
      );
      const both = (fn) => [first, second].forEach(fn);

      if (!window.matchMedia("(hover: hover)").matches) {
        both((scramble) => scramble.set(true));
        return () => both((scramble) => scramble.set(false));
      }

      const enter = () => {
        if (calm) return both((scramble) => scramble.set(true));
        first.show({ scale: HOVER.scale, onStart: () => siteSound.play("manifesto") });
        second.show({ scale: HOVER.scale, delay: HOVER.delay });
      };
      const leave = () => {
        if (calm) return both((scramble) => scramble.set(false));
        both((scramble) => scramble.hide({ scale: HOVER.outScale }));
      };
      card.addEventListener("pointerenter", enter);
      card.addEventListener("pointerleave", leave);
      return () => {
        card.removeEventListener("pointerenter", enter);
        card.removeEventListener("pointerleave", leave);
        both((scramble) => scramble.set(false));
      };
    },
    { scope: ref, dependencies: [calm], revertOnUpdate: true },
  );

  return (
    <figcaption ref={ref} className={className}>
      <ScrambleText lines={[name]} className="block text-caption md:text-body" />
      <ScrambleText lines={[role]} className="block text-caption text-paper/70" />
    </figcaption>
  );
}
