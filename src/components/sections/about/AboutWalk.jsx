"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import { siteConfig } from "@/config/site";
import { walkDusk, walkStills, walkStops } from "@/data/aboutWalk";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** A heading's lines, the accent word — its last appearance, as a whole word — in italics */
function Heading({ lines, accent }) {
  const accentLine = accent ? lines.findLastIndex((line) => line.split(" ").includes(accent)) : -1;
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

/**
 * Where a stop's words sit — each in the calm part of its frame, never over the object. On phones
 * the middle of the frame is the object's, so "middle-left" words go up under the header there
 */
const PLACES = {
  "top-left": "top-page left-gutter md:top-12",
  "bottom-right": "right-gutter bottom-16 text-right md:bottom-20",
  "middle-left": "top-page left-gutter md:top-1/2 md:-translate-y-1/2",
};

/**
 * A stop's words (shares of the walk): they start rising in this `early`, as the camera comes in,
 * and rise away `late` before it moves on — each word a little after the last
 */
const WORDS = {
  early: 0.012,
  late: 0.02,
  in: { duration: 0.018, stagger: 0.0025 },
  out: { duration: 0.014, stagger: 0.0015 },
};

/** Stops in a row under one label share a block: the label stays while their words take turns */
const blocks = walkStops.reduce((list, stop, index) => {
  const last = list[list.length - 1];
  if (last && stop.label && last.label === stop.label && last.place === stop.place) last.stops.push(index);
  else list.push({ label: stop.label, place: stop.place ?? "top-left", stops: [index] });
  return list;
}, []);

/** The still for a point of the walk (where WebGL can't run): the last stop reached */
const stillAt = (progress) => walkStops.findLast((stop) => progress >= stop.at[0] - 0.03)?.still ?? walkStops[0].still;

/**
 * About's walk (docs/about-copy-deck.md, "The planet walk"): the planet world, live
 * (src/lib/webgl/about-world.js) — the studio room, across to the table, out through the arched
 * door, down to the lake where the four values stand in the water, then up into the Milky Way —
 * scrubbed by the scroll. At each stop the camera holds and the words rise in from behind their
 * lines, then rise away as it moves on; at the end the sky darkens into the team's black. Without
 * WebGL the designer's frames stand in; with reduced motion the camera cuts from stop to stop and
 * the words fade.
 */
export default function AboutWalk() {
  const sectionRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  const [failed, setFailed] = useState(false);
  const [still, setStill] = useState(walkStops[0].still);

  // The world: three.js is only downloaded here
  useEffect(() => {
    let world = null;
    let cancelled = false;
    import("@/lib/webgl/about-world").then(({ createAboutWorld }) => {
      if (cancelled) return;
      world = createAboutWorld(hostRef.current, { surface: sectionRef.current, logo: siteConfig.logoLight });
      worldRef.current = world;
      if (!world) setFailed(true);
      else world.setProgress(progressRef.current);
    });
    return () => {
      cancelled = true;
      world?.dispose();
      worldRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const copies = gsap.utils.toArray("[data-copy]");
      const labels = gsap.utils.toArray("[data-label]");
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
            // The world follows the walk as the timeline plays it (eased by the scrub)
            onUpdate() {
              const progress = this.progress();
              progressRef.current = progress;
              worldRef.current?.setProgress(progress);
              setStill(stillAt(progress));
            },
          });
          // The walk runs 0 → 1 on the timeline, as on the scroll
          timeline.set({}, {}, 1);

          copies.forEach((copy) => {
            const [from, to] = walkStops[Number(copy.dataset.copy)].at;
            const parts = copy.querySelectorAll("[data-part]");
            const first = from === 0;
            const arrive = from - WORDS.early;
            const leave = to - WORDS.late;
            if (!motion) {
              if (!first) timeline.fromTo(copy, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, arrive);
              timeline.to(copy, { autoAlpha: 0, duration: 0.01 }, leave);
              return;
            }
            // Shown now: its words wait behind their lines till the camera comes, then rise in one by one
            gsap.set(copy, { autoAlpha: 1 });
            const split = SplitText.create(copy.querySelector("[data-words]"), { type: "lines,words", mask: "lines" });
            split.masks.forEach((mask) =>
              Object.assign(mask.style, { paddingBottom: "0.12em", marginBottom: "-0.12em" }),
            );
            if (first) {
              // The page opens here: the room's line plays in on its own, then leaves with the scroll
              gsap.from(split.words, { yPercent: 110, duration: 1.1, stagger: 0.06, ease: "expo.out", delay: 0.6 });
            } else {
              timeline.from(split.words, { yPercent: 110, ...WORDS.in }, arrive);
              if (parts.length)
                timeline.from(parts, { autoAlpha: 0, y: 16, duration: WORDS.in.duration }, arrive + 0.004);
            }
            timeline.to(split.words, { yPercent: -110, ...WORDS.out }, leave);
            if (parts.length) timeline.to(parts, { autoAlpha: 0, duration: WORDS.out.duration }, leave);
            // Gone once its words have risen away — no sliver of a letter left at a mask's edge
            timeline.to(copy, { autoAlpha: 0, duration: 0.004 }, to - 0.004);
          });

          // A block's label: in with its first stop, out with its last
          labels.forEach((label) => {
            const from = walkStops[Number(label.dataset.label)].at[0] - WORDS.early;
            const to = walkStops[Number(label.dataset.until)].at[1] - WORDS.late;
            if (motion) {
              gsap.set(label, { autoAlpha: 1 });
              timeline.from(label, { autoAlpha: 0, y: 16, duration: WORDS.in.duration }, from);
              timeline.to(label, { autoAlpha: 0, duration: WORDS.out.duration }, to);
            } else {
              timeline.fromTo(label, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, from);
              timeline.to(label, { autoAlpha: 0, duration: 0.01 }, to);
            }
          });

          timeline.fromTo(dusk, { opacity: 0 }, { opacity: 1, duration: walkDusk[1] - walkDusk[0] }, walkDusk[0]);
        },
      );
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} aria-label={`About ${siteConfig.name}`} className="relative h-walk bg-void text-paper">
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* The world, or the designer's frames where WebGL can't run */}
        <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
        {failed &&
          walkStills.map(({ id, alt }) => (
            <Image
              key={id}
              src={`/images/about/walk/${id}.jpg`}
              alt={alt}
              fill
              sizes="100vw"
              className={cn("object-cover transition-opacity duration-700", still === id ? "opacity-100" : "opacity-0")}
            />
          ))}
        <div data-dusk aria-hidden="true" className="absolute inset-0 bg-void opacity-0" />

        {blocks.map(({ label, place, stops }) => (
          <div key={stops[0]} className={cn("absolute flex max-w-xl flex-col gap-6 drop-shadow-lg", PLACES[place])}>
            {label && (
              <Eyebrow data-label={stops[0]} data-until={stops[stops.length - 1]} className="invisible -mb-1">
                {label}
              </Eyebrow>
            )}
            <div className="grid">
              {stops.map((index) => {
                const stop = walkStops[index];
                const Title = index === 0 ? "h1" : "h2";
                return (
                  <div
                    key={stop.id}
                    data-copy={index}
                    className={cn("col-start-1 row-start-1 flex flex-col gap-6", index > 0 && "invisible")}
                  >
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
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
