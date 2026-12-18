"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { testimonials } from "@/data/testimonials";
import { gsap, SplitText, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";
import { prefersReducedMotion } from "@/utils/motion";

/** The client logos are 288-unit squares with the mark in a band 60 tall, 114 down: h-logo shows that band */
const LOGO = { square: 288, top: 114, band: 60 };

/**
 * Prev / Next: blue under the pointer, with an underline that draws in from the left and, on the
 * way out, slides off to the right
 */
const STEP_BUTTON =
  "relative uppercase transition-colors duration-300 hover:text-brand focus-visible:text-brand after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-500 after:ease-out-expo hover:after:origin-left hover:after:scale-x-100 focus-visible:after:origin-left focus-visible:after:scale-x-100";

/** How long each testimonial stays before the next steps in on its own (ms) */
const AUTOPLAY = 3000;

/** "First Last" → "FL" */
const initials = (name) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("");

/** "+85%" → "+", 85, "%" — so the number can count up between them */
function splitStat(value) {
  const [, prefix, number, suffix] = value.match(/^(\D*)([\d.]+)(.*)$/);
  return { prefix, suffix, number: Number(number), decimals: number.split(".")[1]?.length ?? 0 };
}

/** The client's logo in black, its band h-logo tall and its mark flush left — or the company's name without one */
function ClientLogo({ testimonial }) {
  const { logo, company } = testimonial;
  if (!logo) return <p className="h6 uppercase">{company}</p>;

  // A length in the logo's own units, at the scale that makes its band h-logo tall
  const units = (value) => `calc(var(--spacing-logo) * ${value / LOGO.band})`;
  return (
    <span className="relative block h-logo overflow-hidden" style={{ width: units(logo.width) }}>
      <Image
        src={logo.src}
        alt={company}
        width={LOGO.square}
        height={LOGO.square}
        unoptimized
        className="absolute max-w-none brightness-0"
        style={{ width: units(LOGO.square), height: "auto", left: units(-logo.x), top: units(-LOGO.top) }}
      />
    </span>
  );
}

/**
 * What clients say, on every expertise page — only once there's a client-approved quote in
 * src/data/testimonials.js: till then the section isn't there at all (no gap, nothing to scroll
 * past), and it appears by itself when the first one is added.
 */
export default function Testimonials({ first }) {
  if (!testimonials.length) return null;
  return <TestimonialCarousel first={first} />;
}

/**
 * A white section with one testimonial at a time — the pixel quote mark and, when the client has
 * approved one, the figure the work brought on the left, the client's logo under them; the quote on
 * the right, over who said it and Prev | Next. Stepping on, the current one lifts away and the next
 * one's lines rise in (from above going back), its figure counts up and the quote mark types itself
 * in, a column of pixels at a time. Every quote sits in the same spot, so the section keeps the
 * height of the longest. It rises in with the page's other reveals as it scrolls into view
 * (data-reveal). While on screen it steps on by itself every AUTOPLAY, holding while the mouse is
 * over the section or focus is inside it; Prev / Next restart the wait. With reduced motion,
 * testimonials simply swap and never on their own; with only one there's nothing to step to, so no
 * Prev | Next. Each page opens on `first` (a company) — the one its work speaks to most — or else on
 * the first there is.
 */
function TestimonialCarousel({ first }) {
  const sectionRef = useRef(null);
  const scopeRef = useRef(null);
  const countRef = useRef(null);
  // The last step taken: 1 on, -1 back; 0 before any, when the page's reveal brings the first one in
  const step = useRef(0);
  const leaving = useRef(false);
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      testimonials.findIndex((testimonial) => testimonial.company === first),
    ),
  );
  const current = testimonials[index];
  const many = testimonials.length > 1;

  // The new testimonial comes in
  const { contextSafe } = useGSAP(
    () => {
      const from = step.current;
      if (!from) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        SplitText.create("[data-quote-current]", {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.lines, { yPercent: 105 * from, duration: 1, stagger: 0.07, ease: "expo.out" }),
        });
        gsap.from("[data-swap]", {
          autoAlpha: 0,
          y: `${0.75 * from}rem`,
          duration: 0.8,
          stagger: 0.05,
          delay: 0.1,
          ease: "expo.out",
        });
        gsap.fromTo(
          "[data-quote-mark]",
          { clipPath: "inset(0% 100% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "steps(9)" },
        );

        // Its figure, if it has one, written into the text node React keeps, so its next render still lands
        if (!current.stat) return;
        const stat = splitStat(current.stat.value);
        const text = countRef.current.firstChild;
        const counter = { value: 0 };
        gsap.to(counter, {
          value: stat.number,
          duration: 1.2,
          ease: "power3.out",
          onUpdate: () => {
            text.nodeValue = `${stat.prefix}${counter.value.toFixed(stat.decimals)}${stat.suffix}`;
          },
        });
      });
    },
    { scope: scopeRef, dependencies: [index], revertOnUpdate: true },
  );

  // The current one lifts away (down, going back) before the next comes in
  const go = (move) => {
    if (leaving.current) return;
    const next = (index + move + testimonials.length) % testimonials.length;
    step.current = move;

    if (prefersReducedMotion()) {
      setIndex(next);
      return;
    }
    leaving.current = true;
    // In the hook's context, so the next testimonial's entrance reverts it
    contextSafe(() => {
      gsap.to(scopeRef.current.querySelectorAll("[data-quote-current], [data-swap], [data-quote-mark]"), {
        autoAlpha: 0,
        y: `${-0.75 * move}rem`,
        duration: 0.35,
        stagger: 0.02,
        ease: "power2.in",
        onComplete: () => {
          leaving.current = false;
          setIndex(next);
        },
      });
    })();
  };

  // Autoplay: on only while the section is on screen, held while hovered or keyboard-focused within
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const goRef = useRef(go);
  useEffect(() => {
    goRef.current = go;
  });

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  // A fresh wait for every testimonial, so a click on Prev / Next restarts it too
  useEffect(() => {
    if (!many || !inView || hovered || focused || prefersReducedMotion()) return;
    const timer = setTimeout(() => goRef.current(1), AUTOPLAY);
    return () => clearTimeout(timer);
  }, [many, index, inView, hovered, focused]);

  // Touch has no hover: a tap mustn't leave autoplay held
  const hover = (value) => (event) => event.pointerType !== "touch" && setHovered(value);

  return (
    <section
      ref={sectionRef}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      onFocus={(event) => event.target.matches(":focus-visible") && setFocused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(false)}
      className="bg-paper py-section text-ink md:pt-stack"
    >
      <div className="container">
        <h2 className="flex items-center gap-3 secondary-font text-caption" data-reveal="fade">
          <span aria-hidden="true" className="size-2 shrink-0 bg-brand" />
          What clients say
        </h2>

        {/*
         * Phones: the quote mark, the quote, who said it, then the figure and the logo side by side.
         * From md up: two halves — the mark, the figure and the logo down the left; the quote and
         * who said it down the right, the logo level with them.
         */}
        <div
          ref={scopeRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Testimonials"
          data-reveal="stagger"
          className="mt-stack grid grid-cols-2 gap-x-grid gap-y-stack md:mt-section md:gap-x-0"
        >
          <div className="col-span-2 md:col-span-1 md:col-start-1 md:row-start-1">
            <Image
              data-quote-mark
              src="/icons/quote_mark_pixel.svg"
              alt=""
              width={63}
              height={42}
              unoptimized
              className="h-auto w-12 md:w-16"
            />
          </div>

          {/*
           * Every quote in the same spot, only the current one shown: the cell keeps the longest's
           * height. From md up, capped at max-w-xl — the measure the design's lines break at.
           */}
          <div aria-live="polite" className="col-span-2 grid md:col-span-1 md:col-start-2 md:row-span-2 md:row-start-1">
            {testimonials.map((testimonial, i) => (
              <blockquote
                key={testimonial.name}
                aria-hidden={i !== index || undefined}
                className={cn(
                  "h5 col-start-1 row-start-1 leading-tight md:max-w-xl md:text-h4",
                  i !== index && "invisible",
                )}
              >
                <p data-quote-current={i === index ? "" : undefined}>{testimonial.quote}</p>
              </blockquote>
            ))}
          </div>

          {/* Who said it, under a rule, and the way to the others */}
          <div className="relative col-span-2 flex gap-4 border-t border-ink/30 pt-5 md:col-span-1 md:col-start-2 md:row-start-3 md:mt-grid md:gap-6 md:pt-6">
            <span
              data-swap
              aria-hidden="true"
              className="center size-12 shrink-0 rounded-full border border-ink/30 text-caption md:size-16 md:text-body"
            >
              {current.initials ?? initials(current.name)}
            </span>
            {/* The name, and just under it the role alone (the user, 2026-12-17: no "at company" — the logo says it) */}
            <div data-swap className="flex min-w-0 flex-col justify-center">
              <p className="text-body tracking-wide uppercase">{current.name}</p>
              <p className="mt-0.5 text-caption text-muted">{current.role}</p>
            </div>
            {/* Buttons don't inherit text-transform: each takes uppercase itself. On phones level with
                the name, off the designation's line, so that has the row's width */}
            {many && (
              <div className="ml-auto flex items-center gap-2 self-center text-label max-md:absolute max-md:top-5 max-md:right-0">
                <button type="button" onClick={() => go(-1)} className={STEP_BUTTON}>
                  Prev<span className="sr-only"> testimonial</span>
                </button>
                <span aria-hidden="true">|</span>
                <button type="button" onClick={() => go(1)} className={STEP_BUTTON}>
                  Next<span className="sr-only"> testimonial</span>
                </button>
              </div>
            )}
          </div>

          {/* The figure, only where the client has approved one — otherwise the cell stays empty */}
          <div className="md:col-start-1 md:row-start-2">
            {current.stat && (
              <div data-swap>
                <p className="h5">
                  <span ref={countRef}>{current.stat.value}</span>
                </p>
                <p className="mt-1.5 text-label">{current.stat.label}</p>
              </div>
            )}
          </div>

          {/* The logo, level with who said it */}
          <div className="flex items-center justify-end md:col-start-1 md:row-start-3 md:h-16 md:justify-start md:self-end">
            <div data-swap>
              <ClientLogo testimonial={current} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
