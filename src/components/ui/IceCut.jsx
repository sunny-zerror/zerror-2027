"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { createCutSnap, CUT_MOTION, cutMask, cutShift } from "@/lib/ice-cut";

/**
 * A section in the IGLOO clone's ice cuts (src/lib/ice-cut.js), the sections either side cutting
 * their own sides. `arrive`: over the screen of scroll in which its top comes up the screen, it shows
 * below the crack, rising the last of the way into place, the pointer let through to what's still
 * above meanwhile — the whole of it masked, or only what's marked `data-cut-mask` in it (each by its
 * own box) when a canvas in it cuts its own side: `onCut(progress, top)` tells it how far the cut has
 * gone and where the section's top is on the screen (screens down it). `leave`: over the one in which
 * its foot goes up the screen, it drifts off only a little, easing in, the section after it (over it)
 * cutting it away. `snap` ("arrive" or "leave"): this section's end of that cut owns the clone's
 * auto-centre (one end of each cut does). With reduced motion it scrolls in and out as ever, the
 * crack crossing it.
 */
export default function IceCut({ arrive = false, leave = false, snap = null, onCut, children }) {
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
      // Its height and its masked parts' boxes (offset from its top, height), measured as the page is
      // laid out — its transform taken off for that (refreshInit)
      let tall = element.offsetHeight;
      let parts = [];
      const measure = () => {
        const top = element.getBoundingClientRect().top;
        tall = element.offsetHeight;
        parts = [...element.querySelectorAll("[data-cut-mask]")].map((part) => {
          const box = part.getBoundingClientRect();
          return { part, top: box.top - top, tall: box.height };
        });
      };
      const reset = () => {
        element.style.transform = "";
      };
      ScrollTrigger.addEventListener("refreshInit", reset);

      const mm = gsap.matchMedia();
      mm.add(CUT_MOTION, ({ conditions }) => {
        const snaps = { arrive: null, leave: null };
        if (!conditions.calm && snap) snaps[snap] = createCutSnap();
        const setMask = (node, mask) => Object.assign(node.style, { maskImage: mask, webkitMaskImage: mask });

        const apply = () => {
          const width = document.documentElement.clientWidth;
          const height = window.innerHeight;
          let transform = "";
          let top = 0;
          const arriving = cuts.arrive > 0 && cuts.arrive < 1;
          if (arriving) {
            top = cutShift(cuts.arrive, conditions.calm).arriving;
            transform = `translate3d(0, ${((top - 1 + cuts.arrive) * height).toFixed(2)}px, 0)`;
          } else if (cuts.leave > 0 && cuts.leave < 1) {
            const { leaving } = cutShift(cuts.leave, conditions.calm);
            transform = `translate3d(0, ${((cuts.leave - leaving) * height).toFixed(2)}px, 0)`;
          }
          element.style.transform = transform;
          element.style.pointerEvents = arriving ? "none" : "";
          // Each mask from its box's bottom edge, above the screen's — the section's top `top` of a screen down
          const maskOf = (offset, size) =>
            arriving
              ? cutMask(cuts.arrive, { width, height, bottom: height - top * height - offset - size }, true)
              : "";
          if (parts.length) parts.forEach(({ part, top: offset, tall: size }) => setMask(part, maskOf(offset, size)));
          else setMask(element, maskOf(0, tall));
          if (arrive) onCutRef.current?.(cuts.arrive, top);
        };
        const track = (side) => ({
          onUpdate: (self) => {
            cuts[side] = self.progress;
            apply();
            snaps[side]?.update(self.progress, self.start, self.end);
          },
          onRefresh: (self) => {
            measure();
            cuts[side] = self.progress;
            apply();
          },
        });
        if (arrive) ScrollTrigger.create({ trigger: element, start: "top bottom", end: "top top", ...track("arrive") });
        if (leave)
          ScrollTrigger.create({ trigger: element, start: "bottom bottom", end: "bottom top", ...track("leave") });
        return () => {
          Object.values(snaps).forEach((one) => one?.kill());
          Object.assign(element.style, { transform: "", pointerEvents: "" });
          setMask(element, "");
          parts.forEach(({ part }) => setMask(part, ""));
        };
      });

      return () => ScrollTrigger.removeEventListener("refreshInit", reset);
    },
    { scope: ref },
  );

  return <div ref={ref}>{children}</div>;
}
