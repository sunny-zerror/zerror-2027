"use client";

import { useEffect, useRef } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { CUT_SCROLL, cutEdge, cutMask, cutShift, ICE_CUT, PARALLAX_SCROLL } from "@/lib/ice-cut";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * A section in Home's and About's ice cuts (src/lib/ice-cut.js): it scrolls as the page does, and
 * each of its edges is cut by the level crack as it crosses the screen — the whole of it masked, or
 * only what's marked `data-cut-mask` in it (each by its own box) when a canvas in it cuts its own
 * side. `arrive`: the vacant space before it (h-cut-gap, on `gap`'s backdrop — bg-void on Home and
 * About: the user, 2026-12-10, wants them black), then its top frosted in out of the crack's band, `onCut(progress, top)` telling a
 * canvas in it how far that cut has gone and where the section's top is on the screen (screens down
 * it). `leave`: its foot frosted away into the band as it goes up the screen, the gap before the next
 * section below it.
 *
 * Without `space` there's no vacant space before it: its top meets the last section's foot, the one
 * crack cutting both (the expertise reels under their held heroes, ExpertiseHero's HAND_OFF).
 *
 * `parallax` (About's team): the clone's own cut instead, coming in —
 * no gap, the crack climbing the screen over the one screen of scroll in which its top comes up, the
 * section showing below it and rising the last of the way into place (cutShift), the pointer let
 * through to what's still above meanwhile. Scrubbed by the scroll, no snap; with reduced motion it
 * scrolls in as ever, the crack crossing it.
 *
 * `clone` (Home's Clients, the user 2026-12-15: the IGLOO clone's transition, but every section
 * scrolling as the page does — nothing held): no gap, the clone's own crack — slanted (ICE_CUT.slope)
 * and sweeping the screen over the one screen of scroll in which the section's top comes up it
 * (PARALLAX_SCROLL) — and the clone's rise for the scene coming in on top of the page's scroll: the
 * section trailing `ICE_CUT.parallax` × (1 − progress)³ of a screen below its place, catching up as
 * the crack climbs. With reduced motion, no trailing — the crack crossing it.
 */
export default function IceCut({
  arrive = false,
  leave = false,
  parallax = false,
  clone = false,
  space = true,
  gap,
  onCut,
  children,
}) {
  const ref = useRef(null);
  // The latest onCut, for the scroll's callbacks (they're made once)
  const onCutRef = useRef(onCut);
  useEffect(() => {
    onCutRef.current = onCut;
  });

  useGSAP(
    () => {
      const element = ref.current;
      const cuts = { arrive: 0, leave: 0 };
      // Its height and its masked parts' boxes (offset from its top, height), measured as the page is laid out
      let tall = element.offsetHeight;
      let parts = [];
      const measure = () => {
        const top = element.getBoundingClientRect().top;
        tall = element.offsetHeight;
        parts = [...element.querySelectorAll("[data-cut-mask]")].map((part) => {
          const box = part.getBoundingClientRect();
          return { part, top: box.top - top, tall: box.height, left: box.left, wide: box.width };
        });
      };
      const setMask = (node, mask) => Object.assign(node.style, { maskImage: mask, webkitMaskImage: mask });
      // Coming in with the parallax (or the clone's trailing), it's moved: laid out where it stands for the page to be measured
      const reset = () => {
        element.style.transform = "";
      };
      if (parallax || clone) ScrollTrigger.addEventListener("refreshInit", reset);

      const apply = () => {
        const screen = window.innerHeight;
        const arriving = cuts.arrive > 0 && cuts.arrive < 1;
        const calm = prefersReducedMotion();
        // The clone's: how far below its place it trails (screens)
        const trail = clone && arriving && !calm ? ICE_CUT.parallax * (1 - cuts.arrive) ** 3 : 0;
        // Its top down the screen (screens): where the page has it — or, the parallax, still rising;
        // the clone's, trailing below that
        let top = cutEdge.arrive(cuts.arrive);
        if (parallax) top = cutShift(cuts.arrive, calm).arriving;
        else if (clone) top = 1 - cuts.arrive + trail;
        if (parallax) {
          const shift = arriving ? `translate3d(0, ${((top - 1 + cuts.arrive) * screen).toFixed(2)}px, 0)` : "";
          Object.assign(element.style, { transform: shift, pointerEvents: arriving ? "none" : "" });
        } else if (clone) {
          element.style.transform = trail ? `translate3d(0, ${(trail * screen).toFixed(2)}px, 0)` : "";
        }
        // Its foot's height up the screen (px), from whichever edge is being cut
        const foot = arriving ? (1 - top) * screen - tall : cutEdge.leave(cuts.leave) * screen;
        // The clone's crack slants: the mask needs each box across the screen too
        const maskOf = (offset, size, left = 0, wide = window.innerWidth) =>
          cutMask(cuts, {
            bottom: foot + tall - offset - size,
            screen,
            ...(clone && { slope: ICE_CUT.slope, left, width: wide, height: size }),
          });
        if (parts.length)
          parts.forEach(({ part, top: offset, tall: size, left, wide }) =>
            setMask(part, maskOf(offset, size, left, wide)),
          );
        else setMask(element, maskOf(0, tall));
        if (arrive) onCutRef.current?.(cuts.arrive, top);
      };
      const track = (side) => {
        const update = (self) => {
          cuts[side] = self.progress;
          apply();
        };
        return {
          onUpdate: update,
          onRefresh: (self) => {
            measure();
            update(self);
          },
        };
      };
      if (arrive)
        ScrollTrigger.create({
          trigger: element,
          ...(parallax || clone ? PARALLAX_SCROLL : CUT_SCROLL).arrive,
          ...track("arrive"),
        });
      if (leave) ScrollTrigger.create({ trigger: element, ...CUT_SCROLL.leave, ...track("leave") });

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", reset);
        Object.assign(element.style, { transform: "", pointerEvents: "" });
        setMask(element, "");
        parts.forEach(({ part }) => setMask(part, ""));
      };
    },
    { scope: ref },
  );

  return (
    <>
      {arrive && !parallax && !clone && space && <div aria-hidden="true" className={cn("h-cut-gap", gap)} />}
      {/* Under it, `gap`'s backdrop too: what the crack takes shows that, as the gap does */}
      <div className={gap}>
        <div ref={ref}>{children}</div>
      </div>
    </>
  );
}
