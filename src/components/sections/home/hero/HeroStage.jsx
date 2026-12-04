"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import DecodeText from "@/components/ui/DecodeText";
import Eyebrow from "@/components/ui/Eyebrow";
import { siteConfig } from "@/config/site";
import { hero, sphereHalves, whyZerror } from "@/data/heroStory";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** Where the story is: the hero's lines leave with the first scroll; the sphere is whole from `sphere` */
const MARKS = { heroOut: 0.035, why: 0.38, sphere: 0.82 };

/** The pointer's card trails it (docs: lerp 0.15 a frame), this far below and right of it (px) */
const CARD = { follow: 0.15, offset: 24 };

/** A label decodes at 16 ms a letter, then its line at 34 (docs/home-r83-storyboard.md) */
const LABEL_SPEED = 16;

const phaseAt = (progress) => ({
  hero: progress < MARKS.heroOut,
  why: progress >= MARKS.why,
  step: whyZerror.steps.findIndex((step) => progress >= step.from && progress < step.to),
  sphere: progress >= MARKS.sphere,
});

const samePhase = (a, b) => a.hero === b.hero && a.why === b.why && a.step === b.step && a.sphere === b.sphere;

/** A corner's step label: the brand square and the label, decoding in */
function CornerLabel({ text, play, delay = 0 }) {
  return (
    <span className="flex items-center gap-2 text-label text-paper/70 md:justify-end">
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 bg-brand transition-opacity duration-300", play ? "opacity-100" : "opacity-0")}
      />
      <DecodeText lines={[text]} play={play} speed={LABEL_SPEED} delay={delay} />
    </span>
  );
}

/** One half's card: what that half of the sphere stands for */
function HalfCard({ half }) {
  const content = sphereHalves[half];
  return (
    <div className="w-72 rounded-md border border-paper/10 bg-void/85 p-4 text-paper shadow-xl shadow-void/40 backdrop-blur-sm">
      <p className="text-caption text-glint">{content.label}</p>
      <p className="h6 mt-1">{content.title}</p>
      <p className="mt-2 text-caption text-paper/85">{content.line}</p>
      <p className="mt-1 text-caption text-mist">{content.tags.join(" · ")}</p>
    </div>
  );
}

/**
 * The Home hero and Why Zerror, one pinned scroll (docs/home-r83-storyboard.md): the brick world
 * (src/lib/webgl/brick-world.js) fills the stage and the corner lines decode in over it — the
 * hero's, then the story's three. Once the sphere is whole each half shows its card: under the
 * pointer, or beside the sphere for keyboard focus or a tap. Without WebGL the hero's render
 * stands in.
 */
export default function HeroStage() {
  const sectionRef = useRef(null);
  const stageRef = useRef(null);
  const hostRef = useRef(null);
  const worldRef = useRef(null);
  const progressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const cardRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState(() => phaseAt(0));
  const [hovered, setHovered] = useState(null);
  const [chosen, setChosen] = useState(null);

  // The world: three.js is only downloaded here
  useEffect(() => {
    let world = null;
    let cancelled = false;
    import("@/lib/webgl/brick-world").then(({ createBrickWorld }) => {
      if (cancelled) return;
      world = createBrickWorld(hostRef.current, {
        surface: sectionRef.current,
        onReady: () => setReady(true),
        onHover: setHovered,
      });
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
  const lit = ready || failed;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      onPointerMove={trackPointer}
      className="relative h-hero-story bg-void text-paper"
    >
      <div ref={stageRef} className="sticky top-0 h-svh overflow-hidden">
        {/* The world, or the hero's render where WebGL can't run */}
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

        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col gap-6 px-gutter pt-page md:flex-row md:justify-between md:pt-12">
          {/* Top left: the hero's kicker, then the section's label */}
          <div className="relative min-h-12 md:w-80">
            <p
              className={cn(
                "text-body transition-opacity duration-700",
                lit && phase.hero ? "opacity-100 delay-1000" : "opacity-0",
              )}
            >
              {hero.kicker[0]}
              <br />
              {hero.kicker[1]}
            </p>
            <Eyebrow
              as="h2"
              className={cn(
                "absolute top-0 left-0 transition-opacity duration-700",
                phase.why ? "opacity-100" : "opacity-0",
              )}
            >
              {whyZerror.label}
            </Eyebrow>
          </div>

          {/* Top right: the hero's line, then the story's three, each decoding in where the last was */}
          <div className="grid md:w-96 md:text-right">
            <div className="col-start-1 row-start-1">
              <CornerLabel text={hero.label} play={lit && phase.hero} delay={1400} />
              <h1 id="hero-title" className="mt-3 text-corner">
                <span className="sr-only">{siteConfig.name}: </span>
                <DecodeText
                  lines={hero.statement}
                  play={lit && phase.hero}
                  delay={1400 + hero.label.length * LABEL_SPEED}
                />
              </h1>
            </div>
            {whyZerror.steps.map((step, index) => (
              <div key={step.label} className="col-start-1 row-start-1">
                <CornerLabel text={step.label} play={phase.step === index} />
                <p className="mt-3 text-corner">
                  <DecodeText lines={step.lines} play={phase.step === index} delay={step.label.length * LABEL_SPEED} />
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* The sphere's halves, for keyboard and touch: focus or tap one to see its card */}
        <div inert={!phase.sphere} className="absolute top-1/2 left-1/2 flex size-sphere -translate-1/2 rounded-full">
          {["design", "development"].map((half) => (
            <button
              key={half}
              type="button"
              aria-pressed={chosen === half}
              onFocus={(event) => event.target.matches(":focus-visible") && setChosen(half)}
              onBlur={() => setChosen(null)}
              onClick={(event) => {
                if (event.nativeEvent.pointerType === "mouse") return;
                setChosen((current) => (current === half ? null : half));
              }}
              className={cn(
                "h-full w-1/2 cursor-default outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand",
                half === "design" ? "rounded-l-full" : "rounded-r-full",
              )}
            >
              <span className="sr-only">
                {sphereHalves[half].label}: {sphereHalves[half].title}. {sphereHalves[half].line}{" "}
                {sphereHalves[half].tags.join(", ")}.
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

        {/* Beside its half */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute transition-opacity duration-300 max-md:bottom-8 max-md:left-gutter md:top-1/2 md:-translate-y-1/2",
            chosenHalf ? "opacity-100 delay-150" : "opacity-0",
            chosen === "development" ? "md:left-sphere-side" : "md:right-sphere-side",
          )}
        >
          {chosen && <HalfCard half={chosen} />}
        </div>
      </div>
    </section>
  );
}
