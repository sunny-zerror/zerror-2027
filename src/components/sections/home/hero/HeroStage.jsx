"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import HeroIdeas from "@/components/sections/home/hero/HeroIdeas";
import Eyebrow from "@/components/ui/Eyebrow";
import { siteConfig } from "@/config/site";
import { hero, ideas, sphereHalves, whyZerror } from "@/data/heroStory";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { storyAt } from "@/lib/hero-story";
import { CUT_MOTION, cutMask, cutShift } from "@/lib/ice-cut";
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
 * The statement under the sphere (Why Zerror slider): it rises in `in.y` px over `in.duration` s,
 * ease-out, and leaves — fades and drops `out.y` px over `out.duration` s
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
  statement: progress >= whyZerror.statement.from,
  sphere: progress >= MARKS.sphere,
});

const samePhase = (a, b) =>
  a.hero === b.hero && a.why === b.why && a.statement === b.statement && a.sphere === b.sphere;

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
 * and its line on the right. While the gate's two halves hang apart, the story holds
 * (src/lib/hero-story.js) and their ideas come up beside them, three a side, a pair at a time, each
 * with a blip (HeroIdeas; the world says which show and where) — no statement under them then. Once
 * the halves have locked, the statement rises in at the bottom centre; the whole sphere can be
 * dragged round, and each half shows its card: under the pointer, or beside the sphere for keyboard
 * focus or a tap. Without WebGL the hero's render stands in.
 *
 * Then it cuts into What we do as the IGLOO clone's scenes cut into each other — its ice cut
 * (src/lib/ice-cut.js): over the screen of scroll in which the stage leaves, it drifts up only a
 * little, easing in, while a crack climbs the screen on a slant and takes it — the world cutting its
 * side (setCut), its words following the crack — What we do coming in under it.
 */
export default function HeroStage() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef(null);
  const statementRef = useRef(null);
  const statementShownRef = useRef(false);
  const headingRefs = useRef([]);
  const headingRef = useRef({ shown: false });
  const ideasRef = useRef(null);
  // The stage's words, which the crack takes as it climbs; how far the cut has gone (0–1), the stage with it
  const overlayRef = useRef(null);
  const cutRef = useRef({ progress: 0, lift: 0 });
  const calm = usePrefersReducedMotion();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [introduced, setIntroduced] = useState(false);
  const [phase, setPhase] = useState(() => phaseAt(0));
  const [hovered, setHovered] = useState(null);
  const [chosen, setChosen] = useState(null);
  // The cut into What we do has begun: the sphere's halves rest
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
          ideas,
          onReady: () => setReady(true),
          onIntro: () => setIntroduced(true),
          onHover: setHovered,
          onIdeas: (shown, layout) => ideasRef.current?.place(shown, layout),
        });
        worldRef.current = world;
        if (!world) {
          setFailed(true);
          liftCurtain(0);
        } else {
          world.setProgress(progressRef.current);
          world.setCut(cutRef.current.progress, cutRef.current.lift);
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

  // The ice cut into What we do, over the screen of scroll in which the stage leaves: it drifts up
  // only cutShift's way (with reduced motion, it scrolls as ever), its words showing above the
  // crack; the world cuts its side of it
  useGSAP(
    () => {
      const stage = stageRef.current;
      const overlay = overlayRef.current;
      const mm = gsap.matchMedia();
      mm.add(CUT_MOTION, ({ conditions }) => {
        const cut = ({ progress }) => {
          const width = document.documentElement.clientWidth;
          const height = window.innerHeight;
          const { leaving: lift } = cutShift(progress, conditions.calm);
          const under = progress > 0 && progress < 1;
          stage.style.transform = under ? `translate3d(0, ${((progress - lift) * height).toFixed(2)}px, 0)` : "";
          const mask = cutMask(progress, { width, height, bottom: lift * height });
          overlay.style.maskImage = mask;
          overlay.style.webkitMaskImage = mask;
          cutRef.current = { progress, lift };
          worldRef.current?.setCut(progress, lift);
          setLeaving(progress > 0);
        };
        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "bottom bottom",
          end: "bottom top",
          onUpdate: cut,
          onRefresh: cut,
        });
        return () => {
          stage.style.transform = "";
          Object.assign(overlay.style, { maskImage: "", webkitMaskImage: "" });
        };
      });
    },
    { scope: sectionRef },
  );

  // The statement under the sphere: it rises in once the halves have locked, and leaves if they part
  // again. Reverted (on unmount, or React's trial remount), it's hidden, so the next run brings it in
  useGSAP(
    () => {
      const show = phase.statement;
      if (show === statementShownRef.current) return undefined;
      statementShownRef.current = show;
      const statement = statementRef.current;
      const forget = () => {
        statementShownRef.current = false;
      };
      if (calm) {
        gsap.set(statement, { opacity: show ? 1 : 0, y: 0, overwrite: true });
        return forget;
      }
      if (show) {
        gsap.fromTo(
          statement,
          { opacity: 0, y: STATEMENT.in.y },
          { opacity: 1, y: 0, duration: STATEMENT.in.duration, ease: STATEMENT.in.ease, overwrite: true },
        );
      } else {
        gsap.to(statement, { opacity: 0, ...STATEMENT.out, overwrite: true });
      }
      return forget;
    },
    { scope: stageRef, dependencies: [phase.statement, calm] },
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

        {/* The stage's words, cut by the crack as the stage leaves */}
        <div ref={overlayRef} className="pointer-events-none absolute inset-0">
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

          {/* Bottom centre, once the halves have locked: the statement (its effect above) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-12 px-gutter text-center md:bottom-16">
            <p ref={statementRef} className="text-statement opacity-0">
              <Statement lines={whyZerror.statement.lines} accent={whyZerror.statement.accent} />
            </p>
          </div>

          {/* The ideas, while the halves hang apart: beside them, or under them where there's no room */}
          <HeroIdeas ref={ideasRef} />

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
