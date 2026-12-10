"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import JoinForm from "@/components/sections/about/JoinForm";
import Eyebrow from "@/components/ui/Eyebrow";

/**
 * Its world is made this far ahead of it coming on screen — from about the walk's lake on, its
 * dearer steps on the moments the reader rests (closing-world.js BUILD), so it's live on arrival
 * rather than finishing as the call cuts in (three.js is already in for the walk by then)
 */
const AHEAD = "600% 0px";

/**
 * Join us (About chapter 07): the Home call's planet, live (src/lib/webgl/closing-world.js) — its
 * still only where that can't run — and the page's one primary button. It simply scrolls up after
 * the team: About's one cut is the walk's into the team (the user, 2026-12-10).
 */
export default function AboutJoin() {
  const sectionRef = useRef(null);
  const hostRef = useRef(null);

  useEffect(() => {
    let world = null;
    let cancelled = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        import("@/lib/webgl/closing-world")
          .then(({ createClosingWorld }) => {
            if (cancelled) return;
            world = createClosingWorld(hostRef.current, { surface: sectionRef.current });
          })
          .catch((error) => console.warn("The call's world could not load:", error));
      },
      { rootMargin: AHEAD },
    );
    observer.observe(sectionRef.current);
    return () => {
      cancelled = true;
      observer.disconnect();
      world?.dispose();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="join-title"
      className="relative isolate flex min-h-svh items-center overflow-hidden bg-void text-paper"
    >
      {/* Its still on the night's black: what shows till the live planet's in */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-void">
        <Image src="/images/about/join-planet.jpg" alt="" fill sizes="100vw" className="object-cover object-bottom" />
      </div>
      {/* The live planet, over its still */}
      <div ref={hostRef} aria-hidden="true" className="absolute inset-0 -z-10" />
      <div className="container flex flex-col items-center gap-6 py-section text-center md:-mt-section">
        <Eyebrow data-reveal="fade">Join us</Eyebrow>
        <h2 id="join-title" className="text-h2 leading-tight md:text-h1" data-heading-effect>
          Become a
          <br />
          Zerrorian
        </h2>
        <div className="mt-6" data-reveal="fade">
          <JoinForm />
        </div>
      </div>
    </section>
  );
}
