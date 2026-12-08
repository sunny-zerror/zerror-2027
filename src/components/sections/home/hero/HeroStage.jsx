"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import HeroKeyPoints from "@/components/sections/home/hero/HeroKeyPoints";
import Eyebrow from "@/components/ui/Eyebrow";
import { siteConfig } from "@/config/site";
import { hero, keyPoints, sphereHalves, whyZerror } from "@/data/heroStory";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { storyAt } from "@/lib/hero-story";
import { liftCurtain, lowerCurtain } from "@/lib/webgl/cover";
import { releaseChrome } from "@/utils/chrome";
import { cn } from "@/utils/cn";

/** Where the story is (its progress, src/lib/hero-story.js): the hero's lines leave with the first scroll; the sphere is whole from `sphere` */
const MARKS = { heroOut: 0.035, why: 0.38, sphere: 0.82 };

/** The pointer's card trails it (docs: lerp 0.15 a frame), this far below and right of it (px) */
const CARD = { follow: 0.15, offset: 24 };

/**
 * The heading: the site's heading effect (GlobalAnimations' data-heading-effect) — its lines rise
 * out of their masks, `in` — once the world's intro reaches its words (as the IGLOO clone's brings
 * in its words, 4.5 s in, the camera coming down); as the story starts they sink back, `out`, and
 * rise again at the top
 */
const HEADING = {
  in: { duration: 1.2, stagger: 0.1, ease: "expo.out" },
  out: { duration: 0.6, stagger: 0.05, ease: "expo.in" },
};

/**
 * The site's chrome waits for the hero (src/utils/chrome.js): the sound toggle, then the header,
 * come in `after` s after the heading starts rising — once it's mostly up
 */
const CHROME = { after: 0.6 };

/**
 * A statement changing (Why Zerror slider): the one showing leaves — fades and drops `out.y` px over
 * `out.duration` s — before the next rises in, `in.y` px over `in.duration` s, ease-out
 */
const STATEMENT = {
  out: { y: 12, duration: 0.3, ease: "power1.in" },
  in: { y: 24, duration: 0.6, ease: "power2.out" },
};

/** A half's card: its corner marks, just outside it */
const CORNERS = [
  "-top-2 -left-2 border-t-2 border-l-2",
  "-top-2 -right-2 border-t-2 border-r-2",
  "-bottom-2 -left-2 border-b-2 border-l-2",
  "-right-2 -bottom-2 border-r-2 border-b-2",
];

const phaseAt = (progress) => ({
  hero: progress < MARKS.heroOut,
  why: progress >= MARKS.why,
  step: whyZerror.steps.findIndex((step) => progress >= step.from && progress < step.to),
  sphere: progress >= MARKS.sphere,
});

const samePhase = (a, b) => a.hero === b.hero && a.why === b.why && a.step === b.step && a.sphere === b.sphere;

/** A statement's lines, its accent word — the last time it appears — in the accent italics */
function Statement({ lines, accent }) {
  const accentLine = lines.findLastIndex((line) => line.includes(accent));
  return lines.map((line, index) => {
    const at = index === accentLine ? line.lastIndexOf(accent) : -1;
    return (
      <span key={line} className="block">
        {at < 0 ? (
          line
        ) : (
          <>
            {line.slice(0, at)}
            <em className="accent-font">{accent}</em>
            {line.slice(at + accent.length)}
          </>
        )}
      </span>
    );
  });
}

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
        {content.title} <span className="text-paper/70">{content.line}</span>
      </p>
    </div>
  );
}

/**
 * The Home hero and Why Zerror, one pinned scroll (docs/home-r83-storyboard.md, the Why Zerror
 * slider): the brick world (src/lib/webgl/brick-world.js) fills the stage — black until it's in,
 * then its intro; the site's chrome (the sound toggle, the header) waits for the hero's words. Over
 * it, level with each other, the hero's heading on the left — rising in as the intro reaches it —
 * and its line on the right; once the gate has fallen, the story's three statements take turns at
 * the bottom centre. While its two halves hang apart, the story holds (src/lib/hero-story.js) and
 * their key points come up, two or three at a time, each beside the brick that states it, its line
 * run out to its half's side — decoding in, with a blip (the world says which show and where).
 * Once the sphere is whole it
 * can be dragged round, and each half shows its card: under the pointer, or beside the sphere for
 * keyboard focus or a tap. Without WebGL the hero's render stands in.
 */
export default function HeroStage() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef(null);
  const statementRefs = useRef([]);
  const shownRef = useRef(-1);
  const headingRefs = useRef([]);
  const headingRef = useRef({ shown: false });
  const keyPointsRef = useRef(null);
  const calm = usePrefersReducedMotion();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [introduced, setIntroduced] = useState(false);
  const [phase, setPhase] = useState(() => phaseAt(0));
  const [hovered, setHovered] = useState(null);
  const [chosen, setChosen] = useState(null);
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
          points: keyPoints,
          onReady: () => setReady(true),
          onIntro: () => setIntroduced(true),
          onHover: setHovered,
          onPoints: (points) => keyPointsRef.current?.place(points),
        });
        worldRef.current = world;
        if (!world) {
          setFailed(true);
          liftCurtain(0);
        } else world.setProgress(progressRef.current);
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
        const next = phaseAt(storyAt(progress).story);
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

  // The statement for the story's step: the last one leaves, then this one rises in. Reverted (on
  // unmount, or React's trial remount), nothing shows, so the next run brings the step's in again
  useGSAP(
    () => {
      const from = shownRef.current;
      const to = phase.step;
      if (from === to) return undefined;
      shownRef.current = to;
      const statements = statementRefs.current;
      const forget = () => {
        shownRef.current = -1;
      };
      if (calm) {
        gsap.set(statements, { opacity: (index) => (index === to ? 1 : 0), y: 0, overwrite: true });
        return forget;
      }
      const leaving = statements[from];
      const coming = statements[to];
      if (leaving) gsap.to(leaving, { opacity: 0, ...STATEMENT.out, overwrite: true });
      if (coming) {
        gsap.fromTo(
          coming,
          { opacity: 0, y: STATEMENT.in.y },
          {
            opacity: 1,
            y: 0,
            duration: STATEMENT.in.duration,
            ease: STATEMENT.in.ease,
            delay: leaving ? STATEMENT.out.duration : 0,
            overwrite: true,
          },
        );
      }
      return forget;
    },
    { scope: stageRef, dependencies: [phase.step, calm] },
  );

  // The heading: its lines rise in once the intro reaches them, sink back as the story starts and
  // rise again at the top. Reverted, it's hidden again, so the next run brings it in
  useGSAP(
    () => {
      const show = lit && phase.hero;
      const state = headingRef.current;
      if (show === state.shown) return undefined;
      state.shown = show;
      const lines = headingRefs.current;
      const forget = () => {
        state.shown = false;
      };
      if (calm) {
        gsap.set(lines, { y: 0, yPercent: show ? 0 : 110, overwrite: true });
        return forget;
      }
      if (show) {
        gsap.fromTo(lines, { y: 0, yPercent: 110 }, { y: 0, yPercent: 0, ...HEADING.in, overwrite: true });
      } else {
        gsap.to(lines, { y: 0, yPercent: 110, ...HEADING.out, overwrite: true });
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
  const pointerHalf = phase.sphere && !chosen ? hovered : null;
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

  const chosenHalf = phase.sphere ? chosen : null;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      onPointerMove={trackPointer}
      data-holds-chrome
      data-dark-page
      className="group/hero relative h-hero-story text-paper data-dragging:cursor-grabbing"
    >
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden">
        {/* The world, or the hero's render where WebGL can't run. No background of its own: once the
            planet falls away, the world is see-through and the page's backdrop (What we do's
            engine, fixed behind Home) is the night the sphere sits in */}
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

        {/* The hero's words, level with each other: its heading on the left, rising in, and its line
            on the right — on phones one under the other, under the header */}
        <div className="pointer-events-none absolute inset-x-0 top-page flex flex-col gap-4 px-gutter md:top-1/2 md:-translate-y-1/2 md:flex-row md:items-center md:justify-between md:gap-12">
          <h1 id="hero-title" className="h3 md:max-w-md">
            <span className="sr-only">{siteConfig.name}: </span>
            {hero.statement.map((line, index) => (
              // Each line in its mask (a little bleed below, so descenders aren't cropped), hidden
              // under it until it rises
              <span key={line} className="mb-[-0.1em] block overflow-hidden pb-[0.1em]">
                <span
                  ref={(element) => {
                    headingRefs.current[index] = element;
                  }}
                  style={{ transform: "translateY(110%)" }}
                  className="block"
                >
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p
            className={cn(
              "text-body transition-opacity duration-700 md:text-right",
              lit && phase.hero ? "opacity-100 delay-1000" : "opacity-0",
            )}
          >
            {hero.kicker[0]}
            <br />
            {hero.kicker[1]}
          </p>
        </div>

        {/* Bottom centre: the story's three statements, one at a time (the statement effect above) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-12 grid px-gutter text-center md:bottom-16">
          {whyZerror.steps.map((step, index) => (
            <p
              key={step.accent}
              ref={(element) => {
                statementRefs.current[index] = element;
              }}
              className="col-start-1 row-start-1 self-end text-statement opacity-0"
            >
              <Statement lines={step.lines} accent={step.accent} />
            </p>
          ))}
        </div>

        {/* The key points, while the halves hang apart: beside their bricks (on phones, at the top) */}
        <HeroKeyPoints ref={keyPointsRef} />

        {/* The sphere's halves, for keyboard and touch: focus or tap one to see its card. The sphere
            can be dragged round (the world takes hold of it) — on touch, sideways, so a swipe up or
            down still scrolls */}
        <div
          inert={!phase.sphere}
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

        {/* Beside its half — on phones over the statement, at the bottom */}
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
