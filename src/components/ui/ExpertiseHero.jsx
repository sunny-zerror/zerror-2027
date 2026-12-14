"use client";

import { useRef } from "react";
import ClientMarquee from "@/components/ui/ClientMarquee";
import { useStage } from "@/components/ui/ParticleStage";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cutMask, cutShift, HAND_OFF, ICE_CUT } from "@/lib/ice-cut";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * Every expertise page's hero (the user, 2026-12-11, after eCommerce's "A new foundation"): one
 * screen — the statement top left (the page's h1, its `name` leading it for screen readers and
 * search), its line top right, the client logos drifting along the foot, and between them the page's
 * shape in particles standing in Home's What we do room — the IGLOO clone's floor, forcefield and
 * ring of light. The page's stage draws shape and room behind (ParticleStage, data-shape="land",
 * standing in the data-land-target box), so the section itself is see-through.
 *
 * It hands over to the reel as the clone's links room does to the next scene (the user, 2026-12-14):
 * the reel scrolls in at the page's pace (IceCut arrive), and the crack runs along its top
 * (src/lib/ice-cut.js, HAND_OFF) — the hero held above it, drifting up only cutShift's way, its
 * words following the crack, the stage's engine cutting its side (view.cutOut) while its camera
 * pulls away as the clone's does there (view.pull): backing off and tilting down, the room shrinking
 * away up the screen. Scrubbed by the scroll, no snap; with reduced motion the hero scrolls off as
 * ever, the crack crossing it, the camera still.
 */
export default function ExpertiseHero({ name, title: [first, second], intro }) {
  const sectionRef = useRef(null);
  // The hero held on screen through the cut: its words, logos and the shape's landing
  const holdRef = useRef(null);
  const stage = useStage();

  useGSAP(
    () => {
      const hold = holdRef.current;
      const apply = ({ progress: cut }) => {
        const screen = window.innerHeight;
        const cutting = cut > 0 && cut < 1;
        const calm = prefersReducedMotion();
        // Screens the page has scrolled since the cut began, and how far up the held hero has gone
        const scrolled = (1 + ICE_CUT.margins.cut) * cut;
        const lift = calm ? scrolled : cutShift(cut).leaving;
        const mask = cutMask({ leave: cut }, { bottom: lift * screen, screen });
        Object.assign(hold.style, {
          transform: cutting && !calm ? `translate3d(0, ${((scrolled - lift) * screen).toFixed(2)}px, 0)` : "",
          maskImage: mask,
          webkitMaskImage: mask,
        });
        // The camera pulling away with the cut — and back where it was once the hero's gone
        stage?.set({ cutOut: cut, pull: calm || !cutting ? 0 : cut });
      };
      ScrollTrigger.create({ trigger: sectionRef.current, ...HAND_OFF, onUpdate: apply, onRefresh: apply });
      return () => {
        Object.assign(hold.style, { transform: "", maskImage: "", webkitMaskImage: "" });
        stage?.set({ cutOut: 0, pull: 0 });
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
