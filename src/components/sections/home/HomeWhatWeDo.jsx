"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Eyebrow from "@/components/ui/Eyebrow";
import ParticleVolume from "@/components/ui/ParticleVolume";
import RiseText from "@/components/ui/RiseText";
import { homeServices } from "@/data/homeServices";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { cn } from "@/utils/cn";

const pad = (n) => String(n).padStart(2, "0");

/**
 * What we do (Home chapter 03): one service at a time, its object made of pixel particles and
 * landed on the round platform of the Igloo's ice bricks (as on the eCommerce page). On its left
 * the service's name; on its right two lines on it and the button to its page — on phones, the
 * name above the object and the rest below.
 *
 * It plays on its own: every 5 seconds the particles scatter into dust and gather as the next
 * service, and its words change with the site's heading effect (RiseText). The current bar under the platform fills meanwhile and,
 * full, brings the next (the --animate-fill-bar timer). It holds while it's off screen, while the
 * pointer is on the bars or the button's side, and while keyboard focus is inside; the bars pick a
 * service. With reduced motion nothing plays on its own — the bars pick the service.
 */
export default function HomeWhatWeDo() {
  const sectionRef = useRef(null);
  // Where the object lands: the section's middle five-sixths, so the object and its platform leave room for the words either side
  const landRef = useRef(null);
  const calm = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);
  const [held, setHeld] = useState(false);
  // The particle engine's view: landed (land 1) on its platform, which stands in this section
  // (landRef), and the other shapes, baked ahead so each switch is instant
  const [view] = useState(() => ({
    left: 0,
    width: 1,
    scale: 1,
    turn: 0,
    presence: 1,
    land: 1,
    shapes: homeServices.slice(1).map((service) => service.shape),
  }));
  const service = homeServices[active];
  const hold = { onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false) };

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const next = () => setActive((current) => (current + 1) % homeServices.length);
  const playing = inView && !held && !calm;

  return (
    <section
      ref={sectionRef}
      id="what-we-do"
      aria-labelledby="what-we-do-title"
      onFocus={(event) => event.target.matches(":focus-visible") && setHeld(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setHeld(false)}
      className="relative h-svh overflow-hidden bg-void text-paper"
    >
      <ParticleVolume
        shape={homeServices[0].shape}
        morph={service.shape}
        view={view}
        landRef={landRef}
        className="absolute inset-0"
      />
      <div
        ref={landRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-1/2 w-5/6 -translate-x-1/2"
      />

      <Eyebrow as="h2" id="what-we-do-title" className="absolute top-page left-gutter md:top-12">
        What we do
      </Eyebrow>

      {/* Either side of the object, clear of the platform: the name, then two lines and the button —
          as the service changes, their lines rise away and the next ones rise in (the heading effect);
          the button stays, its label changes the same way and it links to the new service */}
      <div className="pointer-events-none absolute inset-x-0 top-page bottom-24 flex flex-col justify-between gap-6 px-gutter pt-10 md:top-0 md:bottom-0 md:flex-row md:items-center md:pt-0 md:pb-24">
        <RiseText as="h3" text={service.name} className="h3 leading-tight md:w-80" />
        <div
          {...hold}
          className="pointer-events-auto flex flex-col items-start gap-6 md:w-md md:items-end md:text-right"
        >
          <RiseText as="p" text={service.description} className="max-w-md text-body text-mist" />
          <Button href={service.href}>
            <RiseText text={`View ${service.name}`} className="block" />
          </Button>
        </div>
      </div>

      {/* Under the platform: the bars — the current one fills, the timer — and the count */}
      <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-2 md:bottom-10">
        <ol aria-label="Services" {...hold} className="flex gap-1.5">
          {homeServices.map((item, index) => (
            <li key={item.name}>
              <button
                type="button"
                onClick={() => setActive(index)}
                aria-current={index === active ? "true" : undefined}
                aria-label={`Show ${item.name}`}
                className="block py-2"
              >
                <span className="relative block h-0.5 w-10 overflow-hidden bg-paper/25">
                  {index < active && <span className="absolute inset-0 bg-brand" />}
                  {index === active && (
                    <span
                      onAnimationEnd={next}
                      style={{ animationPlayState: playing ? "running" : "paused" }}
                      className={cn("absolute inset-0 origin-left bg-brand", !calm && "animate-fill-bar")}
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
