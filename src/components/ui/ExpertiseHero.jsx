"use client";

import { useRef } from "react";
import ClientMarquee from "@/components/ui/ClientMarquee";
import { useStage } from "@/components/ui/ParticleStage";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cutMask, cutShift, PARALLAX_SCROLL } from "@/lib/ice-cut";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * Every expertise page's hero (the user, 2026-12-11, after eCommerce's "A new foundation"): one
 * screen — the statement top left (the page's h1, its `name` leading it for screen readers and
 * search), its line top right, the client logos drifting along the foot, and between them the page's
 * shape in particles standing in Home's What we do room — the IGLOO clone's floor, forcefield and
 * ring of light. The page's stage draws shape and room behind (ParticleStage, data-shape="land",
 * standing in the data-land-target box), so the section itself is see-through.
 *
 * It goes on to the reel through Home's ice cut (src/lib/ice-cut.js, PARALLAX_SCROLL, as What we do
 * → Clients): over the first screen of scroll the hero is held above a level crack climbing the
 * screen, drifting up only cutShift's way, the stage's engine cutting its side (view.cutOut) with its
 * lens opening wide (view.wide), the reel rising in below (IceCut). Scrubbed by the scroll, no snap;
 * with reduced motion the hero scrolls off as ever, the crack crossing it.
 */
export default function ExpertiseHero({ name, title: [first, second], intro }) {
  const sectionRef = useRef(null);
  // The hero held on screen through the cut: its words, logos and the shape's landing
  const holdRef = useRef(null);
  const stage = useStage();

  useGSAP(
    () => {
      const hold = holdRef.current;
      const apply = ({ progress: leave }) => {
        const screen = window.innerHeight;
        const cutting = leave > 0 && leave < 1;
        const calm = prefersReducedMotion();
        const { leaving: lift } = cutShift(leave, calm);
        const mask = cutMask({ leave }, { bottom: lift * screen, screen });
        Object.assign(hold.style, {
          transform: cutting ? `translate3d(0, ${((leave - lift) * screen).toFixed(2)}px, 0)` : "",
          maskImage: mask,
          webkitMaskImage: mask,
        });
        // The lens opening wide with the cut, easing in and out of it (not with reduced motion) — and
        // back to the room's own once the hero's gone, or the floor's rim would reach in beside the reel
        stage?.set({ cutOut: leave, wide: calm || !cutting ? 0 : leave * leave * (3 - 2 * leave) });
      };
      ScrollTrigger.create({ trigger: sectionRef.current, ...PARALLAX_SCROLL.leave, onUpdate: apply, onRefresh: apply });
      return () => {
        Object.assign(hold.style, { transform: "", maskImage: "", webkitMaskImage: "" });
        stage?.set({ cutOut: 0, wide: 0 });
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
            <span data-heading-effect className="block">
              {first} <br />
              {second}
            </span>
          </h1>
          <p className="max-w-3xs text-caption text-mist md:text-right">{intro}</p>
        </div>
        <ClientMarquee className="mt-auto md:pb-4" />
      </div>
    </section>
  );
}
