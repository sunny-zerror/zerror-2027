"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";
import EcommerceProblemsArt, { ART, problemBuilds } from "@/components/sections/ecommerce/EcommerceProblemsArt";
import { storeProblems } from "@/data/zcom";
import { gsap, useGSAP } from "@/lib/gsap";
import { useActiveStep } from "@/lib/useActiveStep";
import { cn } from "@/utils/cn";
import ScrambleReveal from "@/components/ui/ScrambleReveal";

const pad = (n) => String(n).padStart(2, "0");

/** From md up: the problems held in one screen, stacking */
const WIDE = "(min-width: 48rem)";
const subscribeWide = (onChange) => {
  const media = window.matchMedia(WIDE);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/**
 * A picture changing place as its problem opens: the one leaving rises `rise` (a share of its
 * height) and fades over `out` seconds; the one coming in rises the same way into place over `in`,
 * and is built layer by layer over `build` (its timeline, problemBuilds)
 */
const SWAP = { rise: 0.08, out: 0.5, in: 0.8, build: 1.8 };

/** The assistant opens its eyes once this much of its picture is built */
const AWAKE = 0.55;

/** How far (px) the nearest layers lean to the pointer; the others by their depth */
const LEAN = { x: 16, y: 10 };

/**
 * The three problems (storeProblems, src/data/zcom.js), half and half (the user, 2026-12-14, after
 * How a month runs): the pictures held still on the left half (on phones, in a band under the
 * header), the heading (`children`) and the problems on the right — each its number, its title and
 * its line, read one at a time. From md up they're held in one screen, each rising in from below
 * and stacking under the last as the scroll comes to it (the user, 2026-12-16), till all three show;
 * at full strength, none fading (the user, 2026-12-16); on phones they scroll past, and the open one —
 * the one crossing the middle — has its number turn
 * blue, its words full white, and its picture comes up on
 * the left, built layer by layer (the boxes land, the bill feeds out, the assistant settles and
 * speaks), the last one rising away. Only the shown picture lives (data-live: the store floats, the
 * card taps, the assistant blinks and looks at the pointer), and under a pointer its layers lean to
 * it. With reduced motion the pictures are whole and simply change.
 */
export default function EcommerceProblemsScene({ children }) {
  const rootRef = useRef(null);
  const bandRef = useRef(null);
  const listRef = useRef(null);
  const orbRef = useRef(null);

  // Where a problem opens: crossing the middle of the screen — on phones, the middle of what the
  // pictures' band leaves free below it, or the open one would be behind the band
  const line = useCallback(() => {
    if (window.matchMedia("(min-width: 48rem)").matches) return "center";
    const band = bandRef.current;
    const bottom = parseFloat(getComputedStyle(band).top) + band.offsetHeight;
    return `${Math.round((bottom + window.innerHeight) / 2)}px`;
  }, []);
  // From md up the problems are held in one screen and the scroll is read off empty steps beside
  // them (stepsRef); on phones off the problems themselves
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  const stepsRef = useRef(null);
  const listStep = useActiveStep(listRef, line);
  const heldStep = useActiveStep(stepsRef);
  const { active } = wide ? heldStep : listStep;

  // Each picture's build (a paused timeline over its layers) and what the shown one does
  const stageRef = useRef(null);
  useGSAP(
    () => {
      const select = gsap.utils.selector(rootRef.current);
      const scenes = select("[data-scene]");
      const builds = scenes.map((scene, index) =>
        problemBuilds[storeProblems[index].key]((name) => scene.querySelectorAll(`[data-part="${name}"]`)),
      );
      const orbAt = storeProblems.findIndex((problem) => problem.key === "unread");
      const stage = { scenes, builds, orbAt, shown: -1, seen: false, show: () => {} };
      stageRef.current = stage;

      // Only the shown picture lives, and only while the section's on screen — the assistant once it's built enough
      let state = "";
      const live = () => {
        const awake = stage.seen && stage.shown === orbAt && builds[orbAt].progress() > AWAKE;
        const next = `${stage.seen} ${stage.shown} ${awake}`;
        if (next === state) return;
        state = next;
        scenes.forEach((scene, index) => scene.toggleAttribute("data-live", stage.seen && index === stage.shown));
        if (awake) orbRef.current?.wake();
        else orbRef.current?.sleep();
      };
      const watch = new IntersectionObserver((entries) => {
        stage.seen = entries.at(-1).isIntersecting;
        live();
      });
      watch.observe(rootRef.current);

      const mm = gsap.matchMedia();
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          reduce: "(prefers-reduced-motion: reduce)",
          pointer: "(hover: hover) and (pointer: fine)",
        },
        ({ conditions }) => {
          // The open problem's picture in, the last one out
          stage.show = (index) => {
            const previous = stage.shown;
            if (index === previous) return;
            stage.shown = index;
            if (conditions.reduce) {
              scenes.forEach((scene, at) => gsap.set(scene, { autoAlpha: Number(at === index) }));
              builds.forEach((build) => build.progress(1));
              live();
              return;
            }
            const down = previous < 0 || index > previous ? 1 : -1;
            if (previous >= 0)
              gsap.to(scenes[previous], {
                autoAlpha: 0,
                yPercent: -100 * SWAP.rise * down,
                duration: SWAP.out,
                ease: "power2.in",
                overwrite: true,
              });
            gsap.fromTo(
              scenes[index],
              { autoAlpha: 0, yPercent: 100 * SWAP.rise * down },
              { autoAlpha: 1, yPercent: 0, duration: SWAP.in, ease: "power3.out", overwrite: true },
            );
            gsap.fromTo(
              builds[index],
              { progress: 0 },
              { progress: 1, duration: SWAP.build, ease: "power1.out", overwrite: true, onUpdate: live },
            );
            live();
          };
          stage.show(stage.pending ?? 0);

          // Under a pointer, the shown picture's layers lean to it — the nearer ones further
          if (!conditions.pointer)
            return () => {
              stage.shown = -1;
            };
          const layers = scenes.map((scene) =>
            [...scene.querySelectorAll("[data-depth]")].map((layer) => ({
              depth: Number(layer.dataset.depth),
              x: gsap.quickTo(layer, "x", { duration: 0.9, ease: "power3.out" }),
              y: gsap.quickTo(layer, "y", { duration: 0.9, ease: "power3.out" }),
            })),
          );
          const lean = (index, x, y) =>
            layers[index]?.forEach((layer) => {
              layer.x(x * layer.depth * LEAN.x);
              layer.y(y * layer.depth * LEAN.y);
            });
          const root = rootRef.current;
          const onMove = (event) => {
            if (event.pointerType !== "mouse") return;
            lean(
              stage.shown,
              (event.clientX / window.innerWidth) * 2 - 1,
              (event.clientY / window.innerHeight) * 2 - 1,
            );
          };
          const onLeave = () => layers.forEach((_, index) => lean(index, 0, 0));
          root.addEventListener("pointermove", onMove, { passive: true });
          root.addEventListener("pointerleave", onLeave);
          return () => {
            root.removeEventListener("pointermove", onMove);
            root.removeEventListener("pointerleave", onLeave);
            stage.shown = -1;
          };
        },
      );
      return () => {
        watch.disconnect();
        orbRef.current?.sleep();
      };
    },
    { scope: rootRef },
  );

  // The open problem's picture, each time it changes
  useGSAP(
    () => {
      const stage = stageRef.current;
      if (!stage) return;
      stage.pending = active;
      stage.show(active);
    },
    { dependencies: [active] },
  );

  return (
    <div ref={rootRef} className="container grid md:grid-cols-2 md:gap-x-stack">
      {/* The pictures: held under the header on phones, edge to edge on the night, fading out at its
          foot as the problems scroll up under it; a whole screen on the left from md up */}
      <div
        ref={bandRef}
        aria-hidden="true"
        className="sticky top-header z-10 -mx-gutter mt-stack h-problems-band self-start bg-night px-gutter py-grid after:absolute after:inset-x-0 after:top-full after:h-stack after:bg-linear-to-b after:from-night after:to-transparent max-md:order-2 md:top-0 md:col-start-1 md:row-start-1 md:mx-0 md:mt-0 md:h-screen md:bg-transparent md:px-0 md:pt-header md:pb-grid md:after:hidden"
      >
        {/* The pictures' canvas, as large as fits — each picture over the others, the shown one in view */}
        <div className="[container-type:size] center size-full">
          <div
            style={{
              width: `min(100cqw, ${(ART.width / ART.height) * 100}cqh)`,
              aspectRatio: `${ART.width} / ${ART.height}`,
            }}
            className="relative"
          >
            {storeProblems.map((problem) => (
              <div key={problem.key} data-scene className="group/scene invisible absolute inset-0">
                <EcommerceProblemsArt problem={problem} orbRef={orbRef} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/*
       * The heading and a problem each. On phones: the heading first, the problems after the band,
       * each read as it crosses the middle (room below the last, so it can reach it). From md up the
       * heading and the problems are held in one screen on the right while empty steps scroll past
       * beside them: each problem rises in from below as its step comes and stacks under the last,
       * till all three stand there together.
       */}
      <div className="max-md:contents md:col-start-2 md:row-start-1">
        <div className="max-md:contents md:sticky md:top-0 md:flex md:h-screen md:flex-col md:justify-center md:pt-header">
          <div className="pt-stack max-md:order-1 md:pt-0">{children}</div>
          <ol ref={listRef} className="pb-step max-md:order-3 md:mt-stack md:pb-0">
            {storeProblems.map((problem, index) => {
              const open = index === active;
              const held = index <= active;
              return (
                <li
                  key={problem.key}
                  className={cn(
                    "flex gap-6 py-8 md:py-4 md:transition-[opacity,translate] md:duration-700 md:ease-out-expo",
                    !held && "md:translate-y-24 md:opacity-0",
                  )}
                >
                  <div className="self-center">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-label transition-colors duration-500",
                        open
                          ? "bg-brand text-paper"
                          : held
                            ? "text-paper/35 ring-1 ring-paper/20 ring-inset md:bg-brand md:text-paper md:ring-0"
                            : "text-paper/35 ring-1 ring-paper/20 ring-inset",
                      )}
                    >
                      {pad(index + 1)}
                    </span>
                    <h3
                      className={cn(
                        "text-subtitle mt-3 transition-colors duration-500",
                        open ? "text-paper" : held ? "text-paper/25 md:text-paper" : "text-paper/25",
                      )}
                    >
                      <ScrambleReveal lines={[problem.title]} />
                    </h3>
                    <p
                      className={cn(
                        "mt-2 max-w-md text-body transition-colors duration-500",
                        open ? "text-mist" : held ? "text-paper/25 md:text-mist" : "text-paper/25",
                      )}
                    >
                      <span className="sr-only">{problem.alt}. </span>
                      {problem.text}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        {/* The steps the held problems are read off, a half screen each, then the three held together a while */}
        <div ref={stepsRef} aria-hidden="true" className="pb-half-screen max-md:hidden">
          {storeProblems.map((problem) => (
            <div key={problem.key} className="h-half-screen" />
          ))}
        </div>
      </div>
    </div>
  );
}
