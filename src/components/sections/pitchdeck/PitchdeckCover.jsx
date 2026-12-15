import Image from "next/image";
import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import { siteConfig } from "@/config/site";
import { deckCover } from "@/data/pitchDeck";
import { cn } from "@/utils/cn";

/** Seconds between one cell's flicker and the next one's, so the words don't blink together */
const FLICKER_STEP = 0.37;

/**
 * The deck's first slide: the brand's blue under a grid of outlined cells (deckCover — twelve by
 * three from md up, three by three on phones), the logo in the middle. A few cells hold a word or
 * two, flickering now and then. Under the pointer a cell lights up — quick to come, slow to go —
 * and its words slide to its other end.
 */
export default function PitchdeckCover() {
  return (
    <PitchdeckSlide id={deckCover.id} tone="brand" pad={false}>
      <h1 id={`${deckCover.id}-title`} className="sr-only">
        {siteConfig.name} pitch deck
      </h1>

      <div className="absolute inset-deck-row grid grid-cols-3 grid-rows-3 font-mono text-deck-micro select-none md:grid-cols-12">
        {deckCover.cells.map((cell, index) => (
          <div
            key={index}
            className={cn(
              "group/cell relative -mr-px -mb-px flex-col overflow-hidden rounded-lg border border-paper/20 p-deck-row before:absolute before:inset-0 before:bg-paper/20 before:opacity-0 before:transition-opacity before:delay-300 before:duration-800 hover:before:opacity-80 hover:before:delay-0 hover:before:duration-300",
              cell.wide ? "hidden md:flex" : "flex",
            )}
          >
            {cell.lines && (
              <p
                className={cn(
                  "relative flex flex-col justify-end opacity-60 transition-[flex-grow] duration-1000 ease-out-expo",
                  cell.foot ? "grow group-hover/cell:grow-0" : "grow-0 group-hover/cell:grow",
                  cell.right && "text-right",
                )}
              >
                <span className="animate-flicker" style={{ animationDelay: `${(index * FLICKER_STEP).toFixed(2)}s` }}>
                  {cell.lines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </span>
              </p>
            )}
            {cell.mark && (
              <span aria-hidden="true" className={cn("relative block h-2 w-0.75 bg-paper", cell.foot && "mt-auto")} />
            )}
          </div>
        ))}
      </div>

      <Image
        src={siteConfig.logoLight}
        alt=""
        width={215}
        height={44}
        unoptimized
        className="pointer-events-none absolute top-1/2 left-1/2 h-auto w-7/12 -translate-1/2 md:w-3/8"
      />
    </PitchdeckSlide>
  );
}
