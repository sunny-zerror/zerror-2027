"use client";

import { useCallback, useRef } from "react";
import { monthSteps } from "@/data/howAMonthRuns";
import { useActiveStep } from "@/lib/useActiveStep";
import { cn } from "@/utils/cn";
import MonthPhone from "./month-phone/MonthPhone";

/** Ticks on the ruler beside each step */
const TICKS = 30;

/** Milliseconds between neighbouring ticks as the ruler lights up (or goes out) from one step to the next */
const TICK_STEP = 8;

/**
 * How a month runs — a white section read one step at a time (src/data/howAMonthRuns.js): the
 * phone on its night card holds still on the left (on phones, under the header) while the steps
 * scroll by on the right. The one crossing the middle of the screen is open: its number turns
 * blue and its words dark, the ruler beside the steps lights down to it, and the phone opens its
 * tab (MonthPhone).
 */
export default function BrandingMarketingAndSeoHowAMonthRuns() {
  const bandRef = useRef(null);
  const listRef = useRef(null);

  // Where a step opens: crossing the middle of the screen — on phones, the middle of what the
  // phone's band leaves free below it, or the open step would be behind the phone
  const line = useCallback(() => {
    if (window.matchMedia("(min-width: 48rem)").matches) return "center";
    const band = bandRef.current;
    const bottom = parseFloat(getComputedStyle(band).top) + band.offsetHeight;
    return `${Math.round((bottom + window.innerHeight) / 2)}px`;
  }, []);
  const { active, from } = useActiveStep(listRef, line);

  // The ruler's ticks, counted down through every step: lit to the end of the open one
  const lit = (active + 1) * TICKS;
  const wasLit = (from + 1) * TICKS;

  return (
    <section className="relative bg-paper text-ink">
      <div className="container pt-stack">
        <h2 className="flex items-center gap-3 secondary-font text-caption" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          How a month runs
        </h2>
      </div>

      <div className="container grid md:grid-cols-5 md:gap-x-stack">
        {/* The phone: held under the header on phones, the steps scrolling up under it; in the middle of the screen from md up */}
        <div
          ref={bandRef}
          className="sticky top-header z-10 self-start bg-paper py-grid md:top-0 md:col-span-3 md:flex md:h-svh md:items-center md:bg-transparent md:pt-header md:pb-grid"
        >
          <MonthPhone
            tab={monthSteps[active].tab}
            className="h-phone-card md:aspect-7/6 md:h-auto md:max-h-full md:w-full"
          />
        </div>

        {/* A step each; from md up a step's room above the first and below the last, so each can reach the middle */}
        <ol ref={listRef} className="pb-step md:col-span-2 md:py-step">
          {monthSteps.map((step, index) => {
            const open = index === active;
            return (
              <li key={step.title} className="flex gap-6 py-8 md:h-step md:py-0">
                <span aria-hidden="true" className="flex w-4 shrink-0 flex-col justify-around max-md:hidden">
                  {Array.from({ length: TICKS }, (_, tick) => {
                    const at = index * TICKS + tick;
                    const on = at < lit;
                    // Lighting up top to bottom, going out bottom to top
                    const wait = on ? Math.max(0, at - wasLit) : Math.max(0, wasLit - 1 - at);
                    return (
                      <span
                        key={tick}
                        style={{ transitionDelay: `${wait * TICK_STEP}ms` }}
                        className={cn(
                          "h-px origin-left transition-[scale,background-color] duration-300",
                          on ? "bg-ink/60" : "scale-x-50 bg-ink/15",
                        )}
                      />
                    );
                  })}
                </span>

                <div className="self-center">
                  <span
                    className={cn(
                      "inline-block rounded-full px-2.5 py-0.5 text-label transition-colors duration-500",
                      open ? "bg-brand text-paper" : "text-ink/35 ring-1 ring-ink/15 ring-inset",
                    )}
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3
                    data-heading-effect
                    className={cn("h4 mt-3 transition-colors duration-500", open ? "text-ink" : "text-ink/25")}
                  >
                    {step.title}
                  </h3>
                  <p
                    className={cn(
                      "mt-2 max-w-md text-caption transition-colors duration-500",
                      open ? "text-muted" : "text-ink/25",
                    )}
                  >
                    {step.text}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
