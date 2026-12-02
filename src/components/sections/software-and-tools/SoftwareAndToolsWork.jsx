"use client";

import Image from "next/image";
import { useRef } from "react";
import { caseStudies } from "@/data/caseStudies";
import { gsap, useGSAP } from "@/lib/gsap";

function CaseStudy({ study, number }) {
  return (
    <article className="flex flex-col gap-stack border border-line p-grid md:w-[70vw] md:shrink-0">
      {/* Number and title on the left, the summary on the right */}
      <div className="flex flex-col gap-grid md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <span
            aria-hidden="true"
            className="mt-1.5 center size-6 shrink-0 rounded-full border border-current text-label text-muted"
          >
            {number}
          </span>
          <h3 className="h4 max-w-2xs secondary-font">{study.title}</h3>
        </div>
        <p className="text-caption text-muted md:max-w-2xs">{study.summary}</p>
      </div>

      {/* The cover down in the left corner, the figures in the right */}
      <div className="flex flex-col gap-stack md:min-h-0 md:flex-1 md:flex-row md:items-end md:justify-between">
        <div className="relative aspect-3/4 md:aspect-auto md:h-full md:w-3/8 md:shrink-0">
          <Image
            src={study.image}
            alt={study.alt}
            fill
            sizes="(min-width: 48rem) 27vw, 100vw"
            className="object-cover md:object-contain md:object-left-bottom"
          />
        </div>
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {study.stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-label text-muted">{stat.label}</dt>
              <dd className="h4 secondary-font">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}

/**
 * Selected work: a white, full-screen section. From md up it holds the screen while scrolling
 * carries the row (the intro, then a bordered panel per case study) right to left; with reduced
 * motion the row scrolls sideways instead. On phones everything stacks.
 */
export default function SoftwareAndToolsWork() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 48rem) and (prefers-reduced-motion: no-preference)", () => {
        const track = trackRef.current;
        const distance = () => track.scrollWidth - window.innerWidth;

        gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
      });
    },
    { scope: sectionRef },
  );

  return (
    <section ref={sectionRef} className="bg-paper py-section text-ink md:h-svh md:py-header">
      <div className="md:h-full md:motion-safe:overflow-hidden md:motion-reduce:overflow-x-auto">
        <div ref={trackRef} className="flex flex-col gap-stack md:h-full md:w-max md:flex-row md:gap-0 md:pr-gutter">
          {/* Intro: the heading up top, the line about it down at the bottom */}
          <div className="flex flex-col gap-grid padding md:w-[30vw] md:shrink-0 md:justify-between">
            <h2 className="h4 w-min secondary-font" data-heading-effect>
              Selected work
            </h2>
            <p className="flex max-w-xs gap-4 text-caption text-muted">
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 bg-brand" />
              Off-the-shelf tools are fine, until your business stops being off-the-shelf.
            </p>
          </div>

          <div className="mx-gutter flex flex-col gap-grid md:mx-0 md:flex-row">
            {caseStudies.map((study, index) => (
              <CaseStudy key={study.title} study={study} number={index + 1} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
