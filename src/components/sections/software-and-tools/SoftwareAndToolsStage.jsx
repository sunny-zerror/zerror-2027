"use client";

import { useRef, useState } from "react";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Where the gear sits behind a section marked data-shape: a part of the screen's width, its size
 * there, and its turn about its upright axis (radians) — on either side it faces the section's text
 */
const PLACES = {
  center: { left: 0, width: 1, scale: 1, turn: 0 },
  right: { left: 0.5, width: 0.5, scale: 1.25, turn: -0.5 },
  left: { left: 0, width: 0.5, scale: 1.25, turn: 0.5 },
};

/** Seconds the gear takes to catch up with the scroll — what makes its glide soft */
const CATCH_UP = 1.2;

/**
 * The page's backdrop: the hero's particle gear and its drifting night gradient, held on screen
 * behind every section inside. Sections with a background slide over it; sections marked
 * data-shape="center" | "right" | "left" are see-through and show it, and from md up the gear
 * glides and turns to that place as each one scrolls in (with reduced motion it jumps there).
 * While only covering sections fill the screen, it pauses.
 */
export default function SoftwareAndToolsStage({ children }) {
  const stageRef = useRef(null);
  const [view] = useState(() => ({ ...PLACES.center, hidden: false }));

  useGSAP(
    () => {
      const stage = stageRef.current;
      const sections = gsap.utils.toArray("[data-shape]", stage);
      const place = (section) => PLACES[section.dataset.shape] ?? PLACES.center;
      // A section's own top-level box in the stage (a pinned section sits in GSAP's pin-spacer)
      const slot = (section) => [...stage.children].indexOf(section.closest(`[data-stage] > *`));

      // Covered from where one shape section leaves to where the next comes in, if others fill the gap
      sections.slice(1).forEach((section, index) => {
        const previous = sections[index];
        if (slot(section) - slot(previous) < 2) return;
        ScrollTrigger.create({
          trigger: previous,
          start: "bottom top",
          endTrigger: section,
          end: "top bottom",
          onToggle: ({ isActive }) => (view.hidden = isActive),
        });
      });

      const mm = gsap.matchMedia();
      mm.add(
        {
          glide: "(min-width: 48rem) and (prefers-reduced-motion: no-preference)",
          jump: "(min-width: 48rem) and (prefers-reduced-motion: reduce)",
        },
        ({ conditions }) => {
          sections.slice(1).forEach((section, index) => {
            const from = place(sections[index]);
            const to = place(section);
            if (conditions.glide) {
              // Over the section's way in, from where the gear was to where this one wants it: eased
              // at both ends, and trailing the scroll a little so it never jerks
              gsap.fromTo(view, from, {
                ...to,
                ease: "power2.inOut",
                immediateRender: false,
                scrollTrigger: { trigger: section, start: "top bottom", end: "top top", scrub: CATCH_UP },
              });
            } else {
              ScrollTrigger.create({
                trigger: section,
                start: "top center",
                onEnter: () => Object.assign(view, to),
                onLeaveBack: () => Object.assign(view, from),
              });
            }
          });
          // Phones keep it centred
          return () => Object.assign(view, PLACES.center);
        },
      );
    },
    { scope: stageRef },
  );

  return (
    <div ref={stageRef} data-stage className="relative isolate overflow-clip">
      {/* Held at the top through the whole stage, taking no room: the sections run over it */}
      <div className="sticky top-0 -z-10 mb-[-100lvh] h-lvh bg-night-haze">
        <ParticleVolume shape="gear" view={view} surfaceRef={stageRef} className="absolute inset-0" />
      </div>
      {children}
    </div>
  );
}
