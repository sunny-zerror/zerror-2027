"use client";

import { useRef } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { siteSound } from "@/lib/audio/site-sound";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";
import { whenShown } from "@/utils/entry";

/** Longest it waits for the manifesto cue to load before scrambling in without it (ms) */
const CUE_WAIT = 1500;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * It scrambles in (text-scramble.js — the clone's timings × `scale`, the manifesto cue with it) once
 * its top is `start` down the screen, and out again if scrolled back above that
 */
const SHOW = { start: "top 80%", scale: 1, outScale: 0.6 };

/**
 * A heading's words, scrambling in as they come on screen — the IGLOO clone's reveal in place of a
 * clip (the user, 2026-12-14: About's headings scramble, never rise out of masks). Goes inside the
 * heading: `<h2><ScrambleReveal lines={[…]} /></h2>`; `lines` and `accent` as ScrambleText's. The
 * manifesto cue plays only for a section's heading — `sound={false}` on a card's, a step's or a list
 * item's title, a tagline (the user, 2026-12-18: the text sound on main headings only)
 */
export default function ScrambleReveal({ lines, accent, accentClassName, className, sound = true }) {
  const ref = useRef(null);
  const calm = usePrefersReducedMotion();

  useGSAP(
    () => {
      const scramble = createScramble(ref.current);
      const show = () =>
        calm
          ? scramble.set(true)
          : scramble.show({ scale: SHOW.scale, onStart: sound ? () => siteSound.play("manifesto") : undefined });
      const hide = () => (calm ? scramble.set(false) : scramble.hide({ scale: SHOW.outScale }));
      // Not behind the loading screen: on a fresh load it waits till the visitor has entered and
      // the screen has faded, and for the cue (that press is what starts the sound loading) — no
      // longer than CUE_WAIT — so a hero's words scramble in, with their sound, once the page shows
      let trigger;
      let gone = false;
      if (!calm) scramble.set(false);
      const cue = () => Promise.race([siteSound.cueReady("manifesto"), wait(CUE_WAIT)]);
      whenShown()
        .then(cue)
        .then(() => {
          if (gone) return;
          trigger = ScrollTrigger.create({ trigger: ref.current, start: SHOW.start, onEnter: show, onLeaveBack: hide });
          // Already past its start (a hero, on screen from the top): in now
          if (trigger.progress > 0 && !scramble.shown) show();
        });
      return () => {
        gone = true;
        trigger?.kill();
        scramble.set(false);
      };
    },
    { scope: ref, dependencies: [calm, sound], revertOnUpdate: true },
  );

  return (
    <span ref={ref} className={className ?? "block"}>
      <ScrambleText lines={lines} accent={accent} accentClassName={accentClassName} />
    </span>
  );
}
