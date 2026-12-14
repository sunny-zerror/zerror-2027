"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import ScrambleText from "@/components/ui/ScrambleText";
import { siteConfig } from "@/config/site";
import { walkStills, walkStops, walkValues } from "@/data/aboutWalk";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { CUT_SCROLL, cutEdge, cutMask } from "@/lib/ice-cut";
import { createScramble } from "@/lib/text-scramble";
import { whenEntered } from "@/utils/entry";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/**
 * Where a stop's words sit — each in the calm part of its frame, never over the object. On phones
 * the middle of the frame is the object's, so "middle-" words go up under the header there
 */
const PLACES = {
  "top-left": "top-page left-gutter md:top-12",
  "bottom-right": "right-gutter bottom-16 text-right md:bottom-20",
  "middle-left": "top-page left-gutter md:top-1/2 md:-translate-y-1/2",
  "middle-right": "top-page right-gutter md:top-1/2 md:-translate-y-1/2",
};

/**
 * A stop's words (shares of the walk): they start coming in this `early`, as the camera comes in,
 * and go `late` before it moves on. They scramble in and out as Home's do (text-scramble.js; the
 * user, 2026-12-14: no clip — no words rising out of masks — anywhere on About): the heading at the
 * clone's timings × `scale`, its line `line` s after it, leaving at × `outScale`; the label fades
 * (`part`). Played in time once the scroll reaches them — never scrubbed half-way (the user, 2026-12-09)
 */
const WORDS = {
  early: 0.016,
  late: 0.026,
  scale: 1,
  outScale: 0.6,
  line: 0.15,
  part: { in: 0.7, out: 0.35 },
};

/**
 * The lit value's words, under the lake's label (the user, 2026-12-14: no card, no hover — the scroll
 * lights each value in turn): on to the next, the old name and line scramble away, and `out` s later
 * the new ones scramble in, the line `line` s after its name
 */
const VALUE_WORDS = { out: 0.2, line: 0.15 };

/** Stops in a row under one label share a block: the label stays while their words take turns */
const blocks = walkStops.reduce((list, stop, index) => {
  const last = list[list.length - 1];
  if (last && stop.label && last.label === stop.label && last.place === stop.place) last.stops.push(index);
  else list.push({ label: stop.label, place: stop.place ?? "top-left", stops: [index] });
  return list;
}, []);

/** The still for a point of the walk (where WebGL can't run): the last stop reached */
const stillAt = (progress) => walkStops.findLast((stop) => progress >= stop.at[0] - 0.04)?.still ?? walkStops[0].still;

/** The lake's stop, where the values stand */
const VALUES = walkStops.find((stop) => stop.id === "values");

/** The last stop: its words stay to the walk's end, for the cut into the team to take them */
const LAST = walkStops.length - 1;

/**
 * About's planet (docs/about-copy-deck.md, "The planet walk"), live (src/lib/webgl/about-world.js):
 * the studio room, across to the table, out through the arched door, down to the lake where the
 * four values stand in the water together, then up into the universe — scrubbed by the scroll. At
 * each stop the camera holds and the words scramble in, then scramble away as it moves on. At the
 * lake the values wait, dim: the scroll lights each in turn, its name and line under the label
 * (VALUE_WORDS).
 *
 * The camera glides on one smooth path, slowing into each stop and easing out of it (the user,
 * 2026-12-09: no jolts — about-world.js), a screen or so of scroll for each move. The last stop's
 * words — who we build for — stay to the walk's end, and the walk cuts away into the team through the
 * IGLOO clone's ice cut (src/lib/ice-cut.js, CUT_SCROLL): nothing pinned through it — the walk scrolls
 * off at the page's pace, its foot frosted away into a level crack, the world cutting its side and
 * its lens opening wide, the team scrolling in under the same crack (IceCut; the user, 2026-12-14). Without WebGL the designer's frames stand in; with reduced motion the camera cuts from stop to
 * stop and the words fade.
 */
export default function AboutWalk() {
  const rootRef = useRef(null);
  // The stage's words (and stills, without WebGL), which the crack takes as the walk leaves
  const overlayRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  // How far the cut into the team has gone (0–1), the stage with it, and the lens's opening (0–1)
  const cutRef = useRef({ progress: 0, lift: 0, wide: 0 });
  const [failed, setFailed] = useState(false);
  const [still, setStill] = useState(walkStops[0].still);
  // The value the scroll's on at the lake (a quarter of the stop each)
  const [active, setActive] = useState(null);
  // Plays a value's name and line in, the others' out (set up with the motion, below)
  const showValueRef = useRef(null);
  const activeRef = useRef(null);
  // The values' words, under the lake's label
  const valueWordsRef = useRef(null);

  // The world: three.js is only downloaded here
  useEffect(() => {
    let world = null;
    let cancelled = false;
    import("@/lib/webgl/about-world").then(({ createAboutWorld }) => {
      if (cancelled) return;
      world = createAboutWorld(hostRef.current, {
        surface: rootRef.current,
        logo: siteConfig.logoLight,
      });
      worldRef.current = world;
      if (!world) setFailed(true);
      else {
        world.setProgress(progressRef.current);
        world.setHover(activeRef.current);
        world.setCut(cutRef.current.progress, cutRef.current.lift, cutRef.current.wide);
      }
    });
    return () => {
      cancelled = true;
      world?.dispose();
      worldRef.current = null;
    };
  }, []);

  // The value the scroll is on glows, its name and line under the label
  useEffect(() => {
    activeRef.current = active;
    worldRef.current?.setHover(active);
    showValueRef.current?.(active);
  }, [active]);

  useGSAP(
    () => {
      const copies = gsap.utils.toArray("[data-copy]");
      const labels = gsap.utils.toArray("[data-label]");
      const mm = gsap.matchMedia();

      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (context) => {
          const { motion } = context.conditions;
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: rootRef.current,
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

          // Each stop's words and each block's label: before (waiting), in, or after (gone) — by where
          // the walk is; each change plays in time, whole, however fast the scroll goes. The words
          // scramble in and out (text-scramble.js); a label fades. Coming in, a label that's hidden
          // starts again from below (one still half there goes on from where it is, without a jump)
          const below = (targets, from) =>
            gsap.utils.toArray(targets).forEach((target) => {
              if (Number(gsap.getProperty(target, "opacity")) < 0.5) gsap.set(target, from);
            });
          const partIn = (targets, delay = 0.15) => {
            below(targets, { autoAlpha: 0, y: 16 });
            gsap.to(targets, {
              autoAlpha: 1,
              y: 0,
              duration: WORDS.part.in,
              delay,
              ease: "power2.out",
              overwrite: true,
            });
          };
          const partOut = (targets) =>
            gsap.to(targets, { autoAlpha: 0, y: -16, duration: WORDS.part.out, ease: "power2.in", overwrite: true });

          // Every scramble made here, put back (hidden) when the motion setting changes
          const scrambles = [];
          const scramble = (element) => {
            const made = createScramble(element);
            scrambles.push(made);
            return made;
          };

          // The page's door (the loading screen): the room's words wait behind it till the visitor
          // enters, or they'd have scrambled in unseen
          const door = { open: false, waiting: null };
          whenEntered().then(() => {
            door.open = true;
            door.waiting?.();
            door.waiting = null;
          });

          const players = [];
          const place = (progress) => {
            if (VALUES) {
              const [from, to] = VALUES.at;
              const into = (progress - from) / (to - WORDS.late - from);
              const at = Math.min(walkValues.length - 1, Math.max(0, Math.floor(into * walkValues.length)));
              setActive(progress >= from - WORDS.early && progress < to - WORDS.late ? walkValues[at].key : null);
            }
            players.forEach((player) => {
              const state = progress < player.from ? "before" : player.stays || progress < player.to ? "in" : "after";
              if (state === player.state) return;
              player.state = state;
              player.play(state);
            });
          };

          copies.forEach((copy) => {
            const index = Number(copy.dataset.copy);
            const [from, to] = walkStops[index].at;
            const words = copy.querySelector("[data-words]");
            const line = copy.querySelector("[data-line]");
            const first = from === 0;
            // The last stop's words stay: the cut into the team takes them
            const stays = index === LAST;
            const arrive = first ? -Infinity : from - WORDS.early;
            const leave = to - WORDS.late;
            const heading = words && scramble(words);
            const after = line && scramble(line);
            if (!motion || !heading) {
              heading?.set(true);
              after?.set(true);
              players.push({
                from: arrive,
                to: leave,
                stays,
                state: first ? "in" : "before",
                play: (state) => gsap.set(copy, { autoAlpha: state === "in" ? 1 : 0 }),
              });
              return;
            }
            gsap.set(copy, { autoAlpha: 1 });
            players.push({
              from: arrive,
              to: leave,
              stays,
              state: "before",
              play(state) {
                if (state === "in") {
                  if (first && !door.open) {
                    door.waiting = () => this.state === "in" && this.play("in");
                    return;
                  }
                  // The page opens on the room's line: it waits a moment for the page
                  const delay = first && !this.played ? 0.6 : 0;
                  this.played = true;
                  heading.show({ delay, scale: WORDS.scale, onStart: () => siteSound.play("manifesto") });
                  after?.show({ delay: delay + WORDS.line, scale: WORDS.scale });
                  return;
                }
                heading.hide({ scale: WORDS.outScale });
                after?.hide({ scale: WORDS.outScale });
              },
            });
          });

          // A block's label: in with its first stop, out with its last — the last block's staying
          labels.forEach((label) => {
            const until = Number(label.dataset.until);
            const from = walkStops[Number(label.dataset.label)].at[0];
            players.push({
              from: from === 0 ? -Infinity : from - WORDS.early,
              to: walkStops[until].at[1] - WORDS.late,
              stays: until === LAST,
              state: "before",
              play: (state) =>
                motion
                  ? state === "in"
                    ? partIn(label, 0)
                    : partOut(label)
                  : gsap.set(label, { autoAlpha: state === "in" ? 1 : 0 }),
            });
          });
          labels.forEach((label) => gsap.set(label, { autoAlpha: 0, y: motion ? 16 : 0 }));

          // The values' words: one value's name and line at a time, scrambling in under the label —
          // with the words' sound, as every heading's; on to another, the old words scramble away first
          const wordsBox = valueWordsRef.current;
          const values = walkValues.map(({ key }) => {
            const copy = wordsBox.querySelector(`[data-value-copy="${key}"]`);
            return {
              key,
              title: scramble(copy.querySelector("[data-value-title]")),
              line: scramble(copy.querySelector("[data-value-line]")),
            };
          });
          let current = null;
          let entering = null;
          showValueRef.current = (key) => {
            if (key === current) return;
            const previous = values.find((value) => value.key === current);
            const next = values.find((value) => value.key === key);
            current = key;
            entering?.kill();
            const enter = () => {
              values.forEach((value) => {
                if (value === next) return;
                value.title.set(false);
                value.line.set(false);
              });
              if (!motion) {
                next.title.set(true);
                next.line.set(true);
                return;
              }
              next.title.show({ scale: WORDS.scale, onStart: () => siteSound.play("manifesto") });
              next.line.show({ delay: VALUE_WORDS.line, scale: WORDS.scale });
            };
            if (!motion || !previous) {
              if (next) enter();
              else
                values.forEach((value) => {
                  value.title.set(false);
                  value.line.set(false);
                });
              return;
            }
            previous.title.hide({ scale: WORDS.outScale });
            previous.line.hide({ scale: WORDS.outScale });
            if (next) entering = gsap.delayedCall(VALUE_WORDS.out, enter);
          };
          showValueRef.current(activeRef.current);
          place(progressRef.current);
          timeline.eventCallback("onUpdate", function update() {
            const progress = this.progress();
            progressRef.current = progress;
            worldRef.current?.setProgress(progress);
            setStill(stillAt(progress));
            place(progress);
          });
          return () => {
            entering?.kill();
            door.waiting = null;
            showValueRef.current = null;
            scrambles.forEach((made) => made.set(false));
          };
        },
      );
    },
    { scope: rootRef },
  );

  // The ice cut into the team (CUT_SCROLL.leave: the crack's band running along the walk's foot, the
  // team's own along its top, IceCut): nothing held or pinned — the walk scrolls off at the
  // page's pace (the user, 2026-12-14), its foot frosted away into the level crack, its words
  // following it, the world cutting its side and opening its lens wide — the team scrolling in under
  // it, its top cut too (IceCut). With reduced motion, the lens as it was
  useGSAP(
    () => {
      const overlay = overlayRef.current;
      const cut = ({ progress }) => {
        const screen = window.innerHeight;
        const calm = prefersReducedMotion();
        // How far up the screen the walk's foot has gone (screens), at the page's own pace
        const lift = Math.max(0, cutEdge.leave(progress));
        const mask = cutMask({ leave: progress }, { bottom: lift * screen, screen });
        Object.assign(overlay.style, { maskImage: mask, webkitMaskImage: mask });
        const wide = calm ? 0 : progress * progress * (3 - 2 * progress);
        cutRef.current = { progress, lift, wide };
        worldRef.current?.setCut(progress, lift, wide);
      };
      ScrollTrigger.create({ trigger: rootRef.current, ...CUT_SCROLL.leave, onUpdate: cut, onRefresh: cut });
      return () => {
        Object.assign(overlay.style, { maskImage: "", webkitMaskImage: "" });
      };
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} aria-label={`About ${siteConfig.name}`} className="relative h-walk bg-void text-paper">
      {/* The stage, pinned while the walk plays */}
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* The world */}
        <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
        {/* Over it, what the crack takes with it: the designer's frames where WebGL can't run, the words */}
        <div ref={overlayRef} className="pointer-events-none absolute inset-0">
          {failed &&
            walkStills.map(({ id, alt }) => (
              <Image
                key={id}
                src={`/images/about/walk/${id}.jpg`}
                alt={alt}
                fill
                sizes="100vw"
                className={cn(
                  "object-cover transition-opacity duration-700",
                  still === id ? "opacity-100" : "opacity-0",
                )}
              />
            ))}

          {blocks.map(({ label, place, stops }) => {
            const titled = stops.some((index) => walkStops[index].heading);
            return (
              <div
                key={stops[0]}
                className={cn("absolute flex max-w-xl flex-col gap-6 drop-shadow-lg lg:max-w-4xl", PLACES[place])}
              >
                {label && (
                  <Eyebrow
                    as={titled ? "p" : "h2"}
                    data-label={stops[0]}
                    data-until={stops[stops.length - 1]}
                    className="invisible -mb-1"
                  >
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
                        {stop.heading ? (
                          <Title className="text-h2 leading-none md:text-h1">
                            {index === 0 && <span className="sr-only">About {siteConfig.name}: </span>}
                            <span data-words className="block">
                              <ScrambleText
                                lines={stop.heading}
                                accent={stop.accent}
                                accentClassName="secondary-font italic"
                              />
                            </span>
                          </Title>
                        ) : (
                          // The lake: the lit value's name and line, one at a time (VALUE_WORDS)
                          <ul ref={valueWordsRef} className="grid">
                            {walkValues.map(({ key, title, line }) => (
                              <li
                                key={key}
                                data-value-copy={key}
                                aria-current={active === key || undefined}
                                className="col-start-1 row-start-1 flex flex-col gap-6"
                              >
                                <h3 data-value-title className="text-h2 leading-none md:text-h1">
                                  <ScrambleText lines={[title]} />
                                </h3>
                                <p data-value-line className="max-w-sm text-body-lg text-paper/75 md:max-w-xl">
                                  <ScrambleText lines={[line]} />
                                </p>
                              </li>
                            ))}
                          </ul>
                        )}
                        {stop.line && (
                          // Each line in two on wide screens (the user, 2026-12-14); Why we exist's
                          // narrower, clear of the arch
                          <p
                            data-line
                            className={cn(
                              "max-w-sm text-body-lg text-paper/75",
                              place === "middle-right" ? "md:max-w-md" : "md:max-w-xl",
                            )}
                          >
                            <ScrambleText lines={[stop.line]} />
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
