"use client";

import Image from "next/image";
import { useRef } from "react";
import { caseStudies } from "@/data/caseStudies";
import { gsap, useGSAP } from "@/lib/gsap";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

// The 3D of the stack: how far away it's seen from (px), how far back a card leans as it rises,
// and, for each card that lands on it, how much a card behind shrinks, tips back and darkens
const PERSPECTIVE = 1200;
const RISE = 28;
const SINK_SCALE = 0.05;
const SINK_TILT = 8;
const SINK_SHADE = 0.12;

const sink = (depth) => ({ scale: 1 - SINK_SCALE * depth, rotationX: -SINK_TILT * Math.min(depth, 1) });

function CaseStudy({ study, number }) {
  return (
    <article
      data-case-card
      className="relative flex flex-col gap-stack overflow-hidden border border-line bg-paper p-grid md:h-full"
    >
      {/* Number and title on the left, the summary on the right */}
      <div className="flex flex-col gap-grid md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="mt-1.5 center size-6 shrink-0 rounded-full border border-current text-label text-muted"
          >
            {number}
          </span>
          <h3 className="h4 max-w-2xs secondary-font">
            <ScrambleReveal lines={[study.title]} />
          </h3>
        </div>
        <p className="text-caption text-muted md:max-w-2xs">{study.summary}</p>
      </div>

      {/* The cover down in the left corner, the figures in the right */}
      <div className="flex flex-col gap-stack md:min-h-0 md:flex-1 md:flex-row md:items-end md:justify-between">
        <div className="relative aspect-3/4 md:aspect-auto md:h-full md:w-3/8 md:shrink-0">
          <Image
            src={study.image}
            alt={study.alt}
            fill
            sizes="(min-width: 48rem) 27vw, 100vw"
            className="object-cover md:object-contain md:object-left-bottom"
          />
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {study.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-label text-muted">{stat.label}</dt>
              <dd className="h4 secondary-font">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Darkens the card as others land on it */}
      <div data-case-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-ink opacity-0" />
    </article>
  );
}

/**
 * Selected work: a white section. From md up the intro holds on the left while the case studies
 * stack on the right — each card is held under the header, the next rises out of the depth (leaning
 * back, standing up as it lands) and the ones beneath shrink, tip back and darken, their top edges
 * left showing. With reduced motion the cards still stack, without the 3D. On phones they're a column.
 */
export default function SoftwareAndToolsWork() {
  const sectionRef = useRef(null);
  const listRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => {
        const list = listRef.current;
        const slots = gsap.utils.toArray("[data-case]", list);
        const cards = slots.map((slot) => slot.querySelector("[data-case-card]"));
        const shades = slots.map((slot) => slot.querySelector("[data-case-shade]"));

        // The slots stick, so they're measured from the list: a card and the scroll held after it
        const step = () => slots[0].offsetHeight + parseFloat(getComputedStyle(list).rowGap);
        const heldAt = (slot) => parseFloat(getComputedStyle(slot).top);

        gsap.set(cards, { transformOrigin: "50% 0%", transformPerspective: PERSPECTIVE });

        slots.forEach((slot, k) => {
          if (k === 0) return;

          // From the card's top entering the screen to its landing under the header
          const arrival = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: list,
              start: () => `top+=${k * step()} bottom`,
              end: () => `top+=${k * step()} top+=${heldAt(slot)}`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          arrival.fromTo(
            cards[k],
            { rotationX: RISE, transformOrigin: "50% 100%" },
            { rotationX: 0, transformOrigin: "50% 100%" },
            0,
          );
          for (let i = 0; i < k; i++) {
            const depth = k - i;
            arrival.fromTo(cards[i], sink(depth - 1), { ...sink(depth), immediateRender: false }, 0);
            arrival.fromTo(
              shades[i],
              { opacity: SINK_SHADE * (depth - 1) },
              { opacity: SINK_SHADE * depth, immediateRender: false },
              0,
            );
          }
          // Once landed it pivots from its top like the rest, ready to sink in turn
          arrival.set(cards[k], { transformOrigin: "50% 0%" });
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="bg-paper py-section text-ink">
      <div className="flex flex-col gap-stack md:flex-row md:gap-0 md:pr-gutter">
        {/* Intro: the heading up top, the line about it down at the bottom */}
        <div className="flex flex-col gap-grid padding md:sticky md:top-header md:h-case md:w-[30vw] md:shrink-0 md:justify-between md:self-start">
          <h2 className="h4 w-min secondary-font">
            <ScrambleReveal lines={["Selected", "work"]} />
          </h2>
          <p className="flex max-w-xs gap-4 text-caption text-muted">
            <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 bg-brand" />
            Off-the-shelf tools are fine, until your business stops being off-the-shelf.
          </p>
        </div>

        <ol ref={listRef} className="mx-gutter flex flex-col gap-grid md:mx-0 md:flex-1 md:gap-case-hold">
          {caseStudies.map((study, index) => (
            <li
              key={study.title}
              data-case
              className="md:sticky md:h-case"
              style={{ top: `calc(var(--spacing-header) + ${index} * var(--spacing-case-peek))` }}
            >
              <CaseStudy study={study} number={index + 1} />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
