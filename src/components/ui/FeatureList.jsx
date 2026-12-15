"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

const pad = (number, length) => String(number).padStart(length, "0");

/** A thin cross where two rules meet, centred on the corner it's placed at */
function Cross({ className }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className={cn("absolute size-2.5 -translate-1/2 text-mist", className)}>
      <path d="M5 0v10M0 5h10" stroke="currentColor" />
    </svg>
  );
}

/**
 * One screen-tall part: an eyebrow (or none — the part carries on under the one before), a
 * heading (and `intro`) and a numbered list of `features` ({ title, description }) on one half
 * (`side`); the other half is left open — for a backdrop to show — with the count beside the
 * centre line. From md up, hovering a feature (or focusing or tapping it) slides the blue bar to
 * it and shows its description under the list; the last one stays shown. On phones it stacks,
 * every description open. Other props (e.g. data-shape) go on the part's box.
 *
 * From md up it's two bands: the eyebrow, heading and intro, in the content half and always a
 * stack's space clear of the rule under them; then the list and the count. They share the
 * screen's height 1 : 2 — the rule sits at the same height in every part — unless the heading
 * needs more, on short screens, and pushes the rule down.
 */
function FeaturePart({ side = "left", eyebrow, title, intro, features, ...props }) {
  const id = useId();
  const listRef = useRef(null);
  const barRef = useRef(null);
  const [active, setActive] = useState(0);
  const contentLeft = side === "left";

  // The edge of the content half: the page gutter outside, a step in from the centre line inside
  const outer = contentLeft ? "md:pl-gutter" : "md:pl-4";
  const content = contentLeft ? "md:col-start-1" : "md:col-start-2 md:pl-4";

  // The blue bar sits on the active row (it slides there: transition-transform), and follows it on resize
  useLayoutEffect(() => {
    const list = listRef.current;
    const place = () => {
      const row = list.querySelectorAll(":scope > li > button")[active];
      if (!row) return;
      // Measured on the row's item, inside its top border
      const item = row.parentElement;
      barRef.current.style.transform = `translateY(${item.offsetTop + item.clientTop}px)`;
      barRef.current.style.height = `${row.offsetHeight}px`;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active]);

  const list = (
    <div className={cn("relative md:row-start-1 md:pb-stack", contentLeft ? "md:col-start-1" : "md:col-start-2")}>
      <ol ref={listRef} className="relative divide-y divide-paper/10 border-y border-paper/10 md:border-t-0">
        <span
          ref={barRef}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bg-brand transition-transform duration-500 ease-out-expo max-md:hidden"
        />
        {features.map((feature, index) => {
          const current = index === active;
          const show = () => setActive(index);
          return (
            <li key={feature.title}>
              <button
                type="button"
                onMouseEnter={show}
                onFocus={show}
                onClick={show}
                aria-current={current || undefined}
                aria-describedby={`${id}-${index}`}
                className="relative grid w-full grid-cols-2 px-gutter py-4 text-left text-caption md:px-0 md:py-0"
              >
                <span
                  className={cn(
                    "tabular-nums transition-colors duration-300 md:py-4",
                    outer,
                    current ? "text-paper" : "text-mist",
                  )}
                >
                  {pad(index + 1, 3)}
                </span>
                <span className={cn("md:py-4 md:pl-4", contentLeft ? "md:pr-4" : "md:pr-gutter")}>{feature.title}</span>
              </button>
              {/* Phones: always open (screen readers hear it with the button, through aria-describedby) */}
              <p aria-hidden="true" className="-mt-2 px-gutter pb-4 text-caption text-mist md:hidden">
                {feature.description}
              </p>
            </li>
          );
        })}
        {/* Where the list meets the centre line, top and bottom */}
        <Cross className={cn("top-0 max-md:hidden", contentLeft ? "left-full" : "left-0")} />
        <Cross className={cn("top-full max-md:hidden", contentLeft ? "left-full" : "left-0")} />
      </ol>

      {/* The shown feature's description, under the titles; the others wait faded out in the same spot */}
      <div className="grid grid-cols-2 max-md:hidden">
        <div className={cn("col-start-2 grid pt-4 pl-4", contentLeft ? "pr-4" : "pr-gutter")}>
          {features.map((feature, index) => (
            <p
              key={feature.title}
              id={`${id}-${index}`}
              aria-hidden="true"
              className={cn(
                "col-start-1 row-start-1 max-w-2xs text-caption transition-opacity duration-500",
                index === active ? "opacity-100" : "opacity-0",
              )}
            >
              {feature.description}
            </p>
          ))}
        </div>
      </div>
    </div>
  );

  // Beside the centre line, mirrored: after it when the open half is on the right, before it on the left
  const count = (
    <div
      aria-hidden="true"
      className={cn(
        "py-4 text-caption tabular-nums max-md:hidden md:row-start-1",
        contentLeft ? "md:col-start-2 md:pl-4" : "md:col-start-1 md:pr-4 md:text-right",
      )}
    >
      {pad(active + 1, 2)} / {pad(features.length, 2)}
    </div>
  );

  // Bands that grow from nothing, 1 : 2, but never below what they hold; a full rule closes the part
  return (
    <div className="flex flex-col py-section md:min-h-svh md:border-b md:border-paper/10 md:py-0" {...props}>
      {/* The eyebrow, heading and intro, all in the content half */}
      <div className="grid md:grow md:basis-0 md:grid-cols-2 md:pt-header">
        <div className={cn("flex flex-col gap-grid px-gutter pb-stack", content)}>
          {eyebrow && (
            <p className="flex items-center gap-3 text-caption text-mist">
              <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
              {eyebrow}
            </p>
          )}
          <h2 className="h4 secondary-font">
            <ScrambleReveal lines={title} />
          </h2>
          {intro && <p className="max-w-sm text-body text-mist">{intro}</p>}
        </div>
      </div>

      {/* The list and the count, under a rule across the whole width */}
      <div className="relative grid md:grow-2 md:basis-0 md:grid-cols-2 md:border-t md:border-paper/10">
        {/* The rule between the numbers and the titles, all the way down to the part's closing rule */}
        <span
          aria-hidden="true"
          className={cn("absolute inset-y-0 w-px bg-paper/10 max-md:hidden", contentLeft ? "left-1/4" : "left-3/4")}
        />
        {list}
        {count}
      </div>
    </div>
  );
}

/**
 * A section on night with a see-through background, made of screen-tall `parts` (see FeaturePart:
 * { side, eyebrow, title, intro, features, and props such as data-shape for each part's box }),
 * one after another under one centre line. Other props go on the <section>.
 */
export default function FeatureList({ parts, className, ...props }) {
  return (
    <section className={cn("relative bg-night/85 text-paper md:bg-transparent", className)} {...props}>
      {/* The centre line, top to bottom through every part */}
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-paper/10 max-md:hidden" />
      {parts.map((part) => (
        <FeaturePart key={part.features[0].title} {...part} />
      ))}
    </section>
  );
}
