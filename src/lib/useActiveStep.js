import { useState } from "react";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * For a list read one step at a time, a child of `listRef` each: the open step — the one crossing
 * `line`, a ScrollTrigger viewport position ("center", the middle of the screen, by default), or a
 * function returning one, worked out again whenever ScrollTrigger refreshes (on resize) — and the
 * one open before it, where a sweep starts from (PixelDial, How a month runs' ruler). Before the
 * first step it's the first, past the last the last. A `line` function must keep its identity
 * (useCallback).
 *
 * Worked out from the scroll position on every update rather than on entering a step, so a jump
 * or a fast fling straight past a step (or a reload halfway down) still lands on the right one.
 */
export function useActiveStep(listRef, line = "center") {
  const [step, setStep] = useState({ active: 0, from: 0 });

  useGSAP(
    () => {
      const at = typeof line === "function" ? line : () => line;
      const position = (edge) => () => `${edge} ${at()}`;

      // Each step's run of the scroll, measured afresh on every refresh
      const runs = [...listRef.current.children].map((item) =>
        ScrollTrigger.create({ trigger: item, start: position("top"), end: position("bottom") }),
      );
      const open = (scroll) => {
        const index = runs.findIndex((run) => scroll < run.end);
        const active = index < 0 ? runs.length - 1 : index;
        setStep((current) => (current.active === active ? current : { active, from: current.active }));
      };

      // Created after the runs, so it refreshes after them too
      ScrollTrigger.create({
        trigger: listRef.current,
        start: position("top"),
        end: position("bottom"),
        onUpdate: (self) => open(self.scroll()),
        onRefresh: (self) => open(self.scroll()),
      });
    },
    { scope: listRef, dependencies: [line] },
  );

  return step;
}
