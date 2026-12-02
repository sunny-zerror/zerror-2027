"use client";

import { useRef, useState } from "react";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Where the gear sits behind a section marked data-shape: a part of the screen's width, its size
 * there, its turn about its upright axis (radians) — on either side it faces the section's text —
 * and whether it's there at all (`presence` 0: the backdrop shows on its own)
 */
const PLACES = {
  center: { left: 0, width: 1, scale: 1, turn: 0, presence: 1 },
  right: { left: 0.5, width: 0.5, scale: 1.25, turn: -0.5, presence: 1 },
  left: { left: 0, width: 0.5, scale: 1.25, turn: 0.5, presence: 1 },
  // Small in the middle, then gone once it's tucked away behind what fills it (See one in action's
  // sample dashboard) — so nothing peeks out as that scrolls on
  behind: { left: 0, width: 1, scale: 0.3, turn: 0, presence: 0 },
  // No gear, only the backdrop: the footer, Selected work
  none: { left: 0, width: 1, scale: 0.3, turn: 0, presence: 0 },
};

/** Seconds the gear takes to catch up with the scroll — what makes its glide soft */
const CATCH_UP = 1.2;

/** Whether anything comes between two see-through sections — then, for a while, it covers the backdrop */
const apart = (above, below) => below.getBoundingClientRect().top - above.getBoundingClientRect().bottom > 1;

/**
 * A page's backdrop: its hero's particle `shape` (shapes.js: the gear, the browser …) and its
 * drifting night gradient, fixed behind the whole page. Sections with a background slide over it; sections marked data-shape="center" |
 * "right" | "left" | "behind" are see-through and show it — and so does the site's footer
 * (data-shape="none": the backdrop alone, see on-backdrop in globals.css). From md up the gear
 * glides and turns to each section's place as it scrolls in, fading in or out where it comes or
 * goes (with reduced motion it jumps there);
 * phones keep it centred. While only covering sections fill the screen, it pauses.
 */
export default function ParticleStage({ shape = "gear", children }) {
  const stageRef = useRef(null);
  const [view] = useState(() => ({ ...PLACES.center, hidden: false }));

  useGSAP(
    () => {
      // Every see-through section on the page, in order: the stage's, then the footer
      const sections = [...document.querySelectorAll("[data-shape]")];
      const place = (section) => PLACES[section.dataset.shape] ?? PLACES.center;
      const ease = gsap.parseEase("power2.inOut");

      // Covered from where one see-through section leaves to where the next comes in, if others fill the gap
      sections.slice(1).forEach((section, index) => {
        const previous = sections[index];
        if (!apart(previous, section)) return;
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
          phone: "(max-width: 47.99rem)",
        },
        ({ conditions }) => {
          // Phones keep it centred — only the footer sends it away, while it's in view
          if (conditions.phone) {
            sections
              .filter((section) => section.dataset.shape === "none")
              .forEach((section) =>
                ScrollTrigger.create({
                  trigger: section,
                  start: "top bottom",
                  onToggle: ({ isActive }) => (view.presence = isActive ? 0 : 1),
                }),
              );
            return () => Object.assign(view, PLACES.center);
          }

          // Each section after the first, and how the gear gets there from the one before — the
          // ScrollTriggers only keep where in the scroll that happens
          const stops = sections.slice(1).map((section, index) => {
            const previous = sections[index];
            const from = place(previous);
            const to = place(section);
            // Into a section with no shape at all (data-shape="none") after others have covered the
            // backdrop: gone the moment its top comes in, while they still fill the middle of the
            // screen — a glide would leave it in view till the end. Otherwise it glides over the
            // section's way in (with reduced motion, it jumps halfway): into the backdrop alone,
            // done by the time the section's top is halfway up — the footer's text would sit over it
            // all the way in — and by the end of the page at the latest (clamp). ("behind" glides
            // on: the gear tucks itself away behind that one.)
            const away = section.dataset.shape === "none" && from.presence !== 0 && apart(previous, section);
            const range = ScrollTrigger.create({
              trigger: section,
              start: away || conditions.glide ? "top bottom" : "clamp(top center)",
              end: section.dataset.shape === "none" ? "clamp(top center)" : "clamp(top top)",
            });
            return { from, to, range, instant: away || !conditions.glide };
          });

          // Where the gear is for a point in the scroll, the glides read at `smooth` (which trails
          // it) — worked out afresh, so however fast or far the page jumps, it lands where the
          // section wants it
          const placeAt = (scroll, smooth) => {
            let at = place(sections[0]);
            for (const { from, to, range, instant } of stops) {
              if (instant) {
                if (scroll < range.start) break;
                at = to;
                continue;
              }
              const length = range.end - range.start;
              const progress = length > 0 ? (smooth - range.start) / length : Number(smooth >= range.start);
              if (progress <= 0) break;
              if (progress < 1) {
                const eased = ease(progress);
                return Object.fromEntries(
                  Object.keys(from).map((key) => [key, from[key] + (to[key] - from[key]) * eased]),
                );
              }
              at = to;
            }
            return at;
          };

          // Eased at both ends, and trailing the scroll a little (CATCH_UP) so it never jerks
          let smooth = window.scrollY;
          const follow = (_time, deltaTime) => {
            const scroll = window.scrollY;
            smooth = scroll + (smooth - scroll) * Math.exp((-deltaTime / 1000) * (4 / CATCH_UP));
            if (Math.abs(smooth - scroll) < 0.5) smooth = scroll;
            Object.assign(view, placeAt(scroll, smooth));
          };
          gsap.ticker.add(follow);
          return () => {
            gsap.ticker.remove(follow);
            Object.assign(view, PLACES.center);
          };
        },
      );
    },
    { scope: stageRef },
  );

  return (
    <div ref={stageRef} data-stage className="relative overflow-clip">
      {/* Fixed behind the whole page, taking no room: every section runs over it */}
      <div className="pointer-events-none fixed inset-0 -z-10 bg-night-haze">
        <ParticleVolume shape={shape} view={view} surfaceRef={stageRef} className="absolute inset-0" />
      </div>
      {children}
    </div>
  );
}
