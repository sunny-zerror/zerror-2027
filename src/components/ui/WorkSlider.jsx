"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import DecodeSwap from "@/components/ui/DecodeSwap";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const pad = (number) => String(number).padStart(2, "0");

/** Phones: the name and figures going (s), and the next ones rising in (s) from this far down (px) */
const SWAP = { out: 0.15, in: 0.3, rise: 16 };

/**
 * Work on a curve of cards round the viewer — `work` ([{ title, image, alt, facts, credit? }], from
 * src/data/), under the eyebrow `title` — drawn by WebGL (src/lib/webgl/work-carousel.js) over the
 * page's night backdrop (data-shape="none"): the front one bright and edged in white, the rest
 * turning brand blue as they go, all mirrored on the floor. It drifts round endlessly like the client
 * logos' marquee — faster as the page scrolls, round the other way while scrolling up — and can be
 * dragged or swiped, a card clicked to bring it to the front, or stepped with the arrow keys once
 * focused.
 *
 * Under it, the front project's name — with a small credit line under it where the project has one —
 * where it sits in the set and two figures — out of the flow, in room kept for them (h-work-info), so
 * a longer name or other figures never move the cards.
 *
 * Phones (the designer's phone frame, 2026-12-18): a screen tall, the ring zoomed round the card in
 * focus (top-work-ring), at rest until swiped; at the foot, a counter of segments and over it the
 * name (and credit) and the figures in two columns under a hairline — fading out on a swipe, the
 * next rising in (with reduced motion, only fading).
 */
export default function WorkSlider({ title, work }) {
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const swapRef = useRef(null);
  const swap = useRef(null);
  const [front, setFront] = useState(0);
  // Phones: the project the name and figures show — a moment behind `front`, while they swap
  const [shown, setShown] = useState(0);
  // Focused from the keyboard: then each card that comes to the front is read out
  const [focused, setFocused] = useState(false);
  const [failed, setFailed] = useState(false);
  const count = work.length;
  const current = work[front];
  const showing = work[shown];

  // Each cover through Next's image optimiser, twice as wide as the widest card — what the cards draw
  const covers = useMemo(
    () => work.map(({ image }) => getImageProps({ src: image, alt: "", width: 384, height: 240 }).props.src),
    [work],
  );

  // Phones: the name and figures out, swapped, and the next in — rising, or with reduced motion only fading
  useGSAP(
    (_, contextSafe) => {
      const block = swapRef.current;
      const mm = gsap.matchMedia();
      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        ({ conditions }) => {
          let timeline;
          swap.current = contextSafe((next) => {
            timeline?.kill();
            timeline = gsap
              .timeline()
              .to(block, { opacity: 0, duration: SWAP.out, ease: "power1.in" })
              .call(() => flushSync(() => setShown(next)))
              .fromTo(
                block,
                { opacity: 0, y: conditions.motion ? SWAP.rise : 0 },
                { opacity: 1, y: 0, duration: SWAP.in, ease: "power2.out" },
              );
          });
          return () => {
            timeline?.kill();
            swap.current = null;
          };
        },
      );
    },
    { scope: swapRef },
  );

  useEffect(() => {
    let carousel;
    let cancelled = false;
    const onFront = (index) => {
      setFront(index);
      if (swap.current) swap.current(index);
      else setShown(index);
    };
    // three.js is only downloaded by pages that draw with it
    import("@/lib/webgl/work-carousel").then(({ createWorkCarousel }) => {
      if (cancelled) return;
      carousel = createWorkCarousel(stageRef.current, { track: trackRef.current, covers, onFront });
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
      className="relative flex h-screen flex-col overflow-hidden pt-header text-paper md:py-header"
    >
      {/* The cards, drawn over the whole section: their glow and their reflections reach past the track */}
      <div ref={stageRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />

      <div className="relative container">
        <h2 className="flex items-center gap-3 secondary-font text-caption text-mist" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          {title}
        </h2>
      </div>

      {/* Where the cards stand, round its middle — it takes the drags, clicks and arrow keys. On phones,
          a band across the screen round the ring's middle */}
      <div
        ref={trackRef}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={title}
        onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
        className="relative shrink-0 cursor-grab touch-pan-y select-none active:cursor-grabbing max-md:absolute max-md:inset-x-0 max-md:top-work-ring max-md:h-work-track max-md:-translate-y-1/2 md:grow"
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
              sizes="(min-width: 48rem) 21rem, calc(100vw - 90px)"
              className="object-cover"
            />
          </div>
        )}
      </div>

      {/* The front project: its name (and its credit, if it has one), where it sits in the set, and its figures — set in the room kept for them */}
      <div className="relative container hidden h-work-info shrink-0 md:block">
        <div className="absolute inset-x-gutter bottom-0 grid gap-stack md:grid-cols-3 md:items-end">
          <div className="md:max-w-xs">
            <h3 className="text-subtitle">
              <DecodeSwap text={current.title} />
            </h3>
            {current.credit && (
              <p key={`credit-${front}`} className="mt-1.5 animate-rise text-caption text-mist">
                {current.credit}
              </p>
            )}
          </div>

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

      {/* Phones: at the foot, the project in focus — its name (and credit) and its figures under a
          hairline — over the counter, one segment a project */}
      <div className="absolute inset-x-0 bottom-work-foot container md:hidden">
        <div ref={swapRef}>
          <h3 className="line-clamp-2 text-title">{showing.title}</h3>
          {showing.credit && <p className="mt-1.5 text-caption text-mist">{showing.credit}</p>}
          <dl className="mt-5 grid grid-cols-2 gap-grid border-t border-paper/15 pt-5">
            {showing.facts.map((fact) => (
              <div key={fact.label} className="flex flex-col-reverse">
                <dt className="mt-2 text-eyebrow text-mist">{fact.label}</dt>
                <dd className="text-title">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div aria-hidden="true" className="mt-work-lift flex items-center gap-3 text-label tabular-nums">
          <span>{pad(front + 1)}</span>
          <span className="flex grow items-center gap-1">
            {work.map((item, index) => (
              <span
                key={item.title}
                className={cn(
                  "h-px grow transition-colors duration-300",
                  index === front ? "h-0.5 bg-brand" : "bg-paper/20",
                )}
              />
            ))}
          </span>
          <span className="text-mist">{pad(count)}</span>
        </div>
      </div>
    </section>
  );
}
