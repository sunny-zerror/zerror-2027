import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import { deckStatements } from "@/data/pitchDeck";

/**
 * The studio, a slide for each of deckStatements: its line across the top; at the foot a small mono
 * caption on the left (when the slide has one) and, on the right, a paragraph or two — or a list, a
 * hairline under each point. On phones the caption sits over the text.
 */
export default function PitchdeckStudio() {
  return deckStatements.map((slide) => (
    <PitchdeckSlide key={slide.id} id={slide.id}>
      <h2 id={`${slide.id}-title`} className="primary-font text-deck-title">
        {slide.title}
      </h2>

      <div className="mt-auto grid gap-x-deck-gap gap-y-8 pt-deck-pad md:grid-cols-2">
        {slide.eyebrow ? (
          <p className="font-mono text-deck-label uppercase md:w-3/5">{slide.eyebrow}</p>
        ) : (
          // No caption: the words still keep to the right half
          <span aria-hidden="true" className="hidden md:block" />
        )}

        {slide.paragraphs && (
          <div className="space-y-deck-row text-deck-lead">
            {slide.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        )}

        {slide.points && (
          <ul className="text-deck-body">
            {slide.points.map((point) => (
              <li key={point} className="border-b border-ink/10 py-deck-gap first:pt-0">
                {point}
              </li>
            ))}
          </ul>
        )}
      </div>
    </PitchdeckSlide>
  ));
}
