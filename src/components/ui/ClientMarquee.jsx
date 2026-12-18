"use client";

import Image from "next/image";
import { useRef } from "react";
import { clients } from "@/data/clients";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";

/** Seconds for one full lap of the logos when the page is still */
const BASE_SPEED = 25;

/**
 * How the page's scroll drives the row: `boost` px/s of scroll adds the still pace once more;
 * `rest` ms without a scroll and it's back to the still pace, the way it last went. The pace eases
 * to where it's headed over about `catchUp` s while the page scrolls, `calm` s once it rests.
 */
const SCROLL = { boost: 200, rest: 50, catchUp: 0.08, calm: 0.25 };

/**
 * A logo's width in the row: its width on the design (rem: src/data/clients.js, where every logo is
 * balanced against the rest) times this — on phones, and from md
 */
const SIZE = { phone: 0.6, md: 0.9 };

/** A logo's widths in the row, as the custom properties its classes read */
const sizeOf = ({ width }) => ({
  "--logo-phone": `${(width / 16) * SIZE.phone}rem`,
  "--logo-md": `${(width / 16) * SIZE.md}rem`,
});

function ClientLogos({ hidden = false }) {
  return (
    // Half the gap either side, so where one copy meets the next the gap's the same
    <ul
      aria-hidden={hidden || undefined}
      className="flex h-24 shrink-0 items-center gap-16 px-8 md:h-32 md:gap-32 md:px-16"
    >
      {clients.map((client) => (
        // The real logos (white), trimmed to the mark and centred in the row. All loaded up front (a
        // few KB each): one that waited to come on screen would ride in blank
        <li key={client.key} style={sizeOf(client)} className="w-(--logo-phone) shrink-0 md:w-(--logo-md)">
          <Image
            src={client.logo}
            alt={hidden ? "" : client.name}
            width={client.width * 2}
            height={client.height * 2}
            unoptimized
            loading="eager"
            decoding="async"
            className="h-auto w-full"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Client logos in an endless row (as on zerrorstudios.com): it drifts left, runs faster the
 * faster the page scrolls, and turns round while scrolling up. It sits at the foot of every expertise
 * hero (ExpertiseHero), over the room floor, so it is no section of its own: a part of that one.
 *
 * The row is two copies of the logos; where it stands is a share of one copy's width (`lap`, 0–1),
 * wrapped — so it runs on for ever either way (a looping tween played backwards stops at its start,
 * which froze the row after a scroll up). One frame callback moves it, and only while the row is on
 * screen; the page's scroll only says how fast and which way.
 */
export default function ClientMarquee({ className }) {
  const rootRef = useRef(null);
  const trackRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const track = trackRef.current;
        let lap = 0;
        let pace = 1;
        let heading = 1;
        let direction = 1;
        let scrolledAt = -Infinity;

        const move = (_time, deltaTime) => {
          // A long gap (the tab was away) counts as one frame, not a leap
          const seconds = Math.min(deltaTime, 100) / 1000;
          const resting = performance.now() - scrolledAt > SCROLL.rest;
          if (resting) heading = direction;
          pace += (heading - pace) * (1 - Math.exp(-seconds / (resting ? SCROLL.calm : SCROLL.catchUp)));
          lap = gsap.utils.wrap(0, 1, lap + (pace * seconds) / BASE_SPEED);
          track.style.transform = `translate3d(${(-50 * lap).toFixed(4)}%, 0, 0)`;
        };

        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            direction = self.direction === 1 ? 1 : -1;
            heading = direction * (1 + Math.abs(self.getVelocity()) / SCROLL.boost);
            scrolledAt = performance.now();
          },
        });

        let running = false;
        const observer = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting === running) return;
          running = entry.isIntersecting;
          if (running) gsap.ticker.add(move);
          else gsap.ticker.remove(move);
        });
        observer.observe(rootRef.current);

        return () => {
          observer.disconnect();
          gsap.ticker.remove(move);
          track.style.transform = "";
        };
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
