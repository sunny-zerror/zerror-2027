"use client";

import { useEffect, useImperativeHandle, useRef } from "react";
import { pairs } from "@/data/heroStory";
import { siteSound } from "@/lib/audio/site-sound";
import { cn } from "@/utils/cn";

const SIDES = ["design", "development"];

/** A paragraph, by where its pair is: coming (below), showing — rising in once the last has gone — or gone (above) */
const STATES = {
  before: "translate-y-8 opacity-0 duration-500",
  shown: "translate-y-0 opacity-100 delay-300 duration-700 ease-out-expo",
  after: "-translate-y-8 opacity-0 duration-500",
};

/**
 * The paragraphs beside the hero's two halves as they hang apart (HeroStage): a pair a scroll —
 * `pair`, its index in heroStory's pairs (−1 before the first, past the last once they've gone) —
 * design's on the left, development's on the right, each in large type, level with the halves'
 * middle; the next scroll lifts the pair away and brings the next up in its place, with a blip.
 * The brick world says where the halves are through `ref.current.place(layout)`: { beside, left,
 * right, middle, below } in the stage's px. Beside them (from md up, the world standing the camera
 * where they fit) each paragraph stands in its column, from its half's side (`left`, `right`) out
 * to the gutter; on phones the pair goes under the halves (`below`: their lowest point), design's on
 * the left and development's on the right.
 */
export default function HeroIdeas({ ref, pair }) {
  const rootRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      place({ beside, left, right, middle, below }) {
        const root = rootRef.current;
        if (!root) return;
        root.toggleAttribute("data-beside", beside);
        root.style.setProperty("--left", `${left}px`);
        root.style.setProperty("--right", `${right}px`);
        root.style.setProperty("--middle", `${middle}px`);
        root.style.setProperty("--below", `${below}px`);
      },
    }),
    [],
  );

  useEffect(() => {
    if (pair >= 0 && pair < pairs.length) siteSound.play("point");
  }, [pair]);

  return (
    <div
      ref={rootRef}
      className="group/ideas pointer-events-none absolute inset-0 [--below:60%] [--left:25%] [--middle:50%] [--right:75%]"
    >
      <div className="absolute inset-x-gutter top-[calc(var(--below)+1.5rem)] grid gap-4 group-data-beside/ideas:contents">
        {SIDES.map((half) => (
          <div
            key={half}
            className={cn(
              "grid group-data-beside/ideas:absolute group-data-beside/ideas:top-(--middle) group-data-beside/ideas:-translate-y-1/2",
              half === "design"
                ? "justify-items-start text-left group-data-beside/ideas:right-[calc(100%-var(--left))] group-data-beside/ideas:left-gutter group-data-beside/ideas:justify-items-end group-data-beside/ideas:pr-3 group-data-beside/ideas:text-right"
                : "justify-items-end text-right group-data-beside/ideas:right-gutter group-data-beside/ideas:left-(--right) group-data-beside/ideas:justify-items-start group-data-beside/ideas:pl-3 group-data-beside/ideas:text-left",
            )}
          >
            {/* The pairs in one place: one shows, the rest wait below it or have gone above */}
            {pairs.map((item, index) => (
              <p
                key={item[half]}
                className={cn(
                  "h5 max-w-4/5 transition-[opacity,translate] [grid-area:1/1] md:max-w-idea-column md:text-h4",
                  STATES[index === pair ? "shown" : index < pair ? "after" : "before"],
                )}
              >
                {item[half]}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
