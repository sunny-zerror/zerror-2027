"use client";

import { useRef } from "react";
import ClientMarquee from "@/components/ui/ClientMarquee";
import { EDGES, useStage } from "@/components/ui/ParticleStage";
import ScrambleReveal from "@/components/ui/ScrambleReveal";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * The room's particles' sound (particle-volume.js ROOM_SOUND) is all there while the hero fills the
 * screen, easing out over the last `reach` of a screen of its going — as Home's What we do's
 */
const SOUND = { reach: 0.5 };

/**
 * Going on to the reel, the camera pulls away (the zoom out) evenly with the scroll — as Home's What
 * we do going on to Clients (the user, 2026-12-16: "do this same thing into my expertise hero"): as far
 * as `to` of the IGLOO clone's pull, done once the hero's foot is `by` of the way up the screen, the
 * floor shrunk to its whole round with its foot fading into the night below it (ParticleStage EDGES).
 * That fade comes with the zoom (the user, 2026-12-16: "by default that gradient blend will not be
 * there… when zoomed out completely, then it's visible"): held just under the screen's foot at rest,
 * it rises into place as the camera pulls away, all there once it has
 */
const ZOOM_OUT = { to: 0.7, by: 0.3 };

/**
 * Phones don't zoom out (the user, 2026-12-17: it went too far out there) — the room stays as it
 * stands, fading into the night at the hero's foot, as with reduced motion
 */
const PHONE = "(max-width: 47.99rem)";

const clamp = (value) => Math.min(1, Math.max(0, value));

/**
 * Every expertise page's hero (the user, 2026-12-11, after eCommerce's "A new foundation"): one
 * screen — the statement top left (the page's h1, its `name` leading it for screen readers and
 * search), its line top right, the client logos drifting along the foot, and between them the page's
 * shape in particles standing in Home's What we do room — the IGLOO clone's floor, forcefield and
 * ring of light. The page's stage draws shape and room behind (ParticleStage, data-shape="land",
 * standing in the data-land-target box), so the section itself is see-through.
 *
 * It goes on to the reel as Home's What we do does to Clients (the user, 2026-12-16, in place of the
 * IGLOO crack of 2026-12-15): scrolling as the page does, the camera zooming out evenly with the
 * scroll (ZOOM_OUT) and the room fading and blurring into the night above the hero's foot
 * (view.footAt), the reel coming up after a little space (Reel `mt-reel-gap`). With reduced motion,
 * and on phones, there's no zoom, only the fade.
 */
export default function ExpertiseHero({ name, title: [first, second], intro }) {
  const sectionRef = useRef(null);
  const stage = useStage();

  useGSAP(
    () => {
      const apply = () => {
        const foot = sectionRef.current.getBoundingClientRect().bottom / window.innerHeight;
        const leave = 1 - foot;
        const still = prefersReducedMotion() || window.matchMedia(PHONE).matches;
        const zoom = still ? 1 : clamp(leave / ZOOM_OUT.by);
        // The particles' sound, swelling as the pointer moves over them, easing out as the hero goes
        const near = clamp((foot - (1 - SOUND.reach)) / SOUND.reach);
        stage?.set({
          // Its foot on the screen while it's there — once it's gone, no fade, for the shapes further down
          footAt: foot > 0.01 ? foot + (1 - zoom) * EDGES.foot : 2,
          pull: still || foot <= 0.01 ? 0 : zoom,
          pullTo: ZOOM_OUT.to,
          soundStrength: near * near * (3 - 2 * near),
        });
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom top",
        onUpdate: apply,
        onRefresh: apply,
        onLeave: apply,
        onEnterBack: apply,
      });
      return () => stage?.set({ footAt: 2, pull: 0, soundStrength: 0 });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} data-shape="land" className="relative h-screen text-paper">
      <div data-land-target className="absolute inset-0 flex flex-col">
        <div className="container flex flex-col gap-4 pt-page md:flex-row md:items-start md:justify-between md:gap-grid md:pt-section">
          <h1 className="text-title">
            <span className="sr-only">{name}: </span>
            <ScrambleReveal lines={[first, second]} />
          </h1>
          <p className="text-body text-mist md:max-w-xs md:text-right">
            <ScrambleReveal lines={[intro]} />
          </p>
        </div>
        <ClientMarquee className="mt-auto md:pb-4" />
      </div>
    </section>
  );
}
