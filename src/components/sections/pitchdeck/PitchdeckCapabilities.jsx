import PitchdeckSlide from "@/components/sections/pitchdeck/PitchdeckSlide";
import { deckCapabilities } from "@/data/pitchDeck";

/**
 * What the studio does: deckCapabilities' groups side by side at the foot of the slide, each a mono
 * name over a hairline and its list — the names share one row (a subgrid), so a name that runs to
 * two lines keeps every hairline level. On phones the groups are rows, a rule over each, their
 * lists run on in a line.
 */
export default function PitchdeckCapabilities() {
  const { id, title, groups } = deckCapabilities;

  return (
    <PitchdeckSlide id={id}>
      <h2 id={`${id}-title`} className="primary-font text-deck-title">
        {title}
      </h2>

      <div className="mt-auto grid pt-deck-pad md:grid-cols-4 md:gap-x-deck-pad">
        {groups.map((group) => (
          <div
            key={group.name}
            className="border-t border-ink/30 py-deck-row md:row-span-2 md:grid md:grid-rows-subgrid md:border-0 md:py-0"
          >
            <h3 className="font-mono text-deck-label uppercase md:flex md:items-end md:border-b md:border-ink/10 md:pb-deck-row">
              {group.name}
            </h3>
            <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-deck-body text-muted md:mt-deck-gap md:block md:space-y-deck-row md:text-ink">
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </PitchdeckSlide>
  );
}
