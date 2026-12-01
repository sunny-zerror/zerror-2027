"use client";

import { useId, useState } from "react";
import { cn } from "@/utils/cn";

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
 * A screen-tall section on night with a see-through background: an eyebrow, a heading (and
 * `intro`) and a numbered list of `features` ({ title, description }) on one half (`side`); the
 * other half is left open — for a backdrop to show — with the count beside the centre line.
 * From md up, hovering a feature (or focusing or tapping it) lights it and shows its description
 * under the list; the last one stays shown. On phones it stacks, every description open. Other
 * props (e.g. data-*) go on the <section>.
 *
 * From md up it's three bands: the eyebrow, top left; the heading, in the content half and always
 * a stack's space clear of the rule under it; then the list and the count. The heading and list
 * bands share the screen's height 1 : 2 — the rule sits at the same height in every section —
 * unless the heading needs more, on short screens, and pushes the rule down; the section only
 * grows past the screen when everything together needs it.
 */
export default function FeatureList({ side = "left", eyebrow, title, intro, features, className, ...props }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const contentLeft = side === "left";

  // The edge of the content half: the page gutter outside, a step in from the centre line inside
  const outer = contentLeft ? "md:pl-gutter" : "md:pl-4";
  const content = contentLeft ? "md:col-start-1" : "md:col-start-2 md:pl-4";

  const list = (
    <div className={cn("relative md:row-start-1 md:pb-stack", contentLeft ? "md:col-start-1" : "md:col-start-2")}>
      {/* The rule between the numbers and the titles, down to the bottom */}
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-paper/10 max-md:hidden" />

      <ol className="relative divide-y divide-paper/10 border-y border-paper/10 md:border-t-0">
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
                className={cn(
                  "grid w-full grid-cols-2 px-gutter py-4 text-left text-caption transition-colors duration-300 md:px-0 md:py-0",
                  current && "md:bg-electric",
                )}
              >
                <span className={cn("tabular-nums md:py-4", outer, current ? "text-paper" : "text-mist")}>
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

  return (
    <section
      className={cn("relative bg-night/85 py-section text-paper md:bg-transparent md:py-0", className)}
      {...props}
    >
      {/* The centre line, top to bottom */}
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-paper/10 max-md:hidden" />

      {/* Bands that grow from nothing, 1 : 2, but never below what they hold */}
      <div className="flex flex-col md:min-h-svh md:pt-header">
        <p className="flex items-center gap-3 px-gutter text-caption text-mist">
          <span aria-hidden="true" className="size-2 shrink-0 bg-electric" />
          {eyebrow}
        </p>

        <div className="grid md:grow md:basis-0 md:grid-cols-2">
          <div className={cn("flex flex-col gap-grid px-gutter pt-grid pb-stack", content)}>
            <h2 className="h4 secondary-font">{title}</h2>
            {intro && <p className="max-w-sm text-body text-mist">{intro}</p>}
          </div>
        </div>

        {/* The list and the count, under a rule across the whole width */}
        <div className="grid md:grow-2 md:basis-0 md:grid-cols-2 md:border-t md:border-paper/10">
          {list}
          {count}
        </div>
      </div>
    </section>
  );
}
