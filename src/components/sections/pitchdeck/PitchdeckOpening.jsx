import Image from "next/image";
import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import { siteConfig } from "@/config/site";
import { deckMotto, deckStatements } from "@/data/pitchDeck";

/**
 * The deck's opening (slides 01–04): three statements, each alone on a blue card with its last
 * word in the accent face — the first card deepening to black, and naming the deck (the page's
 * h1) — then the logo over the studio's three words.
 */
export default function PitchdeckOpening() {
  return (
    <>
      {deckStatements.map(({ id, lead, accent }, index) => (
        <PitchdeckSlide key={id} id={id} head={index === 0 ? "h1" : "p"} className="justify-between gap-stack">
          {index === 0 && (
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-linear-to-tr from-void/85 via-void/35 to-transparent"
            />
          )}
          <h2 id={`${id}-title`} data-deck-rise className="max-w-5xl">
            {lead}
            <em className="accent-font">{accent}</em>
          </h2>
        </PitchdeckSlide>
      ))}

      <PitchdeckSlide id="zerror" className="justify-between gap-stack">
        <div className="flex grow flex-col items-center justify-center gap-6">
          <Image
            data-deck-fade
            src={siteConfig.logoLight}
            alt={siteConfig.name}
            width={215}
            height={44}
            unoptimized
            className="h-auto w-3/5 md:w-2/5"
          />
          <h2 id="zerror-title" data-deck-rise className="secondary-font text-body-lg text-paper/80">
            {deckMotto}
          </h2>
        </div>
      </PitchdeckSlide>
    </>
  );
}
