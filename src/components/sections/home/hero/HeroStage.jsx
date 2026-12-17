"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import HeroIdeas from "@/components/sections/home/hero/HeroIdeas";
import Eyebrow from "@/components/ui/Eyebrow";
import ScrambleText from "@/components/ui/ScrambleText";
import { siteConfig } from "@/config/site";
import { captions, hero, sphereHalves, whyZerror } from "@/data/heroStory";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { siteSound } from "@/lib/audio/site-sound";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { BEATS, storyAt } from "@/lib/hero-story";
import { createScramble } from "@/lib/text-scramble";
import { liftCurtain, lowerCurtain } from "@/lib/webgl/cover";
import { releaseChrome } from "@/utils/chrome";
import { cn } from "@/utils/cn";

/**
 * Where the story is (its progress, src/lib/hero-story.js BEATS): the hero's lines leave with the
 * first scroll, as the view pulls back and the land goes; the captions change at their steps
 * (CAPTION_STEPS) and the last goes as the sphere starts to turn; the halves hang split apart, their
 * key points under the pointer, over `apart` (STORY.apart, as the camera reaches them, to
 * STORY.close's start); the sphere is whole from `sphere`
 */
const MARKS = {
  heroOut: 0.035,
  why: 0.38,
  apart: [BEATS.apart, BEATS.close[0]],
  sphere: BEATS.one,
};

/** The pointer's card trails it (docs: lerp 0.15 a frame), this far below and right of it (px) */
const CARD = { follow: 0.15, offset: 24 };

/**
 * The hero's words — the heading and its line — come in as igloo.inc's manifesto does
 * (text-scramble.js): once the world's intro reaches them (as the IGLOO clone's brings in its words,
 * 4.5 s in, the camera coming down), each scrambles in at the clone's manifesto timings (× `scale`,
 * its title's and text's 1.75), the line `kicker` s after the heading, the clone's manifesto cue as
 * the heading starts; as the story starts they scramble out with its short blip (its scroll hint's
 * hide) and come again at the top. Never a fade, never a rise (the user, 2026-12-14)
 */
const WORDS = { scale: 1.75, kicker: 0.2 };

/**
 * The captions at the bottom centre, in one place: a new one scrambles in — fast, the clone's
 * timings × `scale` — `after` s behind the one it replaces scrambling out (× `outScale`), so the
 * words change into the next; the clone's manifesto cue with each (the user, 2026-12-14: no rise,
 * no fade — only the scramble)
 */
const CAPTIONS = { scale: 0.8, outScale: 0.6, after: 0.12, line: 0.1 };

/**
 * The captions' steps (heroStory.js `captions`, each line by its caption and its place in it): from
 * `at` in the story the lines in `lines` show — the first caption as the view pulls back; the
 * second's first line ("Few can do both,") as the gate starts coming apart, its second ("fewer
 * still do it fast.") joining it once the halves have formed (the user, 2026-12-16); the third the
 * same way — its first line ("When design and tech move as one,") once the halves are merging
 * (BEATS.merging, a little after their bricks start flying — the user, 2026-12-16: "delay… with one
 * second of scroll"; the land starts fading there too), its second ("ideas don't just survive, they
 * shine.") once they've locked into one sphere (the user, 2026-12-16); none once it turns. A line
 * coming in with another scrambles in `line` s after it
 */
const CAPTION_STEPS = [
  { at: BEATS.wide, lines: ["0-0", "0-1"] },
  { at: BEATS.detach, lines: ["1-0"] },
  { at: BEATS.apart, lines: ["1-0", "1-1"] },
  { at: BEATS.merging, lines: ["2-0"] },
  { at: BEATS.one, lines: ["2-0", "2-1"] },
  { at: BEATS.spin, lines: [] },
];

/**
 * The site's chrome waits for the hero (src/utils/chrome.js): the sound toggle, then the header,
 * come in `after` s after the heading starts coming in — once it's mostly in
 */
const CHROME = { after: 0.6 };

/** A half's card: its corner marks, just outside it */
const CORNERS = [
  "-top-2 -left-2 border-t-2 border-l-2",
  "-top-2 -right-2 border-t-2 border-r-2",
  "-bottom-2 -left-2 border-b-2 border-l-2",
  "-right-2 -bottom-2 border-r-2 border-b-2",
];

/**
 * The story's phase for the scroll's progress (hero-story.js): which caption step it's at — −1
 * before the first
 */
const phaseAt = (scroll) => {
  const { story: progress } = storyAt(scroll);
  const caption = CAPTION_STEPS.findLastIndex((step) => progress >= step.at);
  return {
    hero: progress < MARKS.heroOut,
    caption,
    why: progress >= MARKS.why,
    apart: progress >= MARKS.apart[0] && progress < MARKS.apart[1],
    sphere: progress >= MARKS.sphere,
  };
};

const samePhase = (a, b) => Object.keys(a).every((key) => a[key] === b[key]);

/** One half's card: its label, then what that half of the sphere stands for */
function HalfCard({ half }) {
  const content = sphereHalves[half];
  return (
    <div className="relative bg-void p-7 text-paper md:w-96">
      {CORNERS.map((corner) => (
        <span key={corner} aria-hidden="true" className={cn("absolute size-4 border-paper/80", corner)} />
      ))}
      <p className="flex items-center gap-2 text-label">
        <span aria-hidden="true" className="size-1.5 shrink-0 bg-brand" />
        {content.label}
      </p>
      <p className="mt-4 text-body-lg">
        {content.title} {content.line}
      </p>
    </div>
  );
}

/**
 * The Home hero and Why Zerror, one pinned scroll (docs/home-r83-storyboard.md, the Why Zerror
 * slider): the brick world (src/lib/webgl/brick-world.js) fills the stage — black until it's in,
 * then its intro; the site's chrome (the sound toggle, the header) waits for the hero's words. Over
 * it, level with each other, the hero's heading on the left — scrambling in as the intro reaches it —
 * and its line on the right. As the story starts (the user, 2026-12-14) they scramble out while the
 * view pulls back and the land goes; then a caption scrambles in at the bottom centre as the gate
 * comes apart, the next in its place once its bricks have formed two halves — while they hang apart
 * the pointer on a half shows that half's key points beside it (HeroIdeas; the world says where the
 * halves are and which the pointer's on) — and the third once their bricks have wound one by one
 * into one sphere, held still; it goes as the sphere starts to turn. The scroll moves it all evenly,
 * never held (src/lib/hero-story.js). The whole sphere can be dragged round, and each half shows its card: under the pointer, or
 * beside the sphere for keyboard focus or a tap. Without WebGL the hero's render stands in.
 *
 * Then the stage scrolls off as the page does, and the statement (HomeStatement) and What we do
 * follow straight on — no transition (the user, 2026-12-14: "all the sections with normal scroll").
 */
export default function HeroStage() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef(null);
  const captionRefs = useRef({});
  const captionsRef = useRef({ shown: -1, scrambles: null });
  const headingRef = useRef(null);
  const kickerRef = useRef(null);
  const wordsRef = useRef({ shown: false, scrambles: null });
  const ideasRef = useRef(null);
  const calm = usePrefersReducedMotion();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [introduced, setIntroduced] = useState(false);
  const [phase, setPhase] = useState(() => phaseAt(0));
  const [hovered, setHovered] = useState(null);
  const [chosen, setChosen] = useState(null);
  // The stage has begun to leave for What we do: the sphere's halves rest
  const [leaving, setLeaving] = useState(false);
  // The intro has reached the hero's words (or there's no world, and the render stands in): they can come
  const lit = introduced || failed;

  // The world: three.js is only downloaded here. Till its intro, the page is behind the black cover —
  // the curtain the page's other worlds warm up behind (cover.js)
  useEffect(() => {
    let world = null;
    let cancelled = false;
    lowerCurtain();
    import("@/lib/webgl/brick-world")
      .then(({ createBrickWorld }) => {
        if (cancelled) return;
        world = createBrickWorld(hostRef.current, {
          surface: sectionRef.current,
          onReady: () => setReady(true),
          onIntro: () => setIntroduced(true),
          onHover: setHovered,
          onApart: (layout) => ideasRef.current?.place(layout),
        });
        worldRef.current = world;
        if (!world) {
          setFailed(true);
          liftCurtain(0);
        } else {
          world.setProgress(progressRef.current);
        }
      })
      .catch((error) => {
        console.warn("The hero's world could not load:", error);
        liftCurtain(0);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      liftCurtain(0);
      world?.dispose();
      worldRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const update = (progress) => {
        progressRef.current = progress;
        worldRef.current?.setProgress(progress);
        const next = phaseAt(progress);
        setPhase((current) => (samePhase(current, next) ? current : next));
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => update(self.progress),
        onRefresh: (self) => update(self.progress),
      });
    },
    { scope: sectionRef },
  );

  // The stage leaving, as its foot goes up the screen: the sphere's halves rest
  useGSAP(
    () => {
      const leave = ({ progress }) => setLeaving(progress > 0);
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "bottom bottom",
        end: "bottom top",
        onUpdate: leave,
        onRefresh: leave,
      });
    },
    { scope: sectionRef },
  );

  // The captions, a line at a time: as the story reaches each step (CAPTION_STEPS), the lines it no
  // longer has scramble out and its new ones scramble in, in the same place — a line it keeps stays;
  // the last scramble out as the sphere starts to turn. Reverted (on unmount, or React's trial
  // remount), they're hidden, so the next run brings the right ones in
  useGSAP(
    () => {
      const state = captionsRef.current;
      const next = phase.caption;
      if (next === state.shown) return undefined;
      state.shown = next;
      const lines = CAPTION_STEPS[next]?.lines ?? [];
      state.scrambles ??= Object.entries(captionRefs.current).map(([key, line]) => [key, createScramble(line)]);
      const forget = () => {
        state.shown = -1;
        state.scrambles.forEach(([, scramble]) => scramble.set(false));
      };
      if (calm) {
        state.scrambles.forEach(([key, scramble]) => scramble.set(lines.includes(key)));
        return forget;
      }
      const going = state.scrambles.filter(([key, scramble]) => !lines.includes(key) && scramble.shown);
      const coming = state.scrambles.filter(([key, scramble]) => lines.includes(key) && !scramble.shown);
      going.forEach(([, scramble]) => scramble.hide({ scale: CAPTIONS.outScale }));
      coming.forEach(([, scramble], index) =>
        scramble.show({
          delay: (going.length ? CAPTIONS.after : 0) + index * CAPTIONS.line,
          scale: CAPTIONS.scale,
          onStart: index === 0 ? () => siteSound.play("manifesto") : undefined,
        }),
      );
      if (!coming.length && going.length) siteSound.play("point");
      return forget;
    },
    { scope: stageRef, dependencies: [phase.caption, calm] },
  );

  // The hero's words: they scramble in once the intro reaches them, scramble out as the story starts
  // and come again at the top. Reverted, they're hidden again, so the next run brings them in
  useGSAP(
    () => {
      const show = lit && phase.hero;
      const state = wordsRef.current;
      if (show === state.shown) return undefined;
      state.shown = show;
      state.scrambles ??= [createScramble(headingRef.current), createScramble(kickerRef.current)];
      const [heading, kicker] = state.scrambles;
      const forget = () => {
        state.shown = false;
        state.scrambles.forEach((scramble) => scramble.set(false));
      };
      if (calm) {
        state.scrambles.forEach((scramble) => scramble.set(show));
      } else if (show) {
        heading.show({ scale: WORDS.scale, onStart: () => siteSound.play("manifesto") });
        kicker.show({ delay: WORDS.kicker, scale: WORDS.scale });
      } else {
        if (heading.shown) siteSound.play("point");
        state.scrambles.forEach((scramble) => scramble.hide());
      }
      return forget;
    },
    { scope: stageRef, dependencies: [lit, phase.hero, calm] },
  );

  // The hero's words are in: the site's chrome follows them
  useEffect(() => {
    if (!lit) return undefined;
    const timer = setTimeout(releaseChrome, CHROME.after * 1000);
    return () => clearTimeout(timer);
  }, [lit]);

  // A half chosen by keyboard or a tap: the world brings it forward, its card shows beside the sphere
  useEffect(() => {
    worldRef.current?.setFocusHalf(phase.sphere ? chosen : null);
  }, [chosen, phase.sphere]);

  // The pointer's card trails the pointer
  const pointerHalf = phase.sphere && !chosen && !leaving ? hovered : null;
  useEffect(() => {
    if (!pointerHalf) return;
    const card = cardRef.current;
    const at = { ...pointerRef.current };
    let raf = 0;
    const step = () => {
      at.x += (pointerRef.current.x - at.x) * CARD.follow;
      at.y += (pointerRef.current.y - at.y) * CARD.follow;
      card.style.translate = `${at.x + CARD.offset}px ${at.y + CARD.offset}px`;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [pointerHalf]);

  const trackPointer = (event) => {
    const box = stageRef.current.getBoundingClientRect();
    pointerRef.current = { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const chosenHalf = phase.sphere && !leaving ? chosen : null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      onPointerMove={trackPointer}
      data-holds-chrome
      data-dark-page
      // Past its foot the page's sky climbs up into the stars (src/lib/page-sky.js: HomeClosing)
      data-sky-climb
      className="group/hero relative h-hero-story text-paper data-dragging:cursor-grabbing"
    >
      <div ref={stageRef} className="sticky top-0 h-screen overflow-hidden">
        {/* The world, or the hero's render where WebGL can't run. No background of its own: the
            world is see-through wherever its land and gate aren't, and the page's one sky (What we
            do's engine, fixed behind Home: src/lib/page-sky.js) shows there — over the planet, and
            all round the sphere once the planet has gone */}
        <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
        {failed && (
          <Image
            src="/images/home/hero/door.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className={cn("object-cover transition-opacity duration-700", !phase.hero && "opacity-0")}
          />
        )}

        {/* The stage's words */}
        <div className="pointer-events-none absolute inset-0">
          {/* The story's label, top left, once the gate has fallen */}
          <Eyebrow
            as="h2"
            className={cn(
              "pointer-events-none absolute top-page left-gutter transition-opacity duration-700 md:top-12",
              phase.why ? "opacity-100" : "opacity-0",
            )}
          >
            {whyZerror.label}
          </Eyebrow>

          {/* The hero's words, level with each other: its heading on the left and its line, scrambling in,
              on the right — on phones one under the other, at the foot of the screen (where the
              captions take over), clear of the sound toggle */}
          <div className="pointer-events-none absolute inset-x-0 bottom-12 flex flex-col gap-4 px-gutter md:top-1/2 md:bottom-auto md:-translate-y-1/2 md:flex-row md:items-center md:justify-between md:gap-12">
            <h1 ref={headingRef} id="hero-title" className="h3 md:max-w-md">
              <span className="sr-only">{siteConfig.name}: </span>
              <ScrambleText lines={hero.statement} className="block" />
            </h1>
            <p ref={kickerRef} className="text-body md:text-right">
              <ScrambleText lines={hero.kicker} />
            </p>
          </div>

          {/* Bottom centre as the story goes: its captions, all in the same place, each line
              scrambling in and out on its own (their effect above) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-12 grid px-gutter text-center md:bottom-5">
            {captions.map((lines, index) => (
              <p key={lines[0]} className="text-statement [grid-area:1/1]">
                {lines.map((line, at) => (
                  <span
                    key={line}
                    ref={(element) => {
                      captionRefs.current[`${index}-${at}`] = element;
                    }}
                    className="block"
                  >
                    <ScrambleText lines={[line]} />
                  </span>
                ))}
              </p>
            ))}
          </div>

          {/* While the halves hang apart: the key points of the half under the pointer */}
          <HeroIdeas ref={ideasRef} half={phase.apart && !leaving ? hovered : null} />

          {/* Under the pointer */}
          <div
            ref={cardRef}
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute top-0 left-0 transition-opacity duration-300 max-md:hidden",
              pointerHalf ? "opacity-100 delay-150" : "opacity-0",
            )}
          >
            {hovered && <HalfCard half={hovered} />}
          </div>

          {/* Beside its half — on phones at the bottom */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute transition-opacity duration-300 max-md:inset-x-gutter max-md:bottom-12 md:top-sphere-top md:-translate-y-1/2",
              chosenHalf ? "opacity-100 delay-150" : "opacity-0",
              chosen === "development" ? "md:left-sphere-side" : "md:right-sphere-side",
            )}
          >
            {chosen && <HalfCard half={chosen} />}
          </div>
        </div>

        {/* The sphere's halves, for keyboard and touch: focus or tap one to see its card. The sphere
            can be dragged round (the world takes hold of it) — on touch, sideways, so a swipe up or
            down still scrolls */}
        <div
          inert={!phase.sphere || leaving}
          className="absolute top-sphere-top left-1/2 flex size-sphere -translate-1/2 touch-pan-y rounded-full"
        >
          {["design", "development"].map((half) => (
            <button
              key={half}
              type="button"
              aria-pressed={chosen === half}
              onFocus={(event) => event.target.matches(":focus-visible") && setChosen(half)}
              onBlur={() => setChosen(null)}
              onClick={(event) => {
                // The mouse shows a half by hovering it, and a finger that dragged the sphere didn't
                // tap. A tap shows the half under it (the sphere turns, so not always this button's)
                const world = worldRef.current;
                if (event.nativeEvent.pointerType === "mouse" || world?.dragged) return;
                const tapped = world?.tappedHalf() ?? half;
                setChosen((current) => (current === tapped ? null : tapped));
              }}
              className={cn(
                "h-full w-1/2 cursor-grab outline-offset-4 group-data-dragging/hero:cursor-grabbing focus-visible:outline-2 focus-visible:outline-brand",
                half === "design" ? "rounded-l-full" : "rounded-r-full",
              )}
            >
              <span className="sr-only">
                {sphereHalves[half].label}: {sphereHalves[half].title} {sphereHalves[half].line}
              </span>
            </button>
          ))}
        </div>

        {/* Black over it all until the world is in (or can't be) — then the intro starts under it,
            out of the same black, as it fades */}
        <div
          aria-hidden="true"
          data-hero-cover
          className={cn(
            "pointer-events-none absolute inset-0 bg-void transition-opacity duration-750",
            (ready || failed) && "opacity-0",
          )}
        />
      </div>
    </section>
  );
}
