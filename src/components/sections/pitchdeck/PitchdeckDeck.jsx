"use client";

import { useEffect, useRef, useState } from "react";
import { useMenu } from "@/components/providers/MenuProvider";
import PitchdeckDial, { DIAL } from "@/components/sections/pitchdeck/PitchdeckDial";
import RiseText from "@/components/ui/RiseText";
import { deckSlides } from "@/data/pitchDeck";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";

/**
 * The stack, from md up: a card under the next ones is set back a step for each over it — `scale`
 * smaller and `lift` rem higher a step, so the edges of the last two show above the card in view —
 * and darkened by `shade` a step; under `depth` of them it's gone.
 */
const STACK = { depth: 3, scale: 0.035, lift: 0.75, shade: 0.3 };

/** A slide's text comes in once this much of it is up (from md: of its ride over the last; phones: down the screen) and resets once it's back below */
const ENTER = { stack: 0.45, phone: "top 78%" };

/** The text coming in: a heading's lines out of their masks (as the site's heading effect), a block rising */
const RISE = { yPercent: 110, duration: 1.2, stagger: 0.1, ease: "expo.out" };
const FADE = { opacity: 0, y: 32, duration: 1.1, stagger: 0.08, ease: "expo.out", delay: 0.1 };

/** Where the layout changes (md) and who wants motion: one of the first two always holds */
const MEDIA = {
  stack: "(min-width: 48rem)",
  column: "(max-width: 47.99rem)",
  motion: "(prefers-reduced-motion: no-preference)",
};

const unit = gsap.utils.clamp(0, 1);
const twoDigits = (number) => String(number).padStart(2, "0");

/**
 * Sets up each slide's entrance (data-deck-rise, data-deck-fade — PitchdeckSlide.jsx) and returns
 * `show(index, on)`: play slide `index`'s, or put it back to wait for the next time it comes up.
 */
function createEntrances(slides) {
  const shown = slides.map(() => false);
  const parts = slides.map(() => []);

  slides.forEach((slide, index) => {
    slide.querySelectorAll("[data-deck-rise]").forEach((heading) => {
      const part = { tween: null };
      parts[index].push(part);
      // Split once the fonts are in and again whenever its lines break differently (keeping its place)
      SplitText.create(heading, {
        type: "lines",
        mask: "lines",
        autoSplit: true,
        onSplit(self) {
          // A little bleed so descenders (g, y, p) aren't cropped by the masks
          self.masks.forEach((mask) => Object.assign(mask.style, { paddingBottom: "0.1em", marginBottom: "-0.1em" }));
          heading.setAttribute("data-animated", "");
          part.tween = gsap.from(self.lines, { ...RISE, paused: !shown[index] });
          return part.tween;
        },
      });
    });

    slide.querySelectorAll("[data-deck-fade]").forEach((block) => {
      // One after another: its children — or only what's marked data-deck-fade-item inside it
      const items = block.querySelectorAll("[data-deck-fade-item]");
      const targets = block.dataset.deckFade !== "stagger" ? block : items.length ? items : block.children;
      parts[index].push({ tween: gsap.from(targets, { ...FADE, paused: true }) });
      block.setAttribute("data-animated", "");
    });
  });

  return (index, on) => {
    if (shown[index] === on) return;
    shown[index] = on;
    parts[index].forEach(({ tween }) => (on ? tween?.restart(true) : tween?.pause(0)));
  };
}

/**
 * The pitch deck: its slides (PitchdeckSlide, passed in as children) and what moves them.
 *
 * From md up the slides are a stack of cards on one screen. Each sticks at the top while the next
 * rides up over it; here the covered cards are set back (STACK), a slide longer than its card is
 * moved up inside it as the scroll runs on through the space made for it, and the dial on the right
 * (PitchdeckDial) turns to the slide in view. All of it is worked out from the scroll position alone
 * — each slide's ride is measured from its mark, which doesn't stick — so a jump, a fling or a
 * reload halfway down lands in the right state. On phones the deck is a column of cards.
 *
 * Either way a slide's text comes in as it arrives; the foot's line names the slide in view; and
 * ← / → step through the deck. With reduced motion the cards simply cover one another.
 *
 * The page is dark throughout (data-dark-page) and ends on the closing slide: the footer steps
 * aside (data-no-footer).
 */
export default function PitchdeckDeck({ children }) {
  const rootRef = useRef(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const { open: menuOpen } = useMenu();

  useGSAP(
    () => {
      const root = rootRef.current;
      const all = (name) => gsap.utils.toArray(`[data-deck-${name}]`, root);
      const marks = all("marker");
      const slides = all("slide");
      const cards = all("card");
      const contents = all("content");
      const shades = all("shade");
      const spacers = all("spacer");
      const wheel = root.querySelector("[data-deck-wheel]");
      const ticks = gsap.utils.toArray("li", wheel);

      const view = (index) => {
        if (activeRef.current === index) return;
        activeRef.current = index;
        setActive(index);
      };

      const mm = gsap.matchMedia();
      mm.add(MEDIA, (context) => {
        const { stack, motion } = context.conditions;
        const show = motion ? createEntrances(slides) : () => {};

        // Phones: a column — a slide is in view while it crosses the middle of the screen
        if (!stack) {
          slides.forEach((slide, index) => {
            ScrollTrigger.create({
              trigger: slide,
              start: "top center",
              end: "bottom center",
              onToggle: (self) => self.isActive && view(index),
            });
            ScrollTrigger.create({
              trigger: slide,
              start: ENTER.phone,
              onEnter: () => show(index, true),
              onLeaveBack: () => show(index, false),
            });
          });
          show(0, true);
          return undefined;
        }

        // The stack. Measured on every refresh: the deck's top, a screen, each mark's place down the
        // deck, how far each slide's content runs past its card, and a rem
        let top = 0;
        let screen = 0;
        let rem = 16;
        let tops = [];
        let overs = [];
        const drawn = cards.map(() => ({ depth: -1, shift: -1 }));
        let turned = -1;

        // Before ScrollTrigger measures: the space after each slide, as tall as its content runs over
        const makeRoom = () => {
          overs = contents.map((content, index) => Math.max(0, content.offsetHeight - cards[index].clientHeight));
          spacers.forEach((spacer, index) => (spacer.style.height = `${overs[index]}px`));
        };

        const measure = () => {
          top = root.getBoundingClientRect().top + window.scrollY;
          screen = slides[0].offsetHeight;
          rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
          tops = marks.map((mark) => mark.offsetTop);
        };

        const draw = () => {
          const at = window.scrollY - top;
          // How far each slide has ridden up over the one before: 0 below the screen, 1 in place
          const up = tops.map((markTop, index) => (index === 0 ? 1 : unit((at - markTop + screen) / screen)));
          const position = up.reduce((sum, ride) => sum + ride, -1);

          cards.forEach((card, index) => {
            const state = drawn[index];

            const shift = gsap.utils.clamp(0, overs[index], at - tops[index]);
            if (shift !== state.shift) {
              state.shift = shift;
              gsap.set(contents[index], { y: -shift });
            }

            // The cards over this one — only the next few can matter
            let depth = 0;
            for (let over = 1; over <= STACK.depth; over++) depth += up[index + over] ?? 0;
            if (depth !== state.depth) {
              state.depth = depth;
              if (motion) {
                gsap.set(card, {
                  scale: 1 - depth * STACK.scale,
                  y: -depth * STACK.lift * rem,
                  autoAlpha: unit(STACK.depth - depth),
                });
                gsap.set(shades[index], { opacity: Math.min(depth, STACK.depth - 1) * STACK.shade });
              } else {
                // Covered whole by the next: out of the way
                gsap.set(card, { autoAlpha: up[index + 1] === 1 ? 0 : 1 });
              }
            }

            if (up[index] >= ENTER.stack) show(index, true);
            else if (up[index] === 0) show(index, false);
          });

          if (position !== turned) {
            turned = position;
            gsap.set(wheel, { rotation: position * DIAL.step });
            ticks.forEach((tick, index) =>
              tick.style.setProperty("--near", Math.max(0, 1 - Math.abs(index - position)).toFixed(3)),
            );
            view(Math.round(position));
          }
        };

        makeRoom();
        ScrollTrigger.addEventListener("refreshInit", makeRoom);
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

        // Late fonts or pictures change how much a slide holds: measure again
        let settle = 0;
        const watcher = new ResizeObserver(() => {
          clearTimeout(settle);
          settle = setTimeout(() => ScrollTrigger.refresh(), 200);
        });
        contents.forEach((content) => watcher.observe(content));

        return () => {
          clearTimeout(settle);
          watcher.disconnect();
          ScrollTrigger.removeEventListener("refreshInit", makeRoom);
          gsap.set([...cards, ...contents, ...shades, wheel], { clearProps: "all" });
          spacers.forEach((spacer) => (spacer.style.height = ""));
          ticks.forEach((tick, index) => tick.style.setProperty("--near", index === activeRef.current ? 1 : 0));
        };
      });
    },
    { scope: rootRef },
  );

  // ← / → step through the deck — not while typing, nor with the menu open
  useEffect(() => {
    const onKeyDown = (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step || menuOpen || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;

      const next = deckSlides[activeRef.current + step];
      const mark = next && document.getElementById(next.id);
      if (!mark) return;
      event.preventDefault();
      if (window.lenis) window.lenis.scrollTo(mark);
      else mark.scrollIntoView({ behavior: "smooth" });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <div
      ref={rootRef}
      data-dark-page
      data-no-footer
      className="relative bg-void pt-header pb-deck-foot text-paper md:py-0"
    >
      {children}

      <PitchdeckDial active={active} />

      {/* The foot's line: which slide this is. On phones the cards pass under it, so it stands on a shade */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex h-deck-foot items-center gap-4 bg-linear-to-t from-void from-50% to-transparent px-gutter text-label md:bg-none">
        <p className="tabular-nums">
          <span className="sr-only">Slide </span>
          {twoDigits(active + 1)}
          <span className="text-paper/40"> / {twoDigits(deckSlides.length)}</span>
        </p>
        <span aria-hidden="true" className="h-px w-8 bg-paper/30" />
        <RiseText text={deckSlides[active].label} className="block" />
        <p aria-hidden="true" className="ml-6 hidden text-paper/40 md:block">
          Scroll, or press ← →
        </p>
      </div>
    </div>
  );
}
