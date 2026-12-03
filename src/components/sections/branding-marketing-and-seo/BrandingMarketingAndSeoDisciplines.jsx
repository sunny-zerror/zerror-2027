"use client";

import { useRef } from "react";
import PixelDial from "@/components/ui/PixelDial";
import { disciplines } from "@/data/disciplines";
import { useActiveStep } from "@/lib/useActiveStep";
import { cn } from "@/utils/cn";

/**
 * Five disciplines, one team. — Six things' dial and list on night, read one step at a time
 * (src/data/disciplines.js). See-through: the page's backdrop shows on its own behind it
 * (data-shape="none", the megaphone gone). The dial holds still on the left (on phones, at the
 * top) while the disciplines scroll by on the right; the one crossing the middle of the screen is
 * open — its heading lights up and its line shows beside it, the dial fills another fifth and the
 * icon's pixels flip over to its own (PixelDial).
 */
export default function BrandingMarketingAndSeoDisciplines() {
  const listRef = useRef(null);
  const { active, from } = useActiveStep(listRef);

  return (
    <section data-shape="none" className="relative text-paper">
      <div className="container pt-stack">
        <h2 className="flex items-center gap-3 secondary-font text-caption text-mist" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          Five disciplines, one team.
        </h2>
      </div>

      <div className="container grid md:grid-cols-2">
        {/* The dial: held under the header on phones, in the middle of the screen from md up */}
        <div className="sticky top-header z-10 flex justify-center self-start pt-grid pb-stack md:top-0 md:h-svh md:items-center md:py-0">
          {/* Phones: night behind the dial, fading out below it, so the list slides away under it rather than through it */}
          <span
            aria-hidden="true"
            className="absolute -inset-x-gutter inset-y-0 -z-10 bg-linear-to-b from-night from-85% to-transparent md:hidden"
          />
          <PixelDial
            tone="paper"
            icon={disciplines[active].icon}
            step={active}
            from={from}
            steps={disciplines.length}
            className="size-56 md:size-80"
          />
        </div>

        {/* A step each, a step's room above the first and below the last so each can reach the middle */}
        <ol ref={listRef} className="pb-step md:py-step">
          {disciplines.map((discipline, index) => {
            const open = index === active;
            return (
              <li
                key={discipline.title}
                className="grid h-step content-center gap-2 md:grid-cols-2 md:items-center md:gap-grid"
              >
                <h3
                  data-heading-effect
                  className={cn(
                    "h4 leading-tight uppercase transition-colors duration-500",
                    open ? "text-paper" : "text-paper/40",
                  )}
                >
                  {discipline.title}
                </h3>
                <p
                  className={cn(
                    "max-w-2xs text-caption text-paper/70 transition-opacity duration-500",
                    !open && "md:opacity-0",
                  )}
                >
                  {discipline.text}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
