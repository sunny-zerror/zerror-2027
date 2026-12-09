"use client";

import { useRef, useState } from "react";
import { useStage } from "@/components/ui/ParticleStage";
import { storeProblems } from "@/data/zcom";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const pad = (n) => String(n).padStart(2, "0");

/** Where in the held screen's run the second and the third problem take over */
const SWAP = [1 / 3, 2 / 3];

/**
 * The shape's coming and going, as ScrollTrigger positions of the track: it fades in from `appear`
 * till the screen holds, and out from where the screen lets go till `gone`
 */
const RANGE = { appear: "top 55%", gone: "bottom 45%" };

/**
 * Its size: the larger side `height` of the bracket's height, no more than `width` of its width.
 * The stage sizes a shape by the screen — at scale 1, `unit` of its height (particle-volume.js FRAME)
 */
const FIT = { height: 0.7, width: 0.8, unit: 0.66 };

/**
 * Its turn about its upright axis (radians, + towards the words on the right): `rest`, swung
 * `sweep` either way by the scroll — from one side to the other over each problem, so it's seen
 * in the round on its way to the next
 */
const TURN = { rest: 0.5, sweep: 0.2 };

/**
 * Text that changes place with its neighbours, as the site's headings come in: the shown one's
 * line rises into its mask, the ones before it have risen on out, the ones after wait below
 */
function Rise({ index, active, late = false, children }) {
  return (
    <span className="-mb-1 block overflow-hidden">
      <span
        className={cn(
          "block pb-1 transition-transform duration-700 ease-out motion-reduce:transition-none",
          index === active ? "translate-y-0" : index < active ? "-translate-y-full" : "translate-y-full",
          index === active && (late ? "delay-300" : "delay-200"),
        )}
      >
        {children}
      </span>
    </span>
  );
}

/**
 * The three problems on one held screen (storeProblems, src/data/zcom.js). The track is several
 * screens tall and the screen sticks for its length. In the middle of the left side stands the
 * page's particle shape (ParticleStage, taken over here with useStage): a 3D model that the scroll
 * turns, and that turns into the next problem's as the scroll gets there — the store, the card
 * terminal feeding out its bill, the assistant over its pedestal — its particles scattering and
 * gathering again. It comes in with the screen as the store, rides away with it at the end, and
 * leans to the pointer as it does everywhere on the page.
 *
 * The number on the left, the rule's fill and the problem written on the right follow along. The
 * shape is the page's one WebGL canvas, already running: nothing new is drawn for this section.
 * With reduced motion the shapes simply change; without WebGL the bracket stays empty and the
 * words carry it.
 */
export default function EcommerceProblemsScene({ children }) {
  const trackRef = useRef(null);
  const screenRef = useRef(null);
  const frameRef = useRef(null);
  const fillRef = useRef(null);
  const stage = useStage();
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const track = trackRef.current;
      const ease = gsap.parseEase("power2.out");
      const fill = gsap.quickSetter(fillRef.current, "scaleY");
      let current = 0;
      // The bracket in the screen, as the stage wants it: shares of the screen, measured on every refresh
      let box = null;

      const measure = () => {
        const screen = screenRef.current.getBoundingClientRect();
        const frame = frameRef.current.getBoundingClientRect();
        box = {
          left: (frame.left - screen.left) / screen.width,
          width: frame.width / screen.width,
          // The bracket's middle, px down the screen
          middle: frame.top - screen.top + frame.height / 2,
          scale: Math.min(frame.height * FIT.height, frame.width * FIT.width) / (window.innerHeight * FIT.unit),
        };
      };

      // Which problem is the shown one — worked out from the scroll, so a jump lands right too
      const show = (self) => {
        fill(self.progress);
        const next = self.progress < SWAP[0] ? 0 : self.progress < SWAP[1] ? 1 : 2;
        if (next === current) return;
        current = next;
        setActive(next);
      };

      const held = ScrollTrigger.create({
        trigger: track,
        start: "top top",
        end: "bottom bottom",
        onUpdate: show,
        onRefresh: (self) => {
          measure();
          show(self);
        },
      });
      measure();
      const arrive = ScrollTrigger.create({ trigger: track, start: RANGE.appear, end: "top top" });
      const leave = ScrollTrigger.create({ trigger: track, start: "bottom bottom", end: RANGE.gone });

      // The shape, every frame it's this section's: in the bracket — riding the screen in and out
      // with it — turned by the scroll, and the shown problem's
      return stage?.take(
        (view) => {
          if (!box || arrive.progress <= 0 || leave.progress >= 1) return;
          const scroll = held.scroll();
          // The screen's top on the page's screen: below it on the way in, above it on the way out
          const top = scroll < held.start ? held.start - scroll : scroll > held.end ? held.end - scroll : 0;
          Object.assign(view, {
            left: box.left,
            width: box.width,
            scale: box.scale,
            drop: (box.middle + top) / window.innerHeight - 0.5,
            turn: TURN.rest + TURN.sweep * Math.cos(held.progress * storeProblems.length * Math.PI),
            presence: ease(arrive.progress) * (1 - leave.progress),
            land: 0,
            shape: storeProblems[current].shape,
          });
        },
        storeProblems.map((problem) => problem.shape),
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
            {/* The shape's side: the step's number, and the bracket it stands in */}
            <div aria-hidden="true" className="relative min-h-0 grow md:col-span-7 md:h-full">
              <span className="absolute top-1/2 left-0 -translate-y-1/2 text-label text-paper/60">
                {storeProblems.map((problem, index) => (
                  <span key={problem.shape} className={cn("block", index > 0 && "absolute inset-0")}>
                    <Rise index={index} active={active}>
                      {pad(index + 1)}
                    </Rise>
                  </span>
                ))}
              </span>

              {/* The bracket: a rule down each side, short ticks at its ends — the left rule fills as the scroll goes */}
              <div ref={frameRef} className="relative mx-6 h-full border-x border-paper/15 md:mx-10">
                <span className="absolute top-0 -left-px h-px w-2 bg-paper/15" />
                <span className="absolute -right-px bottom-0 h-px w-2 bg-paper/15" />
                <span className="absolute top-0 -right-px h-px w-2 bg-paper/15" />
                <span className="absolute bottom-0 -left-px h-px w-2 bg-paper/15" />
                <span ref={fillRef} className="absolute inset-y-0 -left-px w-px origin-top scale-y-0 bg-paper/70" />
              </div>
            </div>

            {/* The problems, written: all three are here to be read, the shown one in view */}
            <ol className="grid md:col-span-4 md:col-start-9">
              {storeProblems.map((problem, index) => (
                <li key={problem.shape} className="col-start-1 row-start-1 text-body-lg">
                  <span className="sr-only">{problem.alt}. </span>
                  <Rise index={index} active={active}>
                    {problem.lines[0]}
                  </Rise>
                  <Rise index={index} active={active} late>
                    {problem.lines[1]}
                  </Rise>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
