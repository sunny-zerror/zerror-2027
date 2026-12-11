"use client";

import { useEffect, useImperativeHandle, useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import { captions, keyPoints } from "@/data/heroStory";
import { siteSound } from "@/lib/audio/site-sound";
import { KEY_POINTS } from "@/lib/hero-story";
import { cn } from "@/utils/cn";

/** Each half's key points in order — the world's (brick-world POINTS): the half, its place down the column, and its index */
const POINTS = Object.entries(keyPoints).flatMap(([half, { points }], h, all) =>
  points.map((text, step) => ({
    half,
    text,
    step,
    index: all.slice(0, h).reduce((sum, [, other]) => sum + other.points.length, 0) + step,
  })),
);

/**
 * While the hero's two halves hang apart (HeroStage): beside the half the pointer is on (`half`), its
 * key points, one by one (KEY_POINTS) — each a label as a section's own (the brand square and a
 * caption: Eyebrow), level with its brick, and a line drawing from it to the brick, which pops out
 * of the half as the line reaches it (the world) — with a blip as each caption (`caption`, the one
 * showing) comes in. The brick world says where things are through `ref.current.place(layout)`:
 * { beside, left, right, middle, points: [{ x, y }] } in the stage's px. From md up (`beside`, the
 * world standing the camera where they fit) the labels stand from each half's side (`left`,
 * `right`) out towards the gutter; on phones there's no room beside them, and no hover. The points
 * are read out to screen readers whatever the pointer does.
 */
export default function HeroIdeas({ ref, caption, half }) {
  const rootRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      place({ beside, left, right, middle, points = [] }) {
        const root = rootRef.current;
        if (!root) return;
        root.toggleAttribute("data-beside", beside);
        root.style.setProperty("--left", `${left}px`);
        root.style.setProperty("--right", `${right}px`);
        root.style.setProperty("--middle", `${middle}px`);
        points.forEach(({ x, y }, index) => {
          root.style.setProperty(`--point-${index}-x`, `${x}px`);
          root.style.setProperty(`--point-${index}-y`, `${y}px`);
        });
      },
    }),
    [],
  );

  useEffect(() => {
    if (caption >= 0 && caption < captions.length) siteSound.play("point");
  }, [caption]);

  return (
    <div
      ref={rootRef}
      className="group/ideas pointer-events-none absolute inset-0 [--left:25%] [--middle:50%] [--right:75%]"
    >
      {/* Beside the half under the pointer, its key points: the label, then the line to its brick */}
      {POINTS.map(({ half: side, text, step, index }) => {
        const shown = half === side;
        const design = side === "design";
        const x = `var(--point-${index}-x, 50%)`;
        const y = `var(--point-${index}-y, 50%)`;
        // In one after another; out all at once
        const delay = shown ? KEY_POINTS.step * step * 1000 : 0;
        return (
          <div key={text} aria-hidden="true" className="hidden group-data-beside/ideas:contents">
            <span
              className={cn(
                "absolute h-px bg-paper/60 transition-transform",
                // Drawn from the label towards the brick
                design ? "origin-left" : "origin-right",
                shown ? "scale-x-100 ease-out" : "scale-x-0 duration-200",
              )}
              style={{
                top: y,
                left: design ? "var(--left)" : x,
                width: design ? `max(0px, calc(${x} - var(--left)))` : `max(0px, calc(var(--right) - ${x}))`,
                transitionDuration: shown ? `${KEY_POINTS.draw * 1000}ms` : undefined,
                transitionDelay: `${delay}ms`,
              }}
            />
            <Eyebrow
              className={cn(
                "absolute -translate-y-1/2 transition-opacity",
                design ? "flex-row-reverse pr-3" : "pl-3",
                shown ? "opacity-100 duration-300" : "opacity-0 duration-200",
              )}
              style={{
                top: y,
                ...(design ? { right: "calc(100% - var(--left))" } : { left: "var(--right)" }),
                transitionDelay: `${delay}ms`,
              }}
            >
              {text}
            </Eyebrow>
          </div>
        );
      })}

      {/* For screen readers: each half's key points */}
      <div className="sr-only">
        {Object.entries(keyPoints).map(([side, { label, points }]) => (
          <div key={side}>
            <p>{label}</p>
            <ul>
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
