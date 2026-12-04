"use client";

import { useRef, useState } from "react";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";

/** In: the site's heading effect (GlobalAnimations, data-heading-effect) — its lines rise out of their masks */
const IN = { yPercent: 110, duration: 1.2, stagger: 0.1, ease: "expo.out" };

/** Out: the lines rise on up, out of their masks, before the next text comes in */
const OUT = { yPercent: -110, duration: 0.45, stagger: 0.05, ease: "expo.in" };

/**
 * Text that changes with the heading effect: when `text` changes, its lines rise away out of their
 * masks, then the new text's lines rise in — as the site's headings do (data-heading-effect). Each
 * text is its own element (keyed), so SplitText's lines never meet React's. The first text is
 * simply there. With reduced motion the text just changes.
 */
export default function RiseText({ text, as: Tag = "span", className }) {
  const ref = useRef(null);
  const splitRef = useRef(null);
  const nextRef = useRef(text);
  const calm = usePrefersReducedMotion();
  const [shown, setShown] = useState(text);
  const [entering, setEntering] = useState(false);

  // A new text: what's there rises away, then the new one takes its place
  useGSAP(
    () => {
      nextRef.current = text;
      if (text === shown) return;
      const lines = splitRef.current?.lines;
      if (calm || !lines?.length) {
        setShown(text);
        return;
      }
      gsap.killTweensOf(lines);
      gsap.to(lines, {
        ...OUT,
        onComplete: () => {
          setEntering(true);
          setShown(nextRef.current);
        },
      });
    },
    { dependencies: [text, calm] },
  );

  // Each text in its lines and masks (as the heading effect splits them), rising in when it's new
  useGSAP(
    () => {
      if (calm) return;
      const split = () => {
        const lines = SplitText.create(ref.current, { type: "lines", mask: "lines", tag: "span" });
        // Spans (they may sit inside a button), so blocks by hand — an inline mask can't clip, nor an
        // inline line move — and a little bleed so descenders aren't cropped by the masks
        lines.lines.forEach((line) => (line.style.display = "block"));
        lines.masks.forEach((mask) =>
          Object.assign(mask.style, { display: "block", paddingBottom: "0.1em", marginBottom: "-0.1em" }),
        );
        splitRef.current = lines;
        if (entering) gsap.from(lines.lines, IN);
      };
      // Split once the fonts are in, or the lines break in the wrong places
      if (document.fonts.status === "loaded") split();
      else document.fonts.ready.then(() => ref.current && split());
    },
    { dependencies: [shown, calm], scope: ref, revertOnUpdate: true },
  );

  return (
    <Tag key={shown} ref={ref} className={className}>
      {shown}
    </Tag>
  );
}
