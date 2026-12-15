"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import DecodeSwap from "@/components/ui/DecodeSwap";

const pad = (number) => String(number).padStart(2, "0");

/**
 * Work on a curve of cards round the viewer — `work` ([{ title, image, alt, facts }], from
 * src/data/), under the eyebrow `title` — drawn by WebGL (src/lib/webgl/work-carousel.js) over the
 * page's night backdrop (data-shape="none"): the front one bright and edged in white, the rest
 * turning brand blue as they go, all mirrored on the floor. It drifts round endlessly like the client
 * logos' marquee — faster as the page scrolls, round the other way while scrolling up — and can be
 * dragged or swiped, a card clicked to bring it to the front, or stepped with the arrow keys once
 * focused.
 *
 * Under it, the front project's name, where it sits in the set and two figures — out of the flow, in
 * room kept for them (h-work-info), so a longer name or other figures never move the cards.
 */
export default function WorkSlider({ title, work }) {
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const [front, setFront] = useState(0);
  // Focused from the keyboard: then each card that comes to the front is read out
  const [focused, setFocused] = useState(false);
  const [failed, setFailed] = useState(false);
  const count = work.length;
  const current = work[front];

  // Each cover through Next's image optimiser, twice as wide as the widest card — what the cards draw
  const covers = useMemo(
    () => work.map(({ image }) => getImageProps({ src: image, alt: "", width: 384, height: 240 }).props.src),
    [work],
  );

  useEffect(() => {
    let carousel;
    let cancelled = false;
    // three.js is only downloaded by pages that draw with it
    import("@/lib/webgl/work-carousel").then(({ createWorkCarousel }) => {
      if (cancelled) return;
      carousel = createWorkCarousel(stageRef.current, { track: trackRef.current, covers, onFront: setFront });
      if (!carousel) setFailed(true);
    });
    return () => {
      cancelled = true;
      carousel?.dispose();
    };
  }, [covers]);

  return (
    // #work: where a link to the page's work (/expertise/websites#work) lands
    <section
      id="work"
      data-shape="none"
      className="relative flex flex-col overflow-hidden py-section text-paper md:h-svh md:py-header"
    >
      {/* The cards, drawn over the whole section: their glow and their reflections reach past the track */}
      <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />

      <div className="relative container">
        <h2 className="flex items-center gap-3 secondary-font text-caption text-mist" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          {title}
        </h2>
      </div>

      {/* Where the cards stand, round its middle — it takes the drags, clicks and arrow keys */}
      <div
        ref={trackRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={title}
        onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
        className="relative h-96 shrink-0 cursor-grab touch-pan-y select-none active:cursor-grabbing md:h-auto md:grow"
      >
        <ul className="sr-only">
          {work.map((item) => (
            <li key={item.title}>{item.title}</li>
          ))}
        </ul>
        <p aria-live={focused ? "polite" : "off"} className="sr-only">
          {current.title}, {front + 1} of {count}
        </p>

        {/* Without WebGL 2, the first project's cover on its own */}
        {failed && (
          <div className="absolute top-1/2 left-1/2 aspect-16/10 w-work-card -translate-1/2 overflow-hidden rounded-xl border border-paper">
            <Image
              src={current.image}
              alt={current.alt}
              fill
              sizes="(min-width: 48rem) 21rem, 16rem"
              className="object-cover"
            />
          </div>
        )}
      </div>

      {/* The front project: its name, where it sits in the set, and its figures — set in the room kept for them */}
      <div className="relative container h-work-info shrink-0">
        <div className="absolute inset-x-gutter bottom-0 grid gap-stack md:grid-cols-3 md:items-end">
          <h3 className="h4 secondary-font md:max-w-xs">
            <DecodeSwap text={current.title} />
          </h3>

          <div aria-hidden="true" className="flex items-center gap-4 text-label tabular-nums md:justify-self-center">
            <span>{pad(front + 1)}</span>
            <span className="relative w-32 border-t border-dashed border-paper/30 md:w-40">
              <span
                className="absolute -top-px left-0 h-0.5 bg-brand transition-[width] duration-700 ease-out-expo"
                style={{ width: `${((front + 1) / count) * 100}%` }}
              />
            </span>
            <span className="text-mist">{pad(count)}</span>
          </div>

          <dl key={`facts-${front}`} className="flex animate-rise gap-10 md:justify-self-end">
            {current.facts.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse">
                <dt className="mt-1 text-label text-mist">{fact.label}</dt>
                <dd className="h5 secondary-font">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
