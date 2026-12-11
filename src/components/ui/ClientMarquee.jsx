"use client";

import Image from "next/image";
import { useRef } from "react";
import { clients } from "@/data/clients";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** Seconds for one full lap of the logos when the page is still */
const BASE_SPEED = 25;

function ClientLogos({ hidden = false }) {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className="flex h-24 shrink-0 items-center gap-10 px-5 md:h-32 md:gap-20 md:px-10"
    >
      {clients.map((client) => (
        // The SVGs are square with the mark in a band across the middle — the row's height crops the empty top and bottom
        <li key={client.name} className="relative aspect-square w-48 shrink-0 md:w-70">
          <Image src={client.logo} alt={hidden ? "" : client.name} fill unoptimized sizes="17.5rem" />
        </li>
      ))}
    </ul>
  );
}

/**
 * Client logos in an endless row (as on zerrorstudios.com): it drifts left, runs faster the
 * faster the page scrolls, and turns round while scrolling up. It sits at the foot of every expertise
 * hero (ExpertiseHero), over the room floor, so it is no section of its own: a part of that one.
 */
export default function ClientMarquee({ className }) {
  const rootRef = useRef(null);
  const trackRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const loop = gsap.timeline({ repeat: -1, defaults: { ease: "none" } });
        loop.fromTo(trackRef.current, { xPercent: 0 }, { xPercent: -50, duration: BASE_SPEED, force3D: true });

        let direction = 1;
        let settle;
        ScrollTrigger.create({
          trigger: document.documentElement,
          start: 0,
          end: "max",
          onUpdate: (self) => {
            direction = self.direction === 1 ? 1 : -1;
            const velocity = Math.abs(self.getVelocity());
            gsap.to(loop, {
              timeScale: direction * (1 + velocity / 200),
              duration: 0.25,
              ease: "power2.out",
              overwrite: true,
            });
            clearTimeout(settle);
            settle = setTimeout(() => {
              gsap.to(loop, { timeScale: direction, duration: 0.7, ease: "power2.out", overwrite: true });
            }, 50);
          },
        });

        return () => clearTimeout(settle);
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={cn("overflow-hidden", className)}>
      <h2 className="sr-only">Our clients</h2>
      <div ref={trackRef} className="flex w-max will-change-transform">
        <ClientLogos />
        <ClientLogos hidden />
      </div>
    </div>
  );
}
