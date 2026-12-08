"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import DecodeSwap from "@/components/ui/DecodeSwap";
import Eyebrow from "@/components/ui/Eyebrow";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { homeServices } from "@/data/homeServices";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

const pad = (n) => String(n).padStart(2, "0");

/**
 * The object's place (particle-volume.js LAND, as view.landing): its larger side `width` of the
 * stage's middle five-sixths (no more than `height` of its height), its centre `at` of the way down,
 * face on (`tilt` 0), over the IGLOO clone's footer floor (`platform`, igloo-floor.js) at the
 * clone's own size beside it (`podium` 1) and floating as high over it as the clone's shapes do
 * (`float`: their centre 0.345 over the floor's top, half of 0.474 of that their own) — so the
 * floor's rings reach across the screen under it (What we do slider). The engine is fixed behind
 * the page, so object and floor `ride` the section: they scroll in and out with it
 */
const LANDING = {
  width: 0.48,
  height: 0.6,
  at: 0.46,
  tilt: 0,
  float: 0.23,
  podium: 1,
  platform: "floor",
  ride: true,
};

/** It plays on its own while at least `visible` of it is on screen (the bar's fill, 5 s, is the timer: --animate-fill-bar) */
const AUTOPLAY = { visible: 0.5 };

/**
 * What we do (Home chapter 03): one service at a time, its object made of pixel particles floating
 * over the IGLOO clone's footer floor, its rings lit blue. Level with the object's centre, its name
 * on the left and the button to its page on the right — on phones both under the object; on the
 * pedestal the bars, the service in view's blue, and the count.
 *
 * It plays on its own: every 5 seconds the object turns round about its upright axis, right to left, and comes round as the
 * next service (particle-volume.js FLIP), the name crossfades, and the button's label decodes letter
 * by letter while the button holds still. The current bar fills meanwhile — the timer — and, full,
 * brings the next; past the last, the first again. The bars pick a service too. It holds while less
 * than half of it is on screen, while the pointer is on the bars or the button, and while keyboard
 * focus is inside; with reduced motion nothing plays on its own and the objects simply change.
 *
 * Its particle engine is also the Home page's backdrop: fixed behind the whole page, its drifting
 * night gradient stays put while the sections scroll over it — the hero (see-through once its planet
 * falls away) and this chapter have no background of their own; Clients, the closing call and the
 * footer cover it with theirs. The object and its floor only show while the chapter's on screen,
 * riding it in and out; the entrance waits for it. Past the chapter, the covering sections fill the
 * screen and the engine pauses.
 */
export default function HomeWhatWeDo() {
  const sectionRef = useRef(null);
  // Where the object lands: the section's middle five-sixths, so it leaves room for the words either side
  const landRef = useRef(null);
  const calm = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false);
  // The particle engine's view: landed (land 1) over its platform in this section (landRef), floating
  // (LANDING), turning round into each next shape, and the other shapes, baked ahead so each change is
  // instant. Until the chapter comes in, the backdrop alone (presence 0), the entrance held
  const [view] = useState(() => ({
    left: 0,
    width: 1,
    scale: 1,
    turn: 0,
    presence: 0,
    land: 1,
    landing: LANDING,
    switch: "flip",
    holdIntro: true,
    hidden: false,
    // Steadier while the mouse is still: 30% of the particles' wander (all of it while it moves)
    calm: 0.3,
    shapes: homeServices.slice(1).map((service) => service.shape),
  }));
  const service = homeServices[active];
  const playing = inView && !held && !calm;
  // The pointer on the bars or the button: it holds, so what's under the pointer doesn't change
  const hold = { onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false) };
  const next = () => setActive((current) => (current + 1) % homeServices.length);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: AUTOPLAY.visible,
    });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useGSAP(
    () => {
      // The object with the chapter on screen (its first time, the entrance plays); past it, paused
      const show = ({ progress }) => {
        const on = progress > 0 && progress < 1;
        view.presence = on ? 1 : 0;
        if (on) view.holdIntro = false;
        view.hidden = progress >= 1;
      };
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top bottom",
        end: "bottom top",
        // Every change — a jump right past it too, which toggles nothing
        onUpdate: show,
        onRefresh: show,
      });
      return () => Object.assign(view, { presence: 0, hidden: false });
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      id="what-we-do"
      aria-labelledby="what-we-do-title"
      onFocus={(event) => event.target.matches(":focus-visible") && setHeld(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setHeld(false)}
      className="relative h-svh text-paper"
    >
      {/* The page's backdrop: fixed behind everything, taking no room (bg-night-haze till WebGL draws) */}
      <div className="pointer-events-none fixed inset-0 -z-10 bg-night-haze">
        <ParticleVolume
          shape={homeServices[0].shape}
          morph={service.shape}
          view={view}
          surfaceRef={sectionRef}
          landRef={landRef}
          className="absolute inset-0"
        />
      </div>

      <div
        ref={landRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 w-5/6 -translate-x-1/2"
      />

      <Eyebrow as="h2" id="what-we-do-title" className="absolute top-page left-gutter md:top-12">
        What we do
      </Eyebrow>

      {/* The name, crossfading as the service changes, and the button, its label decoding — level
          with the object's centre (LANDING.at), or on phones under it */}
      <div
        style={{ "--level": `${LANDING.at * 100}%` }}
        className="pointer-events-none absolute inset-x-0 bottom-28 flex flex-col items-start gap-5 px-gutter md:top-(--level) md:bottom-auto md:-translate-y-1/2 md:flex-row md:items-center md:justify-between"
      >
        <div className="grid">
          {homeServices.map((item, index) => (
            <h3
              key={item.name}
              aria-hidden={index !== active || undefined}
              className={cn(
                "h4 col-start-1 row-start-1 transition-opacity duration-500 ease-out",
                index === active ? "opacity-100" : "opacity-0",
              )}
            >
              {item.name}
            </h3>
          ))}
        </div>
        <div {...hold} className="pointer-events-auto">
          <Button href={service.href}>
            {/* As wide as the longest label — the decoding one laid over it, out of the flow — so the
                button never moves as its label changes */}
            <span className="relative grid">
              {homeServices.map((item) => (
                <span key={item.name} aria-hidden="true" className="invisible col-start-1 row-start-1">
                  {item.cta}
                </span>
              ))}
              <DecodeSwap text={service.cta} className="absolute top-0 left-0" />
            </span>
          </Button>
        </div>
      </div>

      {/* On the pedestal: the bars — the current one fills, the timer; each picks its service — and the count */}
      <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-1 md:bottom-8">
        <ol aria-label="Services" {...hold} className="flex gap-2">
          {homeServices.map((item, index) => (
            <li key={item.name}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-current={index === active ? "true" : undefined}
                aria-label={`Show ${item.name}`}
                className="group/bar block py-3"
              >
                <span className="relative block h-0.75 w-10 overflow-hidden rounded-full bg-paper/20 transition-colors duration-300 group-hover/bar:bg-paper/40">
                  {index === active && (
                    <span
                      key={active}
                      onAnimationEnd={next}
                      style={{ animationPlayState: playing ? "running" : "paused" }}
                      className={cn("absolute inset-0 origin-left rounded-full bg-brand", !calm && "animate-fill-bar")}
                    />
                  )}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <p className="text-label text-paper/70" aria-hidden="true">
          {pad(active + 1)} / {pad(homeServices.length)}
        </p>
      </div>
    </section>
  );
}
