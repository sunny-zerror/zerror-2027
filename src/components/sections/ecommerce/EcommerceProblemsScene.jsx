"use client";

import { useRef } from "react";
import EcommerceProblemsArt, { ART, problemBuilds } from "@/components/sections/ecommerce/EcommerceProblemsArt";
import { storeProblems } from "@/data/zcom";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const pad = (n) => String(n).padStart(2, "0");

/**
 * The held screen's run, in screens of scroll — one for each problem. A problem's picture is built
 * by the scroll from `lead` before its screen starts, over `build` of a screen, then holds. Over the
 * last `move` of its screen it rides up and away (gone `gone` before the end) while the next one's
 * canvas comes up from below. `early` before a screen starts, its problem counts as the shown one.
 */
const RUN = { move: 0.3, gone: 0.1, lead: 0.2, build: 0.82, early: 0.1 };

/**
 * The first picture has no screen before it: it starts being built as the section scrolls in — from
 * where its top is `from` of a screen down, by when the bracket is coming into view — and is done
 * `settle` of a screen after the screen holds, so the store lands with everything in place
 */
const ARRIVE = { from: 0.6, settle: 0.25 };

/** Everything trails the scroll by this many seconds: the motion has weight, and a wheel's steps don't show */
const SCRUB = 0.6;

/** While it's on screen a picture never stands quite still: the scroll pushes in on it, from and to these sizes */
const PUSH = [0.97, 1.03];

/** The assistant opens its eyes once this much of its picture is built */
const AWAKE = 0.55;

/** How far (px) the nearest layers lean to the pointer; the others by their depth */
const LEAN = { x: 16, y: 10 };

/**
 * The number and the words changing place, as shares of a screen of scroll before the next problem's
 * starts: the shown one's lines rise away over `out`, the next one's rise in over `in` — each line
 * `step` after the last
 */
const WORDS = { out: [0.3, 0.2], in: [0.16, 0.02], step: 0.03 };

/**
 * The three problems on one held screen (storeProblems, src/data/zcom.js). The track is several
 * screens tall and the screen sticks for its length — a screen of scroll for each problem. In the
 * bracket on the left stand the problems' pictures (EcommerceProblemsArt), one under another on a
 * strip that the scroll rides up: the store between its boxes, the terminal feeding out its bill,
 * the assistant over its pedestal.
 *
 * All of it is the scroll's: each picture is built layer by layer as the scroll goes (the boxes
 * land, the bill feeds out, the assistant settles and speaks), the number on the left and the
 * problem written on the right change with it, the rule fills — and scrolling back takes it apart
 * again. The scroll is followed with a little weight (SCRUB), so it never jerks. Only the small
 * life of the shown picture runs by itself: the store floats, the card taps, the assistant blinks
 * and looks at the pointer.
 *
 * Flat pictures moved by transform and opacity, and one small 2D canvas for the assistant's ball:
 * nothing here needs WebGL, and what isn't the shown picture stands still. With reduced motion the
 * pictures and the words simply change.
 */
export default function EcommerceProblemsScene({ children }) {
  const trackRef = useRef(null);
  const screenRef = useRef(null);
  const stripRef = useRef(null);
  const fillRef = useRef(null);
  const orbRef = useRef(null);

  useGSAP(
    () => {
      const track = trackRef.current;
      const select = gsap.utils.selector(track);
      const scenes = select("[data-scene]");
      const lines = select("[data-problem]").map((item) => [...item.querySelectorAll("[data-line]")]);
      const counts = select("[data-count]");
      const last = scenes.length - 1;
      const orbAt = storeProblems.findIndex((problem) => problem.key === "unread");
      // The shown problem for a point in the run (in screens of scroll)
      const shownAt = (at) => gsap.utils.clamp(0, last, Math.floor(at + RUN.early));

      const mm = gsap.matchMedia();
      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          reduce: "(prefers-reduced-motion: reduce)",
          pointer: "(hover: hover) and (pointer: fine)",
        },
        ({ conditions }) => {
          // Each picture's build: a timeline the scroll moves through, never played
          const builds = scenes.map((scene, index) =>
            problemBuilds[storeProblems[index].key]((name) => scene.querySelectorAll(`[data-part="${name}"]`)),
          );
          // Every problem's number and words are in the page: only the shown one's are in view (till
          // here the others are hidden outright — from here on, by their masks)
          gsap.set(select("[data-swap]"), { visibility: "inherit" });
          const words = (index) => [counts[index], ...lines[index]];
          let shown = 0;

          // With reduced motion: the pictures whole, and the shown one — with its words — simply there
          if (conditions.reduce) {
            builds.forEach((build) => build.progress(1));
            const show = (self) => {
              shown = shownAt(self.progress * scenes.length);
              gsap.set(fillRef.current, { scaleY: self.progress });
              gsap.set(stripRef.current, { yPercent: -100 * shown });
              scenes.forEach((scene, index) => {
                gsap.set(scene, { autoAlpha: Number(index === shown) });
                gsap.set(words(index), { yPercent: index === shown ? 0 : 105 });
              });
            };
            show(
              ScrollTrigger.create({
                trigger: track,
                start: "top top",
                end: "bottom bottom",
                onUpdate: show,
                onRefresh: show,
              }),
            );
            return;
          }

          // Only the shown picture lives, and only while it's on screen — the assistant once it's there
          let seen = false;
          let state = "";
          const live = () => {
            const awake = seen && shown === orbAt && builds[orbAt].progress() > AWAKE;
            const next = `${seen} ${shown} ${awake}`;
            if (next === state) return;
            state = next;
            scenes.forEach((scene, index) => scene.toggleAttribute("data-live", seen && index === shown));
            if (awake) orbRef.current?.wake();
            else orbRef.current?.sleep();
          };

          // One timeline, scrubbed by the scroll from the section's way in to the end of the held run
          // (a screen of scroll is 1 in it; the run starts at `run`): the first picture is built as
          // it arrives, its number and words with it; the rule fills; then the strip goes up a canvas
          // for each problem — the picture left behind fading on its way out as the next is built on
          // its way in, the words changing place between the two
          const run = ARRIVE.from;
          const ride = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: track,
              start: `top ${ARRIVE.from * 100}%`,
              end: "bottom bottom",
              scrub: SCRUB,
            },
            onUpdate: () => {
              shown = shownAt(ride.time() - run);
              live();
            },
          });
          ride
            .to(builds[0], { progress: 1, duration: run + ARRIVE.settle }, 0)
            .from(
              select("[data-words]"),
              { autoAlpha: 0, y: 32, duration: run * 0.5, ease: "power2.out", stagger: run * 0.12 },
              run * 0.3,
            )
            .fromTo(fillRef.current, { scaleY: 0 }, { scaleY: 1, duration: scenes.length }, run);
          scenes.forEach((scene, index) => {
            const at = run + index;
            // The push-in, for as long as the picture's about
            const from = index ? at - RUN.move : 0;
            ride.fromTo(
              scene,
              { scale: PUSH[0] },
              { scale: PUSH[1], duration: Math.min(at + 1, run + scenes.length) - from },
              from,
            );
            if (!index) return;
            ride
              .to(stripRef.current, { yPercent: -100 * index, duration: RUN.move, ease: "power2.inOut" }, at - RUN.move)
              .to(scenes[index - 1], { autoAlpha: 0, duration: RUN.move - RUN.gone }, at - RUN.move)
              .fromTo(scene, { autoAlpha: 0 }, { autoAlpha: 1, duration: RUN.gone }, at - RUN.lead)
              .to(builds[index], { progress: 1, duration: RUN.build }, at - RUN.lead)
              .to(
                words(index - 1),
                { yPercent: -105, duration: WORDS.out[0] - WORDS.out[1], ease: "power2.in", stagger: WORDS.step },
                at - WORDS.out[0],
              )
              .fromTo(
                words(index),
                { yPercent: 105 },
                { yPercent: 0, duration: WORDS.in[0] - WORDS.in[1], ease: "power3.out", stagger: WORDS.step },
                at - WORDS.in[0],
              );
          });

          ScrollTrigger.create({
            trigger: track,
            start: "top bottom",
            end: "bottom top",
            onToggle: ({ isActive }) => {
              seen = isActive;
              live();
            },
          });

          // Under a pointer, the shown picture's layers lean to it — the nearer ones further
          if (!conditions.pointer) return () => orbRef.current?.sleep();
          const screen = screenRef.current;
          const layers = scenes.map((scene) =>
            [...scene.querySelectorAll("[data-depth]")].map((layer) => ({
              depth: Number(layer.dataset.depth),
              x: gsap.quickTo(layer, "x", { duration: 0.9, ease: "power3.out" }),
              y: gsap.quickTo(layer, "y", { duration: 0.9, ease: "power3.out" }),
            })),
          );
          const lean = (index, x, y) =>
            layers[index].forEach((layer) => {
              layer.x(x * layer.depth * LEAN.x);
              layer.y(y * layer.depth * LEAN.y);
            });
          const onMove = (event) => {
            if (event.pointerType !== "mouse") return;
            lean(shown, (event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1);
          };
          const onLeave = () => layers.forEach((_, index) => lean(index, 0, 0));
          screen.addEventListener("pointermove", onMove, { passive: true });
          screen.addEventListener("pointerleave", onLeave);
          return () => {
            screen.removeEventListener("pointermove", onMove);
            screen.removeEventListener("pointerleave", onLeave);
            orbRef.current?.sleep();
          };
        },
      );
    },
    { scope: trackRef },
  );

  return (
    <div ref={trackRef} className="h-problems">
      <div ref={screenRef} className="sticky top-0 h-svh overflow-hidden">
        <div className="container flex h-full flex-col pt-header pb-stack">
          <div className="pt-6 md:pt-10">{children}</div>

          <div className="flex min-h-0 grow flex-col gap-6 pt-6 md:grid md:grid-cols-12 md:items-center md:gap-grid md:pt-10">
            {/* The pictures' side: the problem's number, and the bracket its picture stands in */}
            <div aria-hidden="true" className="relative min-h-0 grow md:col-span-7 md:h-full">
              <span data-words className="absolute top-1/2 left-0 grid -translate-y-1/2 text-label text-paper/60">
                {storeProblems.map((problem, index) => (
                  <span
                    key={problem.key}
                    data-swap
                    className={cn("col-start-1 row-start-1 -mb-1 block overflow-hidden", index > 0 && "invisible")}
                  >
                    <span data-count className="block pb-1">
                      {pad(index + 1)}
                    </span>
                  </span>
                ))}
              </span>

              {/* The bracket: a rule down each side, short ticks at its ends — the left rule fills as the scroll goes */}
              <div className="relative mx-6 h-full border-x border-paper/15 md:mx-10">
                <span className="absolute top-0 -left-px h-px w-2 bg-paper/15" />
                <span className="absolute -right-px bottom-0 h-px w-2 bg-paper/15" />
                <span className="absolute top-0 -right-px h-px w-2 bg-paper/15" />
                <span className="absolute bottom-0 -left-px h-px w-2 bg-paper/15" />
                <span ref={fillRef} className="absolute inset-y-0 -left-px w-px origin-top scale-y-0 bg-paper/70" />

                {/* The pictures' canvas, as large as fits the bracket — and the strip of them, riding up through it */}
                <div className="[container-type:size] absolute inset-0 center overflow-hidden">
                  <div
                    style={{
                      width: `min(100cqw, ${(ART.width / ART.height) * 100}cqh)`,
                      aspectRatio: `${ART.width} / ${ART.height}`,
                    }}
                    className="relative"
                  >
                    <div ref={stripRef} className="absolute inset-0">
                      {storeProblems.map((problem, index) => (
                        <div
                          key={problem.key}
                          data-scene
                          style={{ top: `${index * 100}%` }}
                          className="group/scene absolute inset-x-0 h-full"
                        >
                          <EcommerceProblemsArt problem={problem} orbRef={orbRef} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* The problems, written: all three are here to be read, the shown one in view */}
            <ol data-words className="grid md:col-span-4 md:col-start-9">
              {storeProblems.map((problem, index) => (
                <li
                  key={problem.key}
                  data-problem
                  data-swap
                  className={cn("col-start-1 row-start-1 text-body-lg", index > 0 && "invisible")}
                >
                  <span className="sr-only">{problem.alt}. </span>
                  {problem.lines.map((line) => (
                    <span key={line} className="-mb-1 block overflow-hidden">
                      <span data-line className="block pb-1">
                        {line}
                      </span>
                    </span>
                  ))}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
