"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import DecodeSwap from "@/components/ui/DecodeSwap";
import { keyPoints, sphereHalves } from "@/data/heroStory";
import { cn } from "@/utils/cn";

const pad = (n) => String(n).padStart(2, "0");

/** None showing, at first */
const NONE = keyPoints.map(() => false);

/** Each point numbered within its half — its tag reads "Design · 01" */
const NUMBERS = keyPoints.map(
  (point, index) => keyPoints.slice(0, index + 1).filter((other) => other.half === point.half).length,
);

/**
 * On phones, where there's no room beside the halves, each half's points sit in a column at the top:
 * the points that come up together a row each
 */
const ROWS = keyPoints.map(
  (point, index) =>
    keyPoints.slice(0, index).filter((other) => other.half === point.half && other.step === point.step).length,
);

/**
 * The key points of design and development, as the hero's two halves hang apart (HeroStage). The
 * brick world says, every frame of that stretch, which show and where their bricks are — through
 * `ref.current.place(points)`: [{ x, y, edge, shown }] in the stage's px. From md up each sits beside
 * its brick: a square of the brand's blue on it, a line out to its half's column (`edge`), and at the
 * line's end its tag and its name, decoding in; on phones each half's are listed in a column at the
 * top. Only this re-renders as they come and go — not the whole stage.
 */
export default function HeroKeyPoints({ ref }) {
  const itemRefs = useRef([]);
  const shownRef = useRef(NONE);
  const wideRef = useRef(null);
  const [shown, setShown] = useState(NONE);

  useEffect(() => {
    wideRef.current = window.matchMedia("(min-width: 48rem)");
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      place(points) {
        if (points.some((point, index) => point.shown !== shownRef.current[index])) {
          shownRef.current = points.map((point) => point.shown);
          setShown(shownRef.current);
        }
        const wide = wideRef.current?.matches;
        points.forEach((point, index) => {
          const item = itemRefs.current[index];
          if (!item) return;
          if (!wide) {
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
    <div className="pointer-events-none absolute inset-0">
      {["design", "development"].map((half) => (
        <ul
          key={half}
          aria-label={sphereHalves[half].label}
          className={cn(
            "grid gap-y-2 max-md:absolute max-md:top-page max-md:mt-10",
            half === "design" ? "max-md:left-gutter" : "max-md:right-gutter max-md:justify-items-end",
          )}
        >
          {keyPoints.map((point, index) =>
            point.half !== half ? null : (
              <li
                key={point.label}
                ref={(element) => {
                  itemRefs.current[index] = element;
                }}
                data-shown={shown[index] || undefined}
                className={cn(
                  "group/point col-start-1 md:absolute md:top-0 md:left-0",
                  ROWS[index] ? "row-start-2" : "row-start-1",
                )}
              >
                {/* On its brick: a square of the brand's blue */}
                <span
                  aria-hidden="true"
                  className="absolute size-2 -translate-1/2 scale-0 bg-brand transition-transform duration-300 ease-out-expo group-data-shown/point:scale-100 max-md:hidden"
                />
                {/* Its line, out to its half's column */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-0 h-px w-(--reach) scale-x-0 bg-paper/60 transition-transform duration-300 group-data-shown/point:scale-x-100 group-data-shown/point:delay-100 group-data-shown/point:duration-500 group-data-shown/point:ease-out-expo max-md:hidden",
                    half === "design" ? "right-0 origin-right" : "left-0 origin-left",
                  )}
                />
                {/* At its end: the tag, then the point */}
                <span
                  className={cn(
                    "flex flex-col gap-1 whitespace-nowrap opacity-0 transition-opacity duration-300 group-data-shown/point:opacity-100 group-data-shown/point:delay-200 md:absolute md:top-0 md:-translate-y-1/2",
                    half === "design"
                      ? "md:right-[calc(var(--reach)+0.75rem)] md:items-end md:text-right"
                      : "max-md:items-end max-md:text-right md:left-[calc(var(--reach)+0.75rem)]",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex items-center gap-2 text-label text-paper/60",
                      half === "design" && "md:flex-row-reverse",
                    )}
                  >
                    <span className="size-1.5 shrink-0 bg-brand" />
                    {sphereHalves[half].label} · {pad(NUMBERS[index])}
                  </span>
                  <span className="sr-only">{point.label}</span>
                  <span aria-hidden="true" className="text-body">
                    <DecodeSwap text={shown[index] ? point.label : ""} />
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
