import { siteConfig } from "@/config/site";
import { deckSlides } from "@/data/pitchDeck";
import { cn } from "@/utils/cn";

/** A card's colours: the brand's blue, or the page's black inside a hairline */
const TONES = {
  brand: "border-paper/20 bg-brand",
  void: "border-paper/15 bg-void",
};

const twoDigits = (number) => String(number).padStart(2, "0");

/**
 * One slide of the pitch deck, looked up in deckSlides (src/data/pitchDeck.js) by its `id`: a card
 * in the brand's blue or the page's black (`tone`), with its name and number across the top.
 *
 * From md up the slides are a stack: each is a screen that sticks at the top, so the next one rides
 * up over it (PitchdeckDeck.jsx sets the cards back as they're covered). A slide with more to say
 * than its card holds is read by scrolling: the space after it is made as tall as what's left, and
 * its content moves up inside the card meanwhile. On phones the deck is a column of cards.
 *
 * Its #anchor is a mark of its own ahead of the slide: the slide sticks, the mark doesn't — so the
 * dial can measure from it and a link can land on it.
 *
 *   head      the element for the name across the top: "p", "h2" where it's the slide's only
 *             title, "h1" on the first slide (where it names the deck); false for none
 *   pad       false for a slide that runs to the card's edges (the clients grid)
 *   children  the slide; its own heading takes id="<id>-title" unless `head` is the title
 *
 * Inside, data-deck-rise brings a heading in line by line and data-deck-fade a block (="stagger":
 * its children, or only what's marked data-deck-fade-item, one after another) as the slide comes up.
 */
export default function PitchdeckSlide({ id, tone = "brand", head = "p", pad = true, className, children }) {
  const index = deckSlides.findIndex((slide) => slide.id === id);
  const { label } = deckSlides[index];
  const Head = head || "p";

  return (
    <>
      <span id={id} data-deck-marker className="block md:scroll-mt-0" />

      <section
        data-deck-slide
        aria-labelledby={`${id}-title`}
        className="px-gutter py-2 md:sticky md:top-0 md:h-svh md:p-0"
      >
        <div
          data-deck-card
          className={cn(
            "relative isolate flex flex-col overflow-hidden rounded-xl border text-paper md:absolute md:top-deck-top md:right-deck-rail md:bottom-deck-foot md:left-gutter md:origin-top",
            TONES[tone],
          )}
        >
          <div
            data-deck-content
            className={cn(
              "relative flex min-h-deck-slide shrink-0 grow flex-col md:min-h-0",
              pad && "p-6 md:p-10",
              className,
            )}
          >
            {head && (
              <header
                data-deck-fade
                className="relative flex items-center justify-between gap-grid text-label text-paper/60"
              >
                <Head id={head === "h2" ? `${id}-title` : undefined} className="secondary-font text-label">
                  {head === "h1" ? `${siteConfig.name} pitch deck` : label}
                </Head>
                <span aria-hidden="true" className="tabular-nums">
                  {twoDigits(index + 1)} / {twoDigits(deckSlides.length)}
                </span>
              </header>
            )}
            {children}
          </div>

          {/* Darkens the card as the next ones cover it */}
          <div data-deck-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-void opacity-0" />
        </div>
      </section>

      {/* From md up: as tall as the content runs past its card, so that much more scroll reads it */}
      <div data-deck-spacer aria-hidden="true" className="hidden md:block" />
    </>
  );
}
