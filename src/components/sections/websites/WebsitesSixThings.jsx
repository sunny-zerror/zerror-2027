"use client";

import { useRef } from "react";
import PixelDial from "@/components/ui/PixelDial";
import { sixThings } from "@/data/sixThings";
import { useActiveStep } from "@/lib/useActiveStep";
import { cn } from "@/utils/cn";

/**
 * Six things. Every site. — a white section read one step at a time (src/data/sixThings.js): the
 * dial holds still on the left (on phones, at the top) while the six things scroll by on the
 * right. The one crossing the middle of the screen is the open step: its heading darkens and its
 * line shows beside it, the dial fills another sixth — sweeping round, or back on the way up —
 * and the icon's pixels flip over to the step's own (PixelDial).
 */
export default function WebsitesSixThings() {
  const listRef = useRef(null);
  const { active, from } = useActiveStep(listRef);

  return (
    <section className="relative bg-paper text-ink">
      <div className="container pt-stack">
        <h2 className="flex items-center gap-3 secondary-font text-caption" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          Six things. Every site.
        </h2>
      </div>

      <div className="container grid md:grid-cols-2">
        {/* The dial: held under the header on phones, in the middle of the screen from md up */}
        <div className="sticky top-header z-10 flex justify-center self-start bg-paper py-grid md:top-0 md:h-svh md:items-center md:bg-transparent md:py-0">
          <PixelDial
            icon={sixThings[active].icon}
            step={active}
            from={from}
            steps={sixThings.length}
            className="size-56 md:size-80"
          />
        </div>

        {/* A step each, a step's room above the first and below the last so each can reach the middle */}
        <ol ref={listRef} className="pb-step md:py-step">
          {sixThings.map((thing, index) => {
            const open = index === active;
            return (
              <li
                key={thing.title}
                className="grid h-step content-center gap-2 md:grid-cols-2 md:items-center md:gap-grid"
              >
                <h3
                  data-heading-effect
                  className={cn(
                    "h4 leading-tight uppercase transition-colors duration-500",
                    open ? "text-ink" : "text-ink/30",
                  )}
                >
                  {thing.title}
                </h3>
                <p
                  className={cn(
                    "max-w-2xs text-caption text-muted transition-opacity duration-500",
                    !open && "md:opacity-0",
                  )}
                >
                  {thing.text}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
