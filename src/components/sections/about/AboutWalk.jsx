"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import { siteConfig } from "@/config/site";
import { walkStills, walkStops, walkValues } from "@/data/aboutWalk";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { cutMask, cutShift, PARALLAX_SCROLL } from "@/lib/ice-cut";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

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
  early: 0.016,
  late: 0.026,
  // Played in time once the scroll reaches them — never scrubbed half-way (the user, 2026-12-09)
  in: { duration: 1, stagger: 0.05, ease: "expo.out" },
  out: { duration: 0.5, stagger: 0.025, ease: "power2.in" },
  part: { in: 0.7, out: 0.35 },
};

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

/** A value's target over its icon: as big as the icon, never smaller than a fingertip (px) */
const TARGET = { scale: 1.1, min: 44 };

/** The last stop: its words stay to the walk's end, for the cut into the team to take them */
const LAST = walkStops.length - 1;

/**
 * About's planet (docs/about-copy-deck.md, "The planet walk"), live (src/lib/webgl/about-world.js):
 * the studio room, across to the table, out through the arched door, down to the lake where the
 * four values stand in the water together, then up into the universe — scrubbed by the scroll. At
 * each stop the camera holds and the words rise in from behind their lines, then rise away as it
 * moves on. At the lake the values wait, dim: hovered, focused or tapped, one glows and its name and
 * line show over it.
 *
 * The camera glides on one smooth path, slowing into each stop and easing out of it (the user,
 * 2026-12-09: no jolts — about-world.js), a screen or so of scroll for each move. The last stop's
 * words — who we build for — stay to the walk's end, and the walk cuts away into the team through the
 * IGLOO clone's ice cut, as Home's What we do does into Clients (src/lib/ice-cut.js, PARALLAX_SCROLL;
 * the user, 2026-12-10): the stage held, drifting up only a little, above a level crack climbing the
 * screen — the world cutting its side and its lens opening wide, the words following the crack — the
 * team rising in below it (IceCut parallax). Without WebGL the designer's frames stand in; with reduced motion the camera cuts from stop to
 * stop and the words fade.
 */
export default function AboutWalk() {
  const rootRef = useRef(null);
  // The stage, held as the walk leaves, and its words (and stills, without WebGL), which the crack takes
  const stageRef = useRef(null);
  const overlayRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  // How far the cut into the team has gone (0–1), the stage with it, and the lens's opening (0–1)
  const cutRef = useRef({ progress: 0, lift: 0, wide: 0 });
  const valuesRef = useRef(null);
  const targetRefs = useRef({});
  const [failed, setFailed] = useState(false);
  const [still, setStill] = useState(walkStops[0].still);
  const [hovered, setHovered] = useState(null);
  // The value the scroll's on at the lake (a quarter of the stop each); the pointer's wins over it
  const [scrolled, setScrolled] = useState(null);
  const active = hovered ?? scrolled;
  // Plays a value's name and line in, the others' out (set up with the motion, below)
  const showValueRef = useRef(null);
  const activeRef = useRef(null);

  /** Each frame at the lake, the world says where the icons are (null once past): the targets follow */
  const placeIcons = (icons) => {
    if (!icons) setHovered(null);
    walkValues.forEach(({ key }) => {
      const target = targetRefs.current[key];
      const icon = icons?.find((item) => item.key === key);
      if (!target) return;
      target.hidden = !icon?.front;
      if (!icon?.front) return;
      const size = Math.max(TARGET.min, icon.size * TARGET.scale);
      target.style.width = target.style.height = `${size}px`;
      target.style.transform = `translate(${icon.x - size / 2}px, ${icon.y - size / 2}px)`;
    });
  };

  // The world: three.js is only downloaded here
  useEffect(() => {
    let world = null;
    let cancelled = false;
    import("@/lib/webgl/about-world").then(({ createAboutWorld }) => {
      if (cancelled) return;
      world = createAboutWorld(hostRef.current, {
        surface: rootRef.current,
        logo: siteConfig.logoLight,
        onIcons: placeIcons,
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

  // The value the scroll or the pointer is on glows, its name and line in their place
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

          // Each stop's words and each block's label: before (waiting below), in, or after (risen away) —
          // by where the walk is; each change plays in time, whole, however fast the scroll goes
          // One way for every heading, label and line, whichever way the scroll goes: in from below,
          // out going up. Coming in, what's hidden starts again from below (what's still half there
          // goes on from where it is, without a jump)
          const below = (targets, from) =>
            gsap.utils.toArray(targets).forEach((target) => {
              if (Number(gsap.getProperty(target, "opacity")) < 0.5) gsap.set(target, from);
            });
          const wordsIn = (words, delay = 0) => {
            below(words, { yPercent: 110, opacity: 0 });
            gsap.to(words, { yPercent: 0, opacity: 1, ...WORDS.in, delay, overwrite: true });
          };
          const wordsOut = (words, onComplete) =>
            gsap.to(words, { yPercent: -110, opacity: 0, ...WORDS.out, overwrite: true, onComplete });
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

          const players = [];
          let onValue = null;
          const place = (progress) => {
            if (VALUES) {
              const [from, to] = VALUES.at;
              const into = (progress - from) / (to - WORDS.late - from);
              const at = Math.min(walkValues.length - 1, Math.max(0, Math.floor(into * walkValues.length)));
              const value = progress >= from - WORDS.early && progress < to - WORDS.late ? walkValues[at].key : null;
              // A step of the scroll takes over from a pointer resting on a value (the camera's still under it)
              if (value !== onValue) setHovered(null);
              onValue = value;
              setScrolled(value);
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
            const parts = copy.querySelectorAll("[data-part]");
            const first = from === 0;
            // The last stop's words stay: the cut into the team takes them
            const stays = index === LAST;
            const arrive = first ? -Infinity : from - WORDS.early;
            const leave = to - WORDS.late;
            if (!motion || !words) {
              players.push({
                from: arrive,
                to: leave,
                stays,
                state: first ? "in" : "before",
                play: (state) => gsap.set(copy, { autoAlpha: state === "in" ? 1 : 0 }),
              });
              return;
            }
            const split = SplitText.create(words, { type: "lines,words", mask: "lines" });
            split.masks.forEach((mask) =>
              Object.assign(mask.style, { paddingBottom: "0.12em", marginBottom: "-0.12em" }),
            );
            gsap.set(copy, { autoAlpha: 1 });
            gsap.set(split.words, { yPercent: 110, opacity: 0 });
            if (parts.length) gsap.set(parts, { autoAlpha: 0, y: 16 });
            players.push({
              from: arrive,
              to: leave,
              stays,
              state: "before",
              play(state) {
                if (state === "in") {
                  gsap.set(copy, { autoAlpha: 1 });
                  // The page opens on the room's line: it waits a moment for the page
                  wordsIn(split.words, first && !this.played ? 0.6 : 0);
                  this.played = true;
                  if (parts.length) partIn(parts);
                  return;
                }
                // Away, up and out — then hidden, no sliver at a mask's edge
                wordsOut(split.words, () => gsap.set(copy, { autoAlpha: 0 }));
                if (parts.length) partOut(parts);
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

          const names = gsap.utils.toArray("[data-value-copy]").map((copy) => {
            const title = copy.querySelector("[data-value-title]");
            const line = copy.querySelector("[data-value-line]");
            const split = motion ? SplitText.create(title, { type: "lines,words", mask: "lines" }) : null;
            split?.masks.forEach((mask) =>
              Object.assign(mask.style, { paddingBottom: "0.12em", marginBottom: "-0.12em" }),
            );
            gsap.set(copy, { autoAlpha: 0 });
            if (split) gsap.set(split.words, { yPercent: 110, opacity: 0 });
            if (motion) gsap.set(line, { autoAlpha: 0, y: 16 });
            return { key: copy.dataset.valueCopy, copy, line, split, shown: false };
          });
          // One value's words at a time: going from one to the next, the new name waits for the old to rise away
          showValueRef.current = (key) => {
            const after = names.some((name) => name.shown && name.key !== key) ? WORDS.out.duration : 0;
            names.forEach((name) => {
              const show = name.key === key;
              if (show === name.shown) return;
              name.shown = show;
              if (!name.split) return gsap.set(name.copy, { autoAlpha: show ? 1 : 0 });
              if (show) {
                // (back to one still half there: it comes straight back)
                const wait = Number(gsap.getProperty(name.split.words[0], "opacity")) < 0.5 ? after : 0;
                gsap.set(name.copy, { autoAlpha: 1 });
                wordsIn(name.split.words, wait);
                partIn(name.line, wait + 0.15);
                return;
              }
              wordsOut(name.split.words, () => gsap.set(name.copy, { autoAlpha: 0 }));
              partOut(name.line);
            });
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

          // The values' targets: there while the camera holds at the lake
          if (VALUES) {
            timeline.fromTo(
              valuesRef.current,
              { autoAlpha: 0 },
              { autoAlpha: 1, duration: 0.01 },
              VALUES.at[0] - WORDS.early,
            );
            timeline.to(valuesRef.current, { autoAlpha: 0, duration: 0.01 }, VALUES.at[1] - WORDS.late);
          }
          return () => {
            showValueRef.current = null;
          };
        },
      );
    },
    { scope: rootRef },
  );

  // The ice cut into the team (PARALLAX_SCROLL), over the screen of scroll in which the walk's foot
  // comes up: the stage held, drifting up only cutShift's way, its words above the level crack climbing
  // the screen, the world cutting its side and opening its lens wide — the team rising in below
  // (IceCut). Scrubbed by the scroll, no snap; with reduced motion the stage scrolls off as ever, the
  // crack crossing it, the lens as it was
  useGSAP(
    () => {
      const stage = stageRef.current;
      const overlay = overlayRef.current;
      const cut = ({ progress }) => {
        const screen = window.innerHeight;
        const calm = prefersReducedMotion();
        const { leaving: lift } = cutShift(progress, calm);
        const cutting = progress > 0 && progress < 1;
        stage.style.transform = cutting ? `translate3d(0, ${((progress - lift) * screen).toFixed(2)}px, 0)` : "";
        const mask = cutMask({ leave: progress }, { bottom: lift * screen, screen });
        Object.assign(overlay.style, { maskImage: mask, webkitMaskImage: mask });
        const wide = calm ? 0 : progress * progress * (3 - 2 * progress);
        cutRef.current = { progress, lift, wide };
        worldRef.current?.setCut(progress, lift, wide);
      };
      ScrollTrigger.create({ trigger: rootRef.current, ...PARALLAX_SCROLL.leave, onUpdate: cut, onRefresh: cut });
      return () => {
        stage.style.transform = "";
        Object.assign(overlay.style, { maskImage: "", webkitMaskImage: "" });
      };
    },
    { scope: rootRef },
  );

  // A tap off the values lets go of the one shown
  const release = (event) => {
    if (event.pointerType === "touch" && !event.target.closest("[data-value]")) setHovered(null);
  };

  return (
    <section
      ref={rootRef}
      aria-label={`About ${siteConfig.name}`}
      onPointerDown={release}
      className="relative h-walk bg-void text-paper"
    >
      {/* The stage, pinned while the walk plays */}
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden">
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
              <div key={stops[0]} className={cn("absolute flex max-w-xl flex-col gap-6 drop-shadow-lg", PLACES[place])}>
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
                              <Heading lines={stop.heading} accent={stop.accent} />
                            </span>
                          </Title>
                        ) : (
                          // The lake: a word on how to hear the values, then — the pointer on one —
                          // its name and line in its place (its target carries them for screen readers)
                          <div aria-hidden="true" className="grid">
                            <p
                              className={cn(
                                "col-start-1 row-start-1 text-caption text-paper/60 transition-opacity duration-300",
                                active && "opacity-0",
                              )}
                            >
                              <span className="pointer-coarse:hidden">Hover a value</span>
                              <span className="hidden pointer-coarse:inline">Tap a value</span>
                            </p>
                            {walkValues.map(({ key, title, line }) => (
                              <div
                                key={key}
                                data-value-copy={key}
                                className="invisible col-start-1 row-start-1 flex flex-col gap-6"
                              >
                                <span data-value-title className="h2 block text-h2 leading-none md:text-h1">
                                  {title}
                                </span>
                                <span data-value-line className="max-w-sm text-body-lg text-paper/75">
                                  {line}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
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
            );
          })}

          {/* The values at the lake: a target over each icon, placed by the world each frame */}
          {/* (pointer-events-auto on each: the layer lets the pointer through) */}
          <div ref={valuesRef} className="pointer-events-none invisible absolute inset-0">
            {walkValues.map(({ key, title, line }) => (
              <button
                key={key}
                ref={(node) => (targetRefs.current[key] = node)}
                type="button"
                data-value={key}
                hidden
                aria-pressed={active === key}
                onPointerEnter={(event) => event.pointerType !== "touch" && setHovered(key)}
                onPointerLeave={(event) =>
                  event.pointerType !== "touch" && setHovered((current) => (current === key ? null : current))
                }
                onFocus={(event) => event.target.matches(":focus-visible") && setHovered(key)}
                onBlur={() => setHovered((current) => (current === key ? null : current))}
                onClick={(event) =>
                  event.nativeEvent.pointerType === "touch" && setHovered((current) => (current === key ? null : key))
                }
                className="pointer-events-auto absolute top-0 left-0 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-paper"
              >
                <span className="sr-only">
                  {title} {line}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
