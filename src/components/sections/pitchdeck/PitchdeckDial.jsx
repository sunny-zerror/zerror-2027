import NavLink from "@/components/ui/NavLink";
import { deckSlides } from "@/data/pitchDeck";

/**
 * The dial's geometry: `step`° of the ring between one slide and the next; `minor` short ticks to
 * a step; the ticks carry on `pad` steps past the first and last slide, so the arc on screen is
 * never bare; and the ticks' lengths, in hundredths of the ring's radius (its SVG's units).
 */
export const DIAL = { step: 6, minor: 4, pad: 8, short: 1.75, long: 3.5 };

/** Milliseconds between one name and the next as they fan out, counted from the slide in view */
const FAN_STEP = 28;

const LAST = deckSlides.length - 1;

/** Every tick but the slides' own (those are their links'): where on the ring, in steps from the first slide */
const TICKS = Array.from({ length: (LAST + DIAL.pad * 2) * DIAL.minor + 1 }, (_, n) => n / DIAL.minor - DIAL.pad)
  .filter((at) => !Number.isInteger(at) || at < 0 || at > LAST)
  .map((at) => ({ at, long: Number.isInteger(at) }));

/**
 * The deck's index, from md up: a ring whose centre lies beyond the screen's right edge, so only an
 * arc of it shows, ticked like a watch's bezel. Every slide is a longer tick with its number
 * outside the ring; the slide in view sits at nine o'clock, against a fixed needle, its number
 * larger and its tick longer — and the ring turns with the scroll to bring the next one there
 * (PitchdeckDeck.jsx turns `data-deck-wheel` and sets each slide's `--near`, 1 at the needle to 0 a
 * step away). Under the pointer, or with the keyboard's focus in it, the slides' names fan out along their
 * ticks over a shade; a click glides to that slide (NavLink, by its #anchor).
 *
 * Only the numbers and ticks take the pointer at rest, so the card beside them stays in reach.
 */
export default function PitchdeckDial({ active }) {
  return (
    <nav
      aria-label="Slides"
      className="group/dial pointer-events-none fixed inset-y-0 right-0 z-30 hidden w-deck-dial-reach overflow-hidden md:block"
    >
      {/* The ring's centre */}
      <div className="absolute top-1/2 -right-deck-dial-out size-0">
        <div
          aria-hidden="true"
          className="absolute top-0 left-0 size-deck-dial-shade -translate-1/2 rounded-full bg-radial from-void/95 from-60% to-transparent to-70% opacity-0 transition-opacity duration-500 group-hover/dial:opacity-100 group-has-[:focus-visible]/dial:opacity-100"
        />

        <div data-deck-wheel className="absolute top-0 left-0 size-0">
          <svg
            viewBox="-100 -100 200 200"
            aria-hidden="true"
            className="absolute top-0 left-0 size-deck-dial-ring -translate-1/2 overflow-visible"
          >
            <circle r="100" fill="none" vectorEffect="non-scaling-stroke" className="stroke-paper/15" />
            {TICKS.map(({ at, long }) => (
              <line
                key={at}
                x1="-100"
                x2={-100 + (long ? DIAL.long : DIAL.short)}
                transform={`rotate(${-at * DIAL.step})`}
                vectorEffect="non-scaling-stroke"
                className={long ? "stroke-paper/40" : "stroke-paper/25"}
              />
            ))}
          </svg>

          <ol>
            {deckSlides.map((slide, index) => (
              <li
                key={slide.id}
                // Laid along its radius: from the centre out to the left, then turned to its place on the ring
                style={{ rotate: `${-index * DIAL.step}deg`, "--near": index === 0 ? 1 : 0 }}
                className="absolute top-0 right-0 flex h-8 w-deck-dial-reach origin-right -translate-y-1/2 items-center"
              >
                <NavLink
                  href={`#${slide.id}`}
                  aria-current={index === active ? "step" : undefined}
                  className="group/tick flex h-full items-center text-paper"
                >
                  {/* Outside the ring: the name, shown as the dial fans out, and the number */}
                  <span className="flex h-full w-deck-dial-fan items-center justify-end">
                    <span
                      style={{ transitionDelay: `${Math.abs(index - active) * FAN_STEP}ms` }}
                      className="flex h-full translate-x-3 items-center pr-4 pl-6 text-label whitespace-nowrap opacity-0 transition-[opacity,translate] duration-500 ease-out-expo group-hover/dial:pointer-events-auto group-hover/dial:translate-x-0 group-hover/dial:opacity-60 group-hover/tick:opacity-100 group-focus-visible/tick:opacity-100 group-has-[:focus-visible]/dial:translate-x-0 group-has-[:focus-visible]/dial:opacity-60"
                    >
                      {slide.label}
                    </span>
                    <span className="pointer-events-auto flex h-full items-center pr-2">
                      <span className="origin-right scale-[calc(1+0.5*var(--near))] text-label tabular-nums opacity-[calc(0.4+0.6*var(--near))] transition-opacity duration-300 group-hover/tick:opacity-100 group-focus-visible/tick:opacity-100">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </span>
                  </span>
                  {/* From the ring inwards: the slide's tick */}
                  <span className="pointer-events-auto flex h-full w-8 items-center">
                    <span className="h-px w-3 origin-left scale-x-[calc(1+var(--near))] bg-paper opacity-[calc(0.5+0.5*var(--near))] transition-opacity duration-300 group-hover/tick:opacity-100" />
                  </span>
                </NavLink>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* The needle: fixed at nine o'clock, where the slide in view comes to rest */}
      <div aria-hidden="true" className="absolute top-1/2 right-0 flex -translate-y-1/2 items-center">
        <span className="size-1.5 bg-brand ring-1 ring-paper/40" />
        <span className="h-px w-11 bg-paper/25" />
      </div>
    </nav>
  );
}
