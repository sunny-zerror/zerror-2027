"use client";

import { useImperativeHandle, useRef, useState } from "react";
import { ideas, sphereHalves } from "@/data/heroStory";
import { cn } from "@/utils/cn";

const pad = (n) => String(n).padStart(2, "0");

/** None showing, at first */
const NONE = ideas.map(() => false);

/** Each idea numbered within its half — its tag reads "Design · 01" */
const NUMBERS = ideas.map(
  (idea, index) => ideas.slice(0, index + 1).filter((other) => other.half === idea.half).length,
);

/**
 * The ideas of design and development, as the hero's two halves hang apart (HeroStage): three a
 * side, all coming up together, one after another, each at most two lines. The brick world says,
 * every frame of that stretch, which show, where
 * their bricks are and how they're laid out — through `ref.current.place(ideas, layout)`:
 * [{ x, y, edge, shown }] in the stage's px, and { beside, below }. Beside the halves (from md up,
 * the world standing the camera where they fit): each idea sits level with its brick — the brick
 * lights up, a square of the brand's blue on it, then a white line runs out to its half's column
 * (`edge`), then past the line's end its tag and the idea fade in. On phones each half's ideas are
 * listed under the halves (`below`: their lowest point), design's on the left and development's on
 * the right. Only this re-renders as they come and go — not the whole stage.
 */
export default function HeroIdeas({ ref }) {
  const rootRef = useRef(null);
  const itemRefs = useRef([]);
  const shownRef = useRef(NONE);
  const [shown, setShown] = useState(NONE);

  useImperativeHandle(
    ref,
    () => ({
      place(points, { beside, below }) {
        if (points.some((point, index) => point.shown !== shownRef.current[index])) {
          shownRef.current = points.map((point) => point.shown);
          setShown(shownRef.current);
        }
        const root = rootRef.current;
        if (!root) return;
        root.toggleAttribute("data-beside", beside);
        root.style.setProperty("--below", `${below}px`);
        points.forEach((point, index) => {
          const item = itemRefs.current[index];
          if (!item) return;
          if (!beside) {
            if (item.style.translate) item.style.translate = "";
            return;
          }
          item.style.translate = `${point.x}px ${point.y}px`;
          item.style.setProperty("--reach", `${Math.max(0, Math.abs(point.x - point.edge))}px`);
        });
      },
    }),
    [],
  );

  return (
    <div ref={rootRef} className="group/ideas pointer-events-none absolute inset-0 [--below:60%]">
      {["design", "development"].map((half) => (
        <ul
          key={half}
          aria-label={sphereHalves[half].label}
          className={cn(
            "absolute top-[calc(var(--below)+1.5rem)] grid content-start gap-3 group-data-beside/ideas:static",
            half === "design" ? "right-[calc(50%+0.5rem)] left-gutter" : "right-gutter left-[calc(50%+0.5rem)]",
          )}
        >
          {ideas.map((idea, index) =>
            idea.half !== half ? null : (
              <li
                key={idea.text}
                ref={(element) => {
                  itemRefs.current[index] = element;
                }}
                data-shown={shown[index] || undefined}
                className="group/point group-data-beside/ideas:absolute group-data-beside/ideas:top-0 group-data-beside/ideas:left-0"
              >
                {/* On its brick: a square of the brand's blue */}
                <span
                  aria-hidden="true"
                  className="absolute hidden size-2 -translate-1/2 scale-0 bg-brand transition-transform duration-300 ease-out-expo group-data-beside/ideas:block group-data-shown/point:scale-100"
                />
                {/* Its line, run out from the brick to its half's column once the brick's marked */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0 hidden h-px w-(--reach) scale-x-0 bg-paper/80 transition-transform duration-300 group-data-beside/ideas:block group-data-shown/point:scale-x-100 group-data-shown/point:delay-200 group-data-shown/point:duration-500 group-data-shown/point:ease-out-expo",
                    half === "design" ? "right-0 origin-right" : "left-0 origin-left",
                  )}
                />
                {/* Past its end, once it's there: the tag, then the idea — level with the line beside the halves */}
                <span
                  className={cn(
                    "block group-data-beside/ideas:absolute group-data-beside/ideas:top-0 group-data-beside/ideas:w-60 group-data-beside/ideas:-translate-y-1/2",
                    half === "design"
                      ? "group-data-beside/ideas:right-[calc(var(--reach)+0.75rem)] group-data-beside/ideas:text-right"
                      : "text-right group-data-beside/ideas:left-[calc(var(--reach)+0.75rem)] group-data-beside/ideas:text-left",
                  )}
                >
                  <span className="flex translate-y-1 flex-col gap-1 opacity-0 transition-[opacity,translate] duration-500 ease-out-expo group-data-shown/point:translate-y-0 group-data-shown/point:opacity-100 group-data-shown/point:delay-200 group-data-beside/ideas:group-data-shown/point:delay-600">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex items-center gap-2 text-label text-paper/60",
                        half === "design"
                          ? "group-data-beside/ideas:flex-row-reverse"
                          : "justify-end group-data-beside/ideas:justify-start",
                      )}
                    >
                      <span className="size-1.5 shrink-0 bg-brand" />
                      {sphereHalves[half].label} · {pad(NUMBERS[index])}
                    </span>
                    <span className="line-clamp-2 text-caption text-balance md:text-body">{idea.text}</span>
                  </span>
                </span>
              </li>
            ),
          )}
        </ul>
      ))}
    </div>
  );
}
