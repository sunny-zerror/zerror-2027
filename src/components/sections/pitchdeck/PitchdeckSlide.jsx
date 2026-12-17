import { cn } from "@/utils/cn";

/** A card's colours: paper with ink type, or the brand's blue (the cover) */
const TONES = {
  paper: "bg-paper text-ink",
  brand: "bg-brand text-paper",
};

/**
 * One slide of the pitch deck: a 16:9 card, sized and moved by PitchdeckDeck.jsx.
 *
 * From md up the slide is a screen that sticks at the top with its card in the middle, so the next
 * one rides up over it. The card is a size container: everything on it is set in hundredths of its
 * width (the deck's tokens, globals.css and fonts.css), so it reads the same at any size. On phones
 * the slides lie on top of one another under the progress bars, each filling the screen, and only
 * the one in view shows; a slide with more than fits scrolls inside its card.
 *
 *   id        the slide's, as in deckSlides (src/data/pitchDeck.js); its title takes id="<id>-title"
 *   tone      "paper" (default) or "brand"
 *   pad       false for a slide that runs to the card's edges (the cover)
 *   children  the slide: a column as tall as the card
 */
export default function PitchdeckSlide({ id, tone = "paper", pad = true, className, children }) {
  return (
    <section
      data-deck-slide
      aria-labelledby={`${id}-title`}
      className="pointer-events-none invisible absolute inset-x-gutter top-deck-top bottom-deck-foot first:visible md:visible md:sticky md:inset-auto md:top-0 md:flex md:h-screen md:items-center md:justify-center"
    >
      <div
        data-deck-card
        className={cn(
          "@container pointer-events-auto relative isolate size-full overflow-hidden rounded-2xl md:aspect-video md:h-auto md:w-deck-card",
          TONES[tone],
        )}
      >
        <div
          className={cn(
            "no-scrollbar flex size-full flex-col overflow-y-auto md:overflow-visible",
            pad && "p-deck-pad",
            className,
          )}
        >
          {children}
        </div>

        {/* Darkens the card into the page as the next ones cover it */}
        <div data-deck-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink opacity-0" />
      </div>
    </section>
  );
}
