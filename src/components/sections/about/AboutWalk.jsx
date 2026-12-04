"use client";

import Image from "next/image";
import { Fragment, useRef } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import { siteConfig } from "@/config/site";
import { walkStops } from "@/data/aboutWalk";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/**
 * How the camera moves through each still while the walk holds there (docs: "the camera glides
 * right and closer", "turns to the arched door", "glides down the slope", "low over the water",
 * "tilts up into the Milky Way"): how far it pushes in, and where it drifts (% of the frame)
 */
const MOVES = {
  room: { scale: 1.1, x: -2, y: 0 },
  table: { scale: 1.08, x: -1.5, y: 0 },
  arch: { scale: 1.16, x: 0, y: 0 },
  glide: { scale: 1.2, x: 0, y: 1 },
  lake: { scale: 1.1, x: 1.5, y: 0 },
  sky: { scale: 1.06, x: 0, y: 2 },
};

/** Between two stills: a crossfade this long (share of the walk), while the camera keeps going */
const BLEND = 0.035;

/** The sky fades to the next section's black over the walk's last part */
const DUSK = [0.84, 1];

/** A heading's two lines, the accent word — its last appearance, as a whole word — in italics */
function Heading({ lines, accent }) {
  const accentLine = lines.findLastIndex((line) => line.split(" ").includes(accent));
  return lines.map((line, index) => {
    const words = line.split(" ");
    const accentAt = index === accentLine ? words.lastIndexOf(accent) : -1;
    return (
      <Fragment key={line}>
        {index > 0 && <br />}
        {words.map((word, at) => (
          <Fragment key={at}>
            {at === accentAt ? <em className="secondary-font italic">{word}</em> : word}
            {at < words.length - 1 && " "}
          </Fragment>
        ))}
      </Fragment>
    );
  });
}

/** Where a stop's words sit on its still — each in the calm part of the frame, never over the object */
const PLACES = {
  "top-left": "top-page left-gutter md:top-12",
  "bottom-right": "right-gutter bottom-16 text-right md:bottom-20",
  "middle-left": "left-gutter top-1/2 -translate-y-1/2",
};

/**
 * About's walk (docs: About · the walkthrough, frame by frame): one camera move through the planet
 * world, scrubbed by the scroll — the room, across it to the table, through the arch, out to the
 * lake and its four value icons, up into the sky — a stop at a time, each still pushing in as the
 * camera moves and blending into the next. Each stop's words rise in from behind a line as it
 * holds and leave as it moves on; then the sky darkens into the team's black. With reduced motion
 * the stills only crossfade and the words fade.
 */
export default function AboutWalk() {
  const sectionRef = useRef(null);

  useGSAP(
    () => {
      const stills = gsap.utils.toArray("[data-still]");
      const copies = gsap.utils.toArray("[data-copy]");
      const dusk = sectionRef.current.querySelector("[data-dusk]");
      const mm = gsap.matchMedia();

      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (context) => {
          const { motion } = context.conditions;
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom bottom",
              scrub: motion ? 0.4 : true,
            },
          });
          // The walk runs 0 → 1 on the timeline, as on the scroll
          timeline.set({}, {}, 1);

          walkStops.forEach((stop, index) => {
            const [from, to] = stop.at;
            const still = stills[index];
            const image = still.querySelector("img");
            // In over the last one (the first is there from the start)
            if (index > 0) timeline.fromTo(still, { opacity: 0 }, { opacity: 1, duration: BLEND }, from - BLEND / 2);
            if (motion) {
              const move = MOVES[stop.image];
              timeline.fromTo(
                image,
                { scale: 1, xPercent: 0, yPercent: 0 },
                { scale: move.scale, xPercent: move.x, yPercent: move.y, duration: to - from + BLEND },
                Math.max(0, from - BLEND / 2),
              );
            }
          });

          copies.forEach((copy) => {
            const stop = walkStops[Number(copy.dataset.copy)];
            const [from, to] = stop.at;
            const parts = copy.querySelectorAll("[data-part]");
            const first = from === 0;
            // Shown now: its words wait behind their lines, the rest faded out, till the walk gets there
            if (motion) gsap.set(copy, { autoAlpha: 1 });
            if (!motion) {
              if (!first) timeline.fromTo(copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.02 }, from + 0.01);
              timeline.to(copy, { autoAlpha: 0, duration: 0.02 }, to - 0.025);
              return;
            }
            // The words rise from behind their lines, one by one; later they rise away
            const split = SplitText.create(copy.querySelector("[data-words]"), { type: "lines,words", mask: "lines" });
            split.masks.forEach((mask) =>
              Object.assign(mask.style, { paddingBottom: "0.12em", marginBottom: "-0.12em" }),
            );
            if (first) {
              // The page opens here: the room's line plays in on its own, then leaves with the scroll
              gsap.from(split.words, { yPercent: 110, duration: 1.1, stagger: 0.06, ease: "expo.out", delay: 0.6 });
            } else {
              timeline.from(split.words, { yPercent: 110, duration: 0.025, stagger: 0.003 }, from + 0.01);
              if (parts.length)
                timeline.from(parts, { autoAlpha: 0, y: 16, duration: 0.02, stagger: 0.005 }, from + 0.012);
            }
            timeline.to(split.words, { yPercent: -110, duration: 0.02, stagger: 0.002 }, to - 0.03);
            if (parts.length) timeline.to(parts, { autoAlpha: 0, duration: 0.015 }, to - 0.03);
            // Gone once its words have risen away — no sliver of a letter left at a mask's edge
            timeline.to(copy, { autoAlpha: 0, duration: 0.005 }, to - 0.008);

            // The lake: each value lights in turn as the camera passes its icon
            const values = copy.querySelectorAll("[data-value]");
            values.forEach((value, i) => {
              const at = from + ((to - from) * (i + 0.6)) / (values.length + 0.8);
              timeline.fromTo(value, { opacity: 0.35 }, { opacity: 1, duration: 0.012 }, at);
              if (i < values.length - 1)
                timeline.to(value, { opacity: 0.35, duration: 0.012 }, at + (to - from) / (values.length + 0.8));
            });
          });

          timeline.fromTo(dusk, { opacity: 0 }, { opacity: 1, duration: DUSK[1] - DUSK[0] }, DUSK[0]);
        },
      );
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} aria-label="About Zerror" className="relative h-walk bg-void text-paper">
      <div className="sticky top-0 h-svh overflow-hidden">
        {walkStops.map((stop, index) => (
          <div key={stop.image} data-still className={cn("absolute inset-0 overflow-hidden", index > 0 && "opacity-0")}>
            <Image
              src={`/images/about/walk/${stop.image}.jpg`}
              alt={stop.alt}
              fill
              priority={index === 0}
              sizes="100vw"
              className="object-cover will-change-transform"
            />
          </div>
        ))}
        <div data-dusk aria-hidden="true" className="absolute inset-0 bg-void opacity-0" />

        {walkStops.map((stop, index) => {
          if (!stop.heading) return null;
          const Title = index === 0 ? "h1" : "h2";
          return (
            <div
              key={stop.image}
              data-copy={index}
              className={cn(
                "absolute flex max-w-xl flex-col gap-6 drop-shadow-lg",
                PLACES[stop.place ?? "top-left"],
                index > 0 && "invisible",
              )}
            >
              {stop.label && (
                <Eyebrow data-part className="-mb-1">
                  {stop.label}
                </Eyebrow>
              )}
              <Title className="text-h2 leading-none md:text-h1">
                {index === 0 && <span className="sr-only">About {siteConfig.name}: </span>}
                <span data-words className="block">
                  <Heading lines={stop.heading} accent={stop.accent} />
                </span>
              </Title>
              {stop.line && (
                <p data-part className="max-w-sm text-body-lg text-paper/75">
                  {stop.line}
                </p>
              )}
              {stop.values && (
                <ul data-part className="flex flex-wrap gap-x-5 gap-y-2 text-label">
                  {stop.values.map((value) => (
                    <li key={value} data-value>
                      {value}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
