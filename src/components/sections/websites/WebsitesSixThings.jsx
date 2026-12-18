"use client";

import { useRef } from "react";
import PixelDial, { PixelGlyph } from "@/components/ui/PixelDial";
import { sixThings } from "@/data/sixThings";
import { useActiveStep } from "@/lib/useActiveStep";
import { cn } from "@/utils/cn";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

/** The section's title, a small label with the brand square */
function Title({ className, ...props }) {
  return (
    <h2 className={cn("flex items-center gap-3 secondary-font text-caption", className)} {...props}>
      <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
      Six questions every client asks.
    </h2>
  );
}

/**
 * Phones (the designer's 04 · Six things · Mobile): one screen held while the scroll moves it on a
 * thing at a time — a step of scroll each (h-pin-step), read off empty steps under the held screen.
 * One centred stack: the title at the top, the dial and the open thing in the middle, a bar for each
 * thing at the foot, the open one blue. The dial fills a sixth per step and its icon's pixels flip
 * over (PixelDial); the label, question and answer rise 16px and fade in, the last ones leaving
 * upwards (or downwards, scrolling back). With reduced motion nothing is held: the six simply stack.
 */
function SixThingsPhone() {
  const stepsRef = useRef(null);
  const { active, from } = useActiveStep(stepsRef, "bottom");

  return (
    <div className="md:hidden">
      <div className="relative motion-reduce:hidden">
        <div className="sticky top-0 flex h-screen flex-col items-center justify-between px-gutter pt-header pb-16">
          <Title className="mt-4 self-start" />

          <div className="flex flex-col items-center gap-6">
            <PixelDial
              icon={sixThings[active].icon}
              step={active}
              from={from}
              steps={sixThings.length}
              className="size-six-dial"
            />
            {/* Each thing over the others; the open one shown */}
            <div className="grid w-six-words text-center">
              {sixThings.map((thing, index) => (
                <div
                  key={thing.title}
                  className={cn(
                    "col-start-1 row-start-1 transition-[opacity,translate] duration-300 ease-out",
                    index === active
                      ? "translate-y-0 opacity-100"
                      : cn("pointer-events-none opacity-0", index < active ? "-translate-y-4" : "translate-y-4"),
                  )}
                >
                  <p className="text-label text-muted">{thing.title}</p>
                  <h3 className="mt-2 text-subtitle text-ink">{`“${thing.question}”`}</h3>
                  <p className="mt-2 text-body text-muted">{thing.answer}</p>
                </div>
              ))}
            </div>
          </div>

          <ol aria-hidden="true" className="flex gap-1.5">
            {sixThings.map((thing, index) => (
              <li
                key={thing.title}
                className={cn("h-0.5 w-8 transition-colors duration-300", index === active ? "bg-brand" : "bg-ink/10")}
              />
            ))}
          </ol>
        </div>

        {/* The steps the held screen is read off, a step of scroll each */}
        <div ref={stepsRef} aria-hidden="true">
          {sixThings.map((thing) => (
            <div key={thing.title} className="h-pin-step" />
          ))}
        </div>
      </div>

      {/* Reduced motion: the six as a list, each with its own small icon */}
      <div className="hidden px-gutter py-section motion-reduce:block">
        <Title />
        <ol className="mt-stack grid gap-stack">
          {sixThings.map((thing) => (
            <li key={thing.title} className="flex gap-4">
              <PixelGlyph icon={thing.icon} className="size-10" />
              <div>
                <p className="text-label text-muted">{thing.title}</p>
                <h3 className="mt-2 text-subtitle text-ink">{`“${thing.question}”`}</h3>
                <p className="mt-2 text-body text-muted">{thing.answer}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/**
 * Six questions every client asks. — a white section read one step at a time (src/data/sixThings.js).
 * From md up the dial holds still on the left while the six questions scroll by on the right, each
 * under its small label, in quotation marks, with our answer below. The one crossing the middle of
 * the screen is the open step: its label and question darken and its answer shows, the dial fills
 * another sixth — sweeping round, or back on the way up — and the icon's pixels flip over to the
 * step's own (PixelDial). Phones have their own held screen (SixThingsPhone).
 */
export default function WebsitesSixThings() {
  const listRef = useRef(null);
  const { active, from } = useActiveStep(listRef);

  return (
    <section className="relative bg-paper text-ink">
      <SixThingsPhone />

      <div className="container pt-stack max-md:hidden">
        <Title data-reveal="fade" />
      </div>

      <div className="container grid grid-cols-2 max-md:hidden">
        {/* The dial, in the middle of the screen */}
        <div className="sticky top-0 z-10 flex h-screen items-center justify-center self-start">
          <PixelDial
            icon={sixThings[active].icon}
            step={active}
            from={from}
            steps={sixThings.length}
            className="size-96"
          />
        </div>

        {/* A step each, a step's room above the first and below the last so each can reach the middle */}
        <ol ref={listRef} className="py-step">
          {sixThings.map((thing, index) => {
            const open = index === active;
            return (
              <li key={thing.title} className="grid h-step content-center gap-3">
                <p className={cn("text-label transition-colors duration-500", open ? "text-muted" : "text-ink/30")}>
                  {thing.title}
                </p>
                <h3 className={cn("text-subtitle transition-colors duration-500", open ? "text-ink" : "text-ink/30")}>
                  <ScrambleReveal lines={[`“${thing.question}”`]} sound={false} />
                </h3>
                <p
                  className={cn("max-w-2xs text-body text-muted transition-opacity duration-500", !open && "opacity-0")}
                >
                  {thing.answer}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
