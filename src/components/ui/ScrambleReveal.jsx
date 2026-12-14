"use client";

import { useRef } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { siteSound } from "@/lib/audio/site-sound";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";

/**
 * It scrambles in (text-scramble.js — the clone's timings × `scale`, the manifesto cue with it) once
 * its top is `start` down the screen, and out again if scrolled back above that
 */
const SHOW = { start: "top 80%", scale: 1, outScale: 0.6 };

/**
 * A heading's words, scrambling in as they come on screen — the IGLOO clone's reveal in place of a
 * clip (the user, 2026-12-14: About's headings scramble, never rise out of masks). Goes inside the
 * heading: `<h2><ScrambleReveal lines={[…]} /></h2>`; `lines` and `accent` as ScrambleText's
 */
export default function ScrambleReveal({ lines, accent, accentClassName, className }) {
  const ref = useRef(null);
  const calm = usePrefersReducedMotion();

  useGSAP(
    () => {
      const scramble = createScramble(ref.current);
      const show = () =>
        calm
          ? scramble.set(true)
          : scramble.show({ scale: SHOW.scale, onStart: () => siteSound.play("manifesto") });
      const hide = () => (calm ? scramble.set(false) : scramble.hide({ scale: SHOW.outScale }));
      ScrollTrigger.create({ trigger: ref.current, start: SHOW.start, onEnter: show, onLeaveBack: hide });
      return () => scramble.set(false);
    },
    { scope: ref, dependencies: [calm], revertOnUpdate: true },
  );

  return (
    <span ref={ref} className={className ?? "block"}>
      <ScrambleText lines={lines} accent={accent} accentClassName={accentClassName} />
    </span>
  );
}
