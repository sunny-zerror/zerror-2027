"use client";

import { useRef } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import { whyZerror } from "@/data/heroStory";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { siteSound } from "@/lib/audio/site-sound";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";

/**
 * It scrambles in (text-scramble.js — fast, the clone's timings × `scale`, the manifesto cue with
 * it) once its top is `start` down the screen, and out again if scrolled back above that
 */
const SHOW = { start: "top 75%", scale: 0.8, outScale: 0.6 };

/**
 * Why Zerror's answer, after the hero's story (the user, 2026-12-14): a short section — half a
 * screen — between the turning sphere and What we do, the statement in its middle, centred, its
 * accent word in the accent italics. No background: the page's starry backdrop shows through. It
 * never fades or rises — it scrambles in
 */
export default function HomeStatement() {
  const sectionRef = useRef(null);
  const textRef = useRef(null);
  const calm = usePrefersReducedMotion();

  useGSAP(
    () => {
      const scramble = createScramble(textRef.current);
      const show = () =>
        calm
          ? scramble.set(true)
          : scramble.show({ scale: SHOW.scale, onStart: () => siteSound.play("manifesto") });
      const hide = () => (calm ? scramble.set(false) : scramble.hide({ scale: SHOW.outScale }));
      ScrollTrigger.create({ trigger: sectionRef.current, start: SHOW.start, onEnter: show, onLeaveBack: hide });
      return () => scramble.set(false);
    },
    { scope: sectionRef, dependencies: [calm], revertOnUpdate: true },
  );

  return (
    <section
      ref={sectionRef}
      aria-label={whyZerror.label}
      className="flex h-home-statement items-center justify-center px-gutter text-center text-paper"
    >
      <p ref={textRef} className="text-statement">
        <ScrambleText lines={whyZerror.statement.lines} accent={whyZerror.statement.accent} />
      </p>
    </section>
  );
}
