"use client";

import { Link } from "next-view-transitions";
import { useEffect, useRef, useState } from "react";
import { useMenu } from "@/components/providers/MenuProvider";
import { siteConfig } from "@/config/site";
import { deckSlides } from "@/data/pitchDeck";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/utils/cn";
import { whenEntered } from "@/utils/entry";

/**
 * The stack, from md up: for every screen scrolled past it a card is `scale` smaller, lifted `lift`
 * of its own height — so its top edge shows over the card in front — and a step darker; `depth`
 * screens on it has gone into the page.
 */
const STACK = { depth: 3, scale: 0.1, lift: 0.08 };

/**
 * The overview, at the deck's end: the cards fly from the stack to their places on the grid, each
 * `stagger` seconds after the one before, and are lit again over the last `light` of the way.
 */
const FLIP = { duration: 0.9, stagger: 0.025, ease: "expo.inOut", light: 0.4 };

/** The story, on phones: a slide comes in from `shift` px to the side; a drag past `swipe` px turns it */
const STORY = { duration: 0.5, shift: 28, swipe: 40, ease: "expo.out" };

/** The first card arriving, and the rail and bars after it */
const INTRO = { duration: 1.4, rise: 8, scale: 0.94, ease: "expo.out", chrome: 0.6 };

/** The pill beside the pointer: how long it takes to catch up, and to come and go */
const PILL = { follow: 0.4, toggle: 0.3 };

/** Where the layout changes (md), who wants motion, and who has a pointer to follow */
const MEDIA = {
  stack: "(min-width: 48rem)",
  story: "(max-width: 47.99rem)",
  motion: "(prefers-reduced-motion: no-preference)",
};
const POINTER = "(min-width: 48rem) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

const LAST = deckSlides.length - 1;
const unit = gsap.utils.clamp(0, 1);
const inDeck = gsap.utils.clamp(0, LAST);
const mix = gsap.utils.interpolate;
const nameOf = (index) => `slide ${index + 1}: ${deckSlides[index].label}`;

/**
 * The pitch deck: its slides (PitchdeckSlide cards, passed in as children) and what moves them.
 *
 * From md up the slides are a stack on one screen. Each card sticks in the middle while the next
 * rides up over it, and the covered ones shrink, lift and darken into the page (STACK) — all worked
 * out from the scroll position alone, so a jump, a fling or a reload lands in the right state. The
 * rail on the right has a tick for each slide: the one in view is the longest, a tick grows under
 * the pointer, a click glides to its slide. At the very end of the scroll the stack flies apart into
 * an overview — every slide a thumbnail on a grid (FLIP); a thumbnail dims under the pointer and
 * opens its slide, and scrolling back up gathers the stack again. A pill follows the pointer over
 * whatever opens something (data-deck-cursor, its label).
 *
 * On phones the deck is a story: one card filling the screen, progress bars across the top; a tap
 * on the right half (or a swipe) turns to the next slide, on the left half to the one before.
 *
 * Either way ← / → step through the deck, and a project's reel plays only while its slide is the
 * one in view. With reduced motion the cards simply cover one another and nothing flies or plays.
 *
 * The page is dark throughout (data-dark-page) and ends on the deck itself: the footer steps aside
 * (data-no-footer).
 */
export default function PitchdeckDeck({ children }) {
  const rootRef = useRef(null);
  const activeRef = useRef(0);
  const goRef = useRef(() => {});
  const stepRef = useRef(() => {});
  const [active, setActive] = useState(0);
  const [overview, setOverview] = useState(false);
  const { open: menuOpen } = useMenu();

  useGSAP(
    () => {
      const root = rootRef.current;
      const all = (name) => gsap.utils.toArray(`[data-deck-${name}]`, root);
      const slides = all("slide");
      const cards = all("card");
      const shades = all("shade");
      const spots = all("spot");
      const board = root.querySelector("[data-deck-board]");

      const view = (index) => {
        if (activeRef.current === index) return;
        activeRef.current = index;
        setActive(index);
      };

      const mm = gsap.matchMedia();
      mm.add(MEDIA, (context) => {
        const { stack, motion } = context.conditions;
        let alive = true;

        // The first card arrives once the visitor is in (the loading screen's button), the chrome after it
        const arrive = (chrome) => {
          if (!motion) return;
          const intro = gsap
            .timeline({ paused: true })
            .from(slides[0], {
              autoAlpha: 0,
              yPercent: INTRO.rise,
              scale: INTRO.scale,
              duration: INTRO.duration,
              ease: INTRO.ease,
              clearProps: "transform",
            })
            .from(chrome, { autoAlpha: 0, duration: INTRO.chrome, clearProps: "opacity,visibility" }, "<50%");
          whenEntered().then(() => alive && intro.play());
        };

        // Phones: the story — the slides lie on one another and only the one in view shows
        if (!stack) {
          const show = (next, from = 0) => {
            gsap.killTweensOf(slides);
            slides.forEach((slide, index) => index !== next && gsap.set(slide, { autoAlpha: 0, x: 0 }));
            if (motion && from) {
              gsap.fromTo(
                slides[next],
                { autoAlpha: 0, x: from * STORY.shift },
                { autoAlpha: 1, x: 0, duration: STORY.duration, ease: STORY.ease },
              );
            } else {
              gsap.set(slides[next], { autoAlpha: 1, x: 0 });
            }
            view(next);
          };
          goRef.current = (index) => {
            const next = inDeck(index);
            if (next !== activeRef.current) show(next, Math.sign(next - activeRef.current));
          };
          stepRef.current = (by) => goRef.current(activeRef.current + by);

          // A drag sideways turns the slide; otherwise a tap does, by the half it lands on — unless it's on a link
          let downAt = null;
          let dragged = false;
          const onDown = (event) => {
            downAt = event.clientX;
            dragged = false;
          };
          const onUp = (event) => {
            if (downAt === null) return;
            const moved = event.clientX - downAt;
            downAt = null;
            if (Math.abs(moved) < STORY.swipe) return;
            dragged = true;
            goRef.current(activeRef.current + (moved < 0 ? 1 : -1));
          };
          const onClick = (event) => {
            if (dragged) {
              dragged = false;
              event.preventDefault();
              return;
            }
            if (event.target.closest("a, button")) return;
            const { left, width } = root.getBoundingClientRect();
            goRef.current(activeRef.current + (event.clientX < left + width / 2 ? -1 : 1));
          };
          root.addEventListener("pointerdown", onDown);
          root.addEventListener("pointerup", onUp);
          root.addEventListener("click", onClick);

          show(activeRef.current);
          arrive(root.querySelector("[data-deck-bars]"));

          return () => {
            alive = false;
            goRef.current = stepRef.current = () => {};
            root.removeEventListener("pointerdown", onDown);
            root.removeEventListener("pointerup", onUp);
            root.removeEventListener("click", onClick);
            gsap.killTweensOf(slides);
            gsap.set(slides, { clearProps: "all" });
          };
        }

        // The stack. Measured on every refresh: the deck's top, a screen, a card's height, where the
        // scroll ends, and each card's place on the overview's grid — as a move from the screen's
        // middle and a scale
        let top = 0;
        let screen = 1;
        let tall = 1;
        let end = 1;
        let places = cards.map(() => ({ x: 0, y: 0, scale: 1 }));
        // Each card's way from the stack (0) to its place on the grid (1)
        const flown = cards.map(() => ({ way: 0 }));
        let gathered = false;
        let flight;

        const measure = () => {
          top = root.getBoundingClientRect().top + window.scrollY;
          screen = slides[0].offsetHeight;
          end = Math.max(1, Math.min(root.offsetHeight - screen, ScrollTrigger.maxScroll(window) - top));
          tall = cards[0].offsetHeight;
          const width = cards[0].offsetWidth;
          const frame = board.getBoundingClientRect();
          places = spots.map((spot) => {
            const box = spot.getBoundingClientRect();
            return {
              x: box.left + box.width / 2 - (frame.left + frame.width / 2),
              y: box.top + box.height / 2 - (frame.top + frame.height / 2),
              scale: box.width / width,
            };
          });
        };

        const draw = () => {
          const at = gsap.utils.clamp(0, end, window.scrollY - top);
          const position = at / screen;

          cards.forEach((card, index) => {
            // How many screens have gone by since this card took the middle
            const depth = gsap.utils.clamp(0, STACK.depth, position - index);
            const { way } = flown[index];
            const place = places[index];
            const scale = motion ? 1 - depth * STACK.scale : 1;
            const lift = motion ? -depth * STACK.lift * tall : 0;
            const dark = motion ? depth / STACK.depth : Math.floor(unit(depth));
            const shade = dark * (1 - unit((way - 1 + FLIP.light) / FLIP.light));

            gsap.set(card, {
              x: way * place.x,
              y: mix(lift, place.y, way),
              scale: mix(scale, place.scale, way),
              visibility: shade > 0.999 ? "hidden" : "visible",
            });
            gsap.set(shades[index], { opacity: shade });
          });

          view(inDeck(Math.round(position)));

          // The very end of the scroll: the overview
          const atEnd = at >= end - 1;
          if (atEnd !== gathered) gather(atEnd);
        };

        const gather = (on) => {
          gathered = on;
          setOverview(on);
          // On the grid a card is a picture of its slide: what's on it is out of reach
          slides.forEach((slide) => (slide.inert = on));
          flight?.kill();
          if (!motion) {
            flown.forEach((card) => (card.way = on ? 1 : 0));
            draw();
            return;
          }
          flight = gsap
            .timeline({ onUpdate: draw })
            .to(flown, { way: on ? 1 : 0, duration: FLIP.duration, ease: FLIP.ease, stagger: on ? FLIP.stagger : 0 });
        };

        const scrollTo = (to) => {
          // force: also while the menu has Lenis stopped
          if (window.lenis) window.lenis.scrollTo(to, { force: true });
          else window.scrollTo({ top: to, behavior: motion ? "smooth" : "auto" });
        };
        goRef.current = (index) => scrollTo(top + inDeck(index) * screen);
        // A step past the last slide opens the overview; a step back from it returns to that slide
        stepRef.current = (by) => {
          const next = (gathered ? LAST + 1 : activeRef.current) + by;
          if (next > LAST) scrollTo(top + end);
          else goRef.current(next);
        };

        ScrollTrigger.create({
          trigger: root,
          start: "top top",
          end: "bottom bottom",
          onUpdate: draw,
          onRefresh: () => {
            measure();
            draw();
          },
        });
        measure();
        draw();
        arrive(root.querySelector("[data-deck-rail]"));

        return () => {
          alive = false;
          goRef.current = stepRef.current = () => {};
          flight?.kill();
          setOverview(false);
          slides.forEach((slide) => (slide.inert = false));
          gsap.set([...slides, ...cards, ...shades], { clearProps: "all" });
        };
      });

      // The pill: beside the pointer while it's over something marked data-deck-cursor, saying what it opens
      mm.add(POINTER, () => {
        const pill = root.querySelector("[data-deck-pill]");
        const label = pill.firstElementChild;
        const toX = gsap.quickTo(pill, "x", { duration: PILL.follow, ease: "power3" });
        const toY = gsap.quickTo(pill, "y", { duration: PILL.follow, ease: "power3" });
        let at = null;
        let over = null;

        const point = (target) => {
          const next = target?.closest?.("[data-deck-cursor]") ?? null;
          if (next === over) return;
          over = next;
          if (next) label.textContent = next.dataset.deckCursor;
          gsap.to(pill, {
            autoAlpha: next ? 1 : 0,
            scale: next ? 1 : 0.8,
            duration: PILL.toggle,
            ease: "power2.out",
            overwrite: "auto",
          });
        };
        const onMove = (event) => {
          // Its first move: straight to the pointer, not across the screen to it
          if (!at) gsap.set(pill, { x: event.clientX, y: event.clientY });
          at = { x: event.clientX, y: event.clientY };
          toX(at.x);
          toY(at.y);
          point(event.target);
        };
        // The page can move under a pointer that doesn't
        const onScroll = () => at && point(document.elementFromPoint(at.x, at.y));
        const onLeave = () => point(null);

        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
        window.addEventListener("scroll", onScroll, { passive: true });

        return () => {
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerleave", onLeave);
          window.removeEventListener("scroll", onScroll);
          gsap.killTweensOf(pill);
          gsap.set(pill, { clearProps: "all" });
        };
      });
    },
    { scope: rootRef },
  );

  // A project's reel plays while its slide is the one in view — not at all with reduced motion
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rootRef.current.querySelectorAll("[data-deck-slide]").forEach((slide, index) => {
      const reel = slide.querySelector("video");
      if (!reel) return;
      if (index === active && !still) reel.play().catch(() => {});
      else reel.pause();
    });
  }, [active]);

  // ← / → step through the deck — not while typing, nor with the menu open
  useEffect(() => {
    const onKeyDown = (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step || menuOpen || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
      event.preventDefault();
      stepRef.current(step);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <div
      ref={rootRef}
      data-dark-page
      data-no-footer
      className="relative h-screen touch-pan-y overflow-hidden bg-ink text-paper md:h-auto md:touch-auto md:overflow-visible"
    >
      {children}

      {/* From md up: a little more scroll after the last slide has arrived, at whose end the overview opens */}
      <div aria-hidden="true" className="hidden h-deck-tail md:block" />

      {/* Phones: the story's progress — a bar for each slide, filled up to the one in view */}
      <nav aria-label="Slides" data-deck-bars className="absolute inset-x-gutter top-header h-deck-bars md:hidden">
        <ol className="flex h-full gap-0.5">
          {deckSlides.map((slide, index) => (
            <li key={slide.id} className="grow">
              <button
                type="button"
                aria-label={`Go to ${nameOf(index)}`}
                aria-current={index === active ? "step" : undefined}
                onClick={() => goRef.current(index)}
                className="flex size-full items-center"
              >
                <span className="relative h-0.75 w-full overflow-hidden rounded-full bg-paper/20">
                  <span
                    className={cn(
                      "absolute inset-0 origin-left rounded-full bg-paper transition-transform duration-500 ease-out-expo",
                      index <= active ? "scale-x-100" : "scale-x-0",
                    )}
                  />
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* From md up: the rail — a tick for each slide, the one in view the longest; gone on the overview */}
      <nav
        aria-label="Slides"
        data-deck-rail
        className={cn(
          "fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 transition-opacity duration-300 md:block lg:right-gutter",
          overview && "pointer-events-none opacity-0",
        )}
      >
        <ol className="flex flex-col">
          {deckSlides.map((slide, index) => (
            <li key={slide.id} className="leading-none">
              <button
                type="button"
                aria-label={`Go to ${nameOf(index)}`}
                aria-current={index === active ? "step" : undefined}
                tabIndex={overview ? -1 : 0}
                onClick={() => goRef.current(index)}
                className="group/tick flex w-7 items-center py-1.25 transition-[padding] duration-300 hover:py-2.5 focus-visible:py-2.5 aria-[current]:pointer-events-none"
              >
                <span className="h-px w-full scale-x-70 bg-paper opacity-40 transition-[opacity,scale] duration-300 group-hover/tick:scale-x-100 group-hover/tick:opacity-100 group-focus-visible/tick:scale-x-100 group-focus-visible/tick:opacity-100 group-aria-[current]/tick:scale-x-120 group-aria-[current]/tick:opacity-100" />
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* From md up: the overview, on the deck's last screen — a place on the grid for every card to
          fly to, which then takes the pointer for it, and the way out underneath */}
      <div
        data-deck-board
        className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-screen items-center justify-center pb-32 md:flex"
      >
        <ol className="grid w-deck-grid grid-cols-4">
          {deckSlides.map((slide, index) => (
            <li key={slide.id} className="p-1.5">
              <button
                type="button"
                data-deck-spot
                data-deck-cursor="Open slide"
                aria-label={`Open ${nameOf(index)}`}
                tabIndex={overview ? 0 : -1}
                onClick={() => goRef.current(index)}
                className={cn(
                  "block aspect-video w-full rounded-sm bg-ink opacity-0 transition-opacity duration-300 hover:opacity-60 focus-visible:opacity-60",
                  overview && "pointer-events-auto",
                )}
              />
            </li>
          ))}
        </ol>

        <p
          className={cn(
            "absolute bottom-10 flex gap-8 font-mono text-label opacity-0 transition-opacity duration-300",
            overview && "pointer-events-auto opacity-100",
          )}
        >
          <Link
            href="/"
            tabIndex={overview ? 0 : -1}
            className="opacity-50 transition-opacity duration-300 hover:opacity-100"
          >
            Back to website
          </Link>
          {siteConfig.pitchDeckPdf && (
            <a
              href={siteConfig.pitchDeckPdf}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={overview ? 0 : -1}
              className="opacity-50 transition-opacity duration-300 hover:opacity-100"
            >
              Download PDF
            </a>
          )}
        </p>
      </div>

      {/* The pill beside the pointer */}
      <span
        data-deck-pill
        aria-hidden="true"
        className="pointer-events-none invisible fixed top-0 left-0 z-40 hidden opacity-0 md:block"
      >
        <span className="mt-3 ml-3 block rounded-md bg-ink px-2.5 py-1.5 font-mono text-label whitespace-nowrap text-paper ring-1 ring-paper/15" />
      </span>
    </div>
  );
}
