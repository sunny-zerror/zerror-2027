"use client";

import { useRef } from "react";
import ClientMarquee from "@/components/ui/ClientMarquee";
import { useStage } from "@/components/ui/ParticleStage";
import ScrambleReveal from "@/components/ui/ScrambleReveal";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cutMask, ICE_CUT, PARALLAX_SCROLL } from "@/lib/ice-cut";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * The room's particles' sound (particle-volume.js ROOM_SOUND) is all there while the hero's on
 * screen, easing out over the last `reach` of its cut to the reel — as Home's What we do's
 */
const SOUND = { reach: 0.5 };

/**
 * Every expertise page's hero (the user, 2026-12-11, after eCommerce's "A new foundation"): one
 * screen — the statement top left (the page's h1, its `name` leading it for screen readers and
 * search), its line top right, the client logos drifting along the foot, and between them the page's
 * shape in particles standing in Home's What we do room — the IGLOO clone's floor, forcefield and
 * ring of light. The page's stage draws shape and room behind (ParticleStage, data-shape="land",
 * standing in the data-land-target box), so the section itself is see-through.
 *
 * It hands over to the reel as Home's What we do does to Clients (the user, 2026-12-15: "do the same
 * section transition as done in my home page"): both scrolling as the page does, nothing held, the
 * IGLOO clone's slanted crack sweeping the screen over the one screen of scroll in which the hero's
 * foot goes up it (PARALLAX_SCROLL) — the stage's engine cutting its side (view.cutOut, leaveSlope),
 * the words following — the hero running on a little ahead of the scroll as the clone's first scene
 * drifts, its camera pulling away as the clone's does out of its links room (view.pull: backing off
 * and tilting down), and the reel trailing in below the crack (IceCut clone). With reduced motion the
 * hero scrolls off as ever, the crack crossing it, the camera still.
 */
export default function ExpertiseHero({ name, title: [first, second], intro }) {
  const sectionRef = useRef(null);
  // The hero as it goes through the cut: its words, logos and the shape's landing
  const holdRef = useRef(null);
  const stage = useStage();

  useGSAP(
    () => {
      const hold = holdRef.current;
      const apply = ({ progress: cut }) => {
        const screen = window.innerHeight;
        const cutting = cut > 0 && cut < 1;
        const calm = prefersReducedMotion();
        // Scrolling off with the page — and, as the clone's first scene drifts, a little further up
        const drift = cutting && !calm ? ICE_CUT.parallax * cut ** 3 : 0;
        const mask = cutMask(
          { leave: cut },
          {
            bottom: (cut + drift) * screen,
            screen,
            slope: ICE_CUT.slope,
            width: window.innerWidth,
            height: hold.offsetHeight,
          },
        );
        Object.assign(hold.style, {
          transform: drift ? `translate3d(0, ${(-drift * screen).toFixed(2)}px, 0)` : "",
          maskImage: mask,
          webkitMaskImage: mask,
        });
        // The camera pulling away with the cut — and back where it was once the hero's gone — the
        // crack slanting as the clone's
        // The particles' sound, swelling as the pointer moves over them, easing out as the hero goes
        const near = Math.min(1, Math.max(0, (1 - cut - (1 - SOUND.reach)) / SOUND.reach));
        stage?.set({
          cutOut: cut,
          pull: calm || !cutting ? 0 : cut,
          leaveSlope: ICE_CUT.slope,
          soundStrength: near * near * (3 - 2 * near),
        });
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        ...PARALLAX_SCROLL.leave,
        onUpdate: apply,
        onRefresh: apply,
      });
      return () => {
        Object.assign(hold.style, { transform: "", maskImage: "", webkitMaskImage: "" });
        stage?.set({ cutOut: 0, pull: 0, soundStrength: 0 });
      };
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} data-shape="land" className="relative h-svh text-paper">
      <div ref={holdRef} data-land-target className="absolute inset-0 flex flex-col">
        <div className="container flex flex-col gap-4 pt-page md:flex-row md:items-start md:justify-between md:gap-grid md:pt-section">
          <h1 className="h5 secondary-font">
            <span className="sr-only">{name}: </span>
            <ScrambleReveal lines={[first, second]} />
          </h1>
          <p className="max-w-3xs text-caption text-mist md:text-right">
            <ScrambleReveal lines={[intro]} />
          </p>
        </div>
        <ClientMarquee className="mt-auto md:pb-4" />
      </div>
    </section>
  );
}
