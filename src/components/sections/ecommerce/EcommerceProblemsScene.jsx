"use client";

import { useRef, useSyncExternalStore } from "react";
import EcommerceProblemsArt, { ART, problemBuilds } from "@/components/sections/ecommerce/EcommerceProblemsArt";
import { storeProblems } from "@/data/zcom";
import { gsap, useGSAP } from "@/lib/gsap";
import { useActiveStep } from "@/lib/useActiveStep";
import { cn } from "@/utils/cn";
import Eyebrow from "@/components/ui/Eyebrow";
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

/** …and on phones, where the held screen moves on a step at a time: the next picture built in ~700 ms */
const SWAP_PHONE = { rise: 0.06, out: 0.3, in: 0.5, build: 0.7 };

/** The assistant opens its eyes once this much of its picture is built */
const AWAKE = 0.55;

/**
 * A problem told as a short receipt in place of its line (the second: five bills before the first
 * order): each bill and how often it's paid, dotted across like a till's, then under a dashed rule
 * the one line that matters, in bold — in the problem's own tones (`tone` the bills', `totalTone`
 * the total's)
 */
function Receipt({ receipt: { bills, total }, tone, totalTone }) {
  const [label, value] = total;
  return (
    <dl className="mt-3 max-w-xs text-caption">
      {bills.map(([bill, when]) => (
        <div key={bill} className={cn("flex items-baseline gap-2 py-0.5 transition-colors duration-500", tone)}>
          <dt>{bill}</dt>
          <span aria-hidden="true" className="flex-1 border-b border-dotted border-paper/20" />
          <dd>{when}</dd>
        </div>
      ))}
      <div
        className={cn(
          "mt-2 flex items-baseline justify-between border-t border-dashed border-paper/25 pt-2 text-body font-semibold transition-colors duration-500",
          totalTone,
        )}
      >
        <dt>{label}</dt>
        <dd className="tabular-nums">{value}</dd>
      </div>
    </dl>
  );
}

/** How far (px) the nearest layers lean to the pointer; the others by their depth */
const LEAN = { x: 16, y: 10 };

/**
 * On phones a problem's words in one short block under its picture: its title, and its line — for
 * the receipt (the second), the bills it lists in one line and the total after them (the picture
 * above prints the receipt itself)
 */
function lineOf({ text, receipt }) {
  if (text) return text;
  const bills = receipt.bills.map(([bill], index) => (index ? bill.toLowerCase() : bill)).join(", ");
  return `${bills}. ${receipt.total.join(": ")}.`;
}

function ProblemWords({ problem }) {
  return (
    <>
      <h3 className="text-title text-paper">{problem.title}</h3>
      <p className="mt-3 text-body text-mist">
        <span className="sr-only">{problem.alt}. </span>
        {lineOf(problem)}
      </p>
    </>
  );
}

/**
 * Phones, with reduced motion: nothing held — the heading, then the three pictures stacked, each
 * whole and still with its words under it
 */
function ProblemsStacked({ label, className }) {
  const orbRef = useRef(null);
  return (
    <div className={cn("py-section", className)}>
      <Eyebrow as="h2" className="secondary-font">
        {label}
      </Eyebrow>
      <ol className="mt-stack grid gap-section">
        {storeProblems.map((problem) => (
          <li key={problem.key}>
            <div
              aria-hidden="true"
              style={{ aspectRatio: `${ART.width} / ${ART.height}` }}
              className="relative left-1/2 w-problems-stage -translate-x-1/2 mask-radial-from-60% mask-radial-to-100%"
            >
              <EcommerceProblemsArt problem={problem} orbRef={orbRef} />
            </div>
            <div className="mt-problems-gap">
              <ProblemWords problem={problem} />
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * The three problems (storeProblems, src/data/zcom.js). From md up half and half (the user,
 * 2026-12-14, after How a month runs): the pictures held still on the left half, the heading
 * (`children`) and the problems on the right — each its number, its title and its line (the second,
 * a short receipt: Receipt) — held in one screen, each rising in from below and stacking under the
 * last as the scroll comes to it (the user, 2026-12-16), till all three show, at full strength, none
 * fading. As each comes, its picture comes up on the left, built layer by layer (the boxes land,
 * the bill feeds out, the assistant settles and speaks), the last one rising away.
 *
 * On phones (the designer's frame, 2026-12-18) one screen is held while the scroll moves it on a
 * problem at a time: story bars and the heading as a small label (`label`) at the top, the picture
 * and the open problem's words in the middle. Only the shown picture lives (data-live: the store
 * floats, the card taps, the assistant blinks and looks at the pointer), and under a pointer its
 * layers lean to it. With reduced motion the pictures are whole and simply change — and on phones
 * nothing is held: the three stack (ProblemsStacked).
 */
export default function EcommerceProblemsScene({ label, children }) {
  const rootRef = useRef(null);
  const orbRef = useRef(null);

  // The scroll is read off empty steps: from md up beside the held problems (stepsRef), crossing the
  // middle of the screen; on phones under the held screen (phoneStepsRef), a step of scroll each
  const wide = useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );
  const stepsRef = useRef(null);
  const phoneStepsRef = useRef(null);
  const heldStep = useActiveStep(stepsRef);
  const phoneStep = useActiveStep(phoneStepsRef, "bottom");
  const { active } = wide ? heldStep : phoneStep;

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
            const swap = window.matchMedia(WIDE).matches ? SWAP : SWAP_PHONE;
            const down = previous < 0 || index > previous ? 1 : -1;
            if (previous >= 0)
              gsap.to(scenes[previous], {
                autoAlpha: 0,
                yPercent: -100 * swap.rise * down,
                duration: swap.out,
                ease: "power2.in",
                overwrite: true,
              });
            gsap.fromTo(
              scenes[index],
              { autoAlpha: 0, yPercent: 100 * swap.rise * down },
              { autoAlpha: 1, yPercent: 0, duration: swap.in, ease: "power3.out", overwrite: true },
            );
            gsap.fromTo(
              builds[index],
              { progress: 0 },
              { progress: 1, duration: swap.build, ease: "power1.out", overwrite: true, onUpdate: live },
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
    <div ref={rootRef} className="container md:grid md:grid-cols-2 md:gap-x-stack">
      {/*
       * Phones (the designer's 04 · Three problems · Mobile): one screen held while the scroll moves
       * it on a problem at a time — a bar for each at the top (the open one blue, those read dimmer),
       * the heading as a small label under them, then the picture and the problem's words together,
       * centred in what's left above the foot. Each step the picture changes as from md up, built in
       * quicker (SWAP_PHONE); the words follow it. With reduced motion nothing is held
       * (ProblemsStacked). From md up this box steps aside (contents): the pictures take the left half.
       */}
      <div className="sticky top-0 flex h-screen flex-col pt-header pb-12 max-md:motion-reduce:hidden md:contents">
        <ol aria-hidden="true" className="mt-3 flex gap-1.5 md:hidden">
          {storeProblems.map((problem, index) => (
            <li
              key={problem.key}
              className={cn(
                "h-0.5 flex-1 transition-colors duration-500",
                index === active ? "bg-brand" : index < active ? "bg-brand/60" : "bg-paper/15",
              )}
            />
          ))}
        </ol>
        <Eyebrow as="h2" className="mt-5 secondary-font md:hidden">
          {label}
        </Eyebrow>

        <div className="flex flex-1 flex-col items-center justify-center gap-problems-gap md:contents">
          {/* The pictures, each over the others, the shown one in view: on phones the whole canvas at
              one size for all three (the widest across the screen less 10px a side), its edges
              fading; from md up as large as fits a screen on the left */}
          <div
            aria-hidden="true"
            style={{ "--problems-aspect": `${ART.width} / ${ART.height}` }}
            className="relative aspect-(--problems-aspect) w-problems-stage shrink-0 mask-radial-from-60% mask-radial-to-100% md:sticky md:top-0 md:z-10 md:col-start-1 md:row-start-1 md:aspect-auto md:h-screen md:w-auto md:self-start md:mask-none md:pt-header md:pb-grid"
          >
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

          {/* Phones: the open problem's words, each over the others — they change once the picture has */}
          <div className="grid w-full md:hidden">
            {storeProblems.map((problem, index) => (
              <div
                key={problem.key}
                className={cn(
                  "col-start-1 row-start-1 transition-[opacity,translate] duration-300 ease-out",
                  index === active
                    ? "translate-y-0 opacity-100 delay-300"
                    : cn("opacity-0", index < active ? "-translate-y-4" : "translate-y-4"),
                )}
              >
                <ProblemWords problem={problem} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Phones: the steps the held screen is read off, a step of scroll each */}
      <div ref={phoneStepsRef} aria-hidden="true" className="max-md:motion-reduce:hidden md:hidden">
        {storeProblems.map((problem) => (
          <div key={problem.key} className="h-pin-step" />
        ))}
      </div>

      <ProblemsStacked label={label} className="hidden max-md:motion-reduce:block" />

      {/*
       * From md up: the heading and a problem each, held in one screen on the right while empty steps
       * scroll past beside them: each problem rises in from below as its step comes and stacks under
       * the last, till all three stand there together.
       */}
      <div className="col-start-2 row-start-1 max-md:hidden">
        <div className="sticky top-0 flex h-screen flex-col justify-center pt-header">
          <div>{children}</div>
          <ol className="mt-stack">
            {storeProblems.map((problem, index) => {
              const held = index <= active;
              return (
                <li
                  key={problem.key}
                  className={cn(
                    "flex gap-6 py-4 transition-[opacity,translate] duration-700 ease-out-expo",
                    !held && "translate-y-24 opacity-0",
                  )}
                >
                  <div className="self-center">
                    <span
                      className={cn(
                        "inline-block rounded-full px-2.5 py-0.5 text-label transition-colors duration-500",
                        held ? "bg-brand text-paper" : "text-paper/35 ring-1 ring-paper/20 ring-inset",
                      )}
                    >
                      {pad(index + 1)}
                    </span>
                    <h3
                      className={cn(
                        "mt-3 text-subtitle transition-colors duration-500",
                        held ? "text-paper" : "text-paper/25",
                      )}
                    >
                      <ScrambleReveal lines={[problem.title]} sound={false} />
                    </h3>
                    {problem.receipt ? (
                      <>
                        <p className="sr-only">{problem.alt}.</p>
                        <Receipt
                          receipt={problem.receipt}
                          tone={held ? "text-mist" : "text-paper/25"}
                          totalTone={held ? "text-paper" : "text-paper/25"}
                        />
                      </>
                    ) : (
                      <p
                        className={cn(
                          "mt-2 max-w-md text-body transition-colors duration-500",
                          held ? "text-mist" : "text-paper/25",
                        )}
                      >
                        <span className="sr-only">{problem.alt}. </span>
                        {problem.text}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        {/* The steps the held problems are read off, a half screen each, then the three held together a while */}
        <div ref={stepsRef} aria-hidden="true" className="pb-half-screen">
          {storeProblems.map((problem) => (
            <div key={problem.key} className="h-half-screen" />
          ))}
        </div>
      </div>
    </div>
  );
}
