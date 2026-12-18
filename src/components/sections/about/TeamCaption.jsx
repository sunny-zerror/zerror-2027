"use client";

import { useRef } from "react";
import ScrambleText from "@/components/ui/ScrambleText";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";

/** The role follows the name by `delay` (s); out a touch quicker than in (text-scramble.js timings × scale) */
const HOVER = { delay: 0.12, scale: 1, outScale: 0.6 };

/**
 * A team card's name and role: hidden till the card (its parent) is hovered — or focused from the
 * keyboard — then scrambled in (text-scramble.js), silently (the text sound is for main headings only),
 * and out again as the pointer (or the focus) leaves (the user, 2026-12-14). With reduced motion they
 * simply appear and go; where there's no hover (touch) they're simply there.
 */
export default function TeamCaption({ name, role, className }) {
  const ref = useRef(null);
  const calm = usePrefersReducedMotion();

  useGSAP(
    () => {
      const card = ref.current.parentElement;
      const [first, second] = Array.from(ref.current.querySelectorAll("[data-scramble]"), (root) =>
        createScramble(root),
      );
      const both = (fn) => [first, second].forEach(fn);

      if (!window.matchMedia("(hover: hover)").matches) {
        both((scramble) => scramble.set(true));
        return () => both((scramble) => scramble.set(false));
      }

      const show = () => {
        if (calm) return both((scramble) => scramble.set(true));
        first.show({ scale: HOVER.scale });
        second.show({ scale: HOVER.scale, delay: HOVER.delay });
      };
      const hide = () => {
        if (calm) return both((scramble) => scramble.set(false));
        both((scramble) => scramble.hide({ scale: HOVER.outScale }));
      };
      // In while the pointer's on the card or the keyboard's focus is (a click's focus doesn't count)
      const on = { hovered: false, focused: false, shown: false };
      const update = () => {
        const wanted = on.hovered || on.focused;
        if (wanted === on.shown) return;
        on.shown = wanted;
        if (wanted) show();
        else hide();
      };
      const set = (key, value) => {
        on[key] = value;
        update();
      };
      const handlers = {
        pointerenter: () => set("hovered", true),
        pointerleave: () => set("hovered", false),
        focus: () => set("focused", card.matches(":focus-visible")),
        blur: () => set("focused", false),
      };
      Object.entries(handlers).forEach(([type, handler]) => card.addEventListener(type, handler));
      return () => {
        Object.entries(handlers).forEach(([type, handler]) => card.removeEventListener(type, handler));
        both((scramble) => scramble.set(false));
      };
    },
    { scope: ref, dependencies: [calm], revertOnUpdate: true },
  );

  return (
    <figcaption ref={ref} className={className}>
      <ScrambleText lines={[name]} className="block text-caption md:text-body" />
      <ScrambleText lines={[role]} className="block text-caption text-paper/70" />
    </figcaption>
  );
}
