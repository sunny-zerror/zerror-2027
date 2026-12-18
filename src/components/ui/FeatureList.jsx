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
 * centre line. From lg up, hovering a feature (or focusing or tapping it) slides the blue bar to
 * it and shows its description under the list; the last one stays shown. On phones and tablets it stacks,
 * every description open. Other props (e.g. data-shape) go on the part's box.
 *
 * From lg up it's two bands: the eyebrow, heading and intro, in the content half and always a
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
  const outer = contentLeft ? "lg:pl-gutter" : "lg:pl-4";
  const content = contentLeft ? "lg:col-start-1" : "lg:col-start-2 lg:pl-4";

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
    <div className={cn("relative lg:row-start-1 lg:pb-stack", contentLeft ? "lg:col-start-1" : "lg:col-start-2")}>
      <ol ref={listRef} className="relative divide-y divide-paper/10 border-y border-paper/10 lg:border-t-0">
        <span
          ref={barRef}
          aria-hidden="true"
          className="absolute inset-x-0 top-0 bg-brand transition-transform duration-500 ease-out-expo max-lg:hidden"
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
                className="relative grid w-full grid-cols-[auto_1fr] gap-x-6 px-gutter py-5 text-left text-body lg:grid-cols-2 lg:gap-x-0 lg:px-0 lg:py-0"
              >
                <span
                  className={cn(
                    "text-mist tabular-nums transition-colors duration-300 lg:py-4",
                    outer,
                    current && "lg:text-paper",
                  )}
                >
                  {pad(index + 1, 3)}
                </span>
                <span className={cn("lg:py-4 lg:pl-4", contentLeft ? "lg:pr-4" : "lg:pr-gutter")}>
                  {feature.title}
                  {/* Phones and tablets: always open, under its title (screen readers hear it through aria-describedby) */}
                  <span aria-hidden="true" className="mt-1 block text-mist lg:hidden">
                    {feature.description}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {/* Where the list meets the centre line, top and bottom */}
        <Cross className={cn("top-0 max-lg:hidden", contentLeft ? "left-full" : "left-0")} />
        <Cross className={cn("top-full max-lg:hidden", contentLeft ? "left-full" : "left-0")} />
      </ol>

      {/* The shown feature's description, under the titles; the others wait faded out in the same spot */}
      <div className="grid grid-cols-2 max-lg:hidden">
        <div className={cn("col-start-2 grid pt-4 pl-4", contentLeft ? "pr-4" : "pr-gutter")}>
          {features.map((feature, index) => (
            <p
              key={feature.title}
              id={`${id}-${index}`}
              aria-hidden="true"
              className={cn(
                "col-start-1 row-start-1 max-w-2xs text-body text-mist transition-opacity duration-500",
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
        "py-4 text-caption tabular-nums max-lg:hidden lg:row-start-1",
        contentLeft ? "lg:col-start-2 lg:pl-4" : "lg:col-start-1 lg:pr-4 lg:text-right",
      )}
    >
      {pad(active + 1, 2)} / {pad(features.length, 2)}
    </div>
  );

  // Bands that grow from nothing, 1 : 2, but never below what they hold; a full rule closes the part
  return (
    <div className="flex flex-col py-section lg:min-h-screen lg:border-b lg:border-paper/10 lg:py-0" {...props}>
      {/* The eyebrow, heading and intro, all in the content half */}
      <div className="grid lg:grow lg:basis-0 lg:grid-cols-2 lg:pt-header">
        <div className={cn("flex flex-col gap-grid px-gutter pb-stack", content)}>
          {eyebrow && (
            <p className="flex items-center gap-3 text-caption text-mist">
              <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
              {eyebrow}
            </p>
          )}
          <h2 className="text-title">
            <ScrambleReveal lines={title} />
          </h2>
          {intro && <p className="text-body text-mist md:max-w-sm">{intro}</p>}
        </div>
      </div>

      {/* The list and the count, under a rule across the whole width */}
      <div className="relative grid lg:grow-2 lg:basis-0 lg:grid-cols-2 lg:border-t lg:border-paper/10">
        {/* The rule between the numbers and the titles, all the way down to the part's closing rule */}
        <span
          aria-hidden="true"
          className={cn("absolute inset-y-0 w-px bg-paper/10 max-lg:hidden", contentLeft ? "left-1/4" : "left-3/4")}
        />
        {list}
        {count}
      </div>
    </div>
  );
}

/**
 * A section with a see-through background (no panel on phones and tablets either), made of screen-tall `parts` (see FeaturePart:
 * { side, eyebrow, title, intro, features, and props such as data-shape for each part's box }),
 * one after another under one centre line. Other props go on the <section>.
 */
export default function FeatureList({ parts, className, ...props }) {
  return (
    <section className={cn("relative text-paper", className)} {...props}>
      {/* The centre line, top to bottom through every part */}
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-paper/10 max-lg:hidden" />
      {parts.map((part) => (
        <FeaturePart key={part.features[0].title} {...part} />
      ))}
    </section>
  );
}
