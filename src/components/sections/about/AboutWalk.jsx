"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Eyebrow from "@/components/ui/Eyebrow";
import ScrambleText from "@/components/ui/ScrambleText";
import { siteConfig } from "@/config/site";
import { walkStills, walkStops, walkValues } from "@/data/aboutWalk";
import { siteSound } from "@/lib/audio/site-sound";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";
import { whenEntered } from "@/utils/entry";
import { cn } from "@/utils/cn";
import { useAboutWorld } from "./AboutStage";

/**
 * Where a stop's words sit from md up (`place`) — each in the calm part of its frame, never over the
 * objects — and how wide its paragraph runs there
 */
const PLACES = {
  "bottom-right": { box: "md:right-gutter md:bottom-14 md:items-end md:text-right", measure: "md:max-w-4xl" },
  "top-left": { box: "md:top-24 md:left-gutter", measure: "md:max-w-2xl" },
  "top-right": { box: "md:top-24 md:right-gutter", measure: "md:max-w-xs" },
  "middle-left": { box: "md:top-1/2 md:left-gutter md:-translate-y-1/2", measure: "md:max-w-md" },
};

/**
 * …and on phones (`phone`), where the middle of the frame is the objects': up under the header, or
 * split — the heading up there (`split`; `split-low` a little lower, under the sign that fills the
 * top of the frame at the table), its paragraph at the foot of the screen over a soft shade (the
 * words' layer is the screen's small height, so the foot clears the address bar and the sound toggle)
 */
const PHONE = {
  top: "max-md:inset-x-gutter max-md:top-page",
  split: "max-md:inset-x-gutter max-md:top-page max-md:bottom-16",
  "split-low": "max-md:inset-x-gutter max-md:top-48 max-md:bottom-16",
};
const isSplit = (phone) => phone.startsWith("split");

/**
 * A stop's words (shares of the walk): they start coming in this `early`, as the camera comes in,
 * and go `late` before it moves on. They scramble in and out as Home's do (text-scramble.js; the
 * user, 2026-12-14: no clip — no words rising out of masks — anywhere on About): the heading at the
 * clone's timings × `scale`, its line `line` s after it, leaving at × `outScale`; the label fades
 * (`part`). Played in time once the scroll reaches them — never scrubbed half-way (the user, 2026-12-09)
 */
const WORDS = {
  early: 0.016,
  late: 0.026,
  scale: 1,
  outScale: 0.6,
  line: 0.15,
  part: { in: 0.7, out: 0.35 },
};

/**
 * The lit value's words, under the lake's label (the user, 2026-12-14: no card, no hover — the scroll
 * lights each value in turn): on to the next, the old ones scramble away, and `out` s later the new
 * name scrambles in, its line `line` s after it and its paragraph `text` s after that
 */
const VALUE_WORDS = { out: 0.2, line: 0.15, text: 0.15 };

/**
 * One stop a scroll (the design team and the manager, 2026-12-18: "the text passes quite fast… could
 * each scroll move one stop and hold the text until the next scroll?"). A gesture — a mouse wheel's
 * turn, a trackpad's flick with its tail, a swipe, a key — glides the page (Lenis) and so the camera
 * to the next stop or the one before, and holds there; whatever comes while it glides is let go.
 *
 * - A wheel gesture: wheel events with less than `gap` ms between them (or more, up to `pause`, while
 *   they keep getting smaller or are mere dust: a trackpad's tail through a stall of the page's) — or,
 *   once its glide is over, one `spike` times the size of the last few and at least `spikeMin` px (a
 *   new flick in an old one's tail); it moves once it's come `wheelMin` px (a trackpad starts with a few)
 * - A swipe moves once it's come `swipe` px
 * - The glide: `base` s and `perScreen` s a screen of scroll, `max` s at most, eased in and out
 * - Got there some other way (the scrollbar, a link): it settles on the nearest stop once the page has
 *   been still `settle` ms
 * - `near` px from a stop is at it; each stop holds `share` of the way from where it starts to where
 *   its words go (the room at the top, the last at its start) — and each value at the lake is a stop
 * - From the last stop on, the page scrolls as it always does — and holds there coming back up
 */
const STEP = {
  gap: 200,
  pause: 600,
  spike: 2.5,
  spikeMin: 12,
  wheelMin: 6,
  swipe: 18,
  base: 0.8,
  perScreen: 0.42,
  max: 2.2,
  settle: 220,
  near: 2,
  share: 0.3,
};

/** In, then out, gently: a glide from one stop to the next */
const glideEase = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Stops in a row under one label share a block: the label stays while their words take turns */
const blocks = walkStops.reduce((list, stop, index) => {
  const last = list[list.length - 1];
  if (last && stop.label && last.label === stop.label && last.place === stop.place) last.stops.push(index);
  else list.push({ label: stop.label, place: stop.place ?? "top-left", phone: stop.phone ?? "top", stops: [index] });
  return list;
}, []);

/** The still for a point of the walk (where WebGL can't run): the last stop reached */
const stillAt = (progress) => walkStops.findLast((stop) => progress >= stop.at[0] - 0.04)?.still ?? walkStops[0].still;

/** The lake's stop, where the values stand */
const VALUES = walkStops.find((stop) => stop.id === "values");

/** The last stop: its words stay to the walk's end, going up the screen with its last screen as the team comes up */
const LAST = walkStops.length - 1;

/** Where the walk holds for each stop (shares of it) — four at the lake, one for each value (STEP) */
const RESTS = walkStops.flatMap((stop, index) => {
  const [from, to] = stop.at;
  if (stop === VALUES) {
    const each = (to - WORDS.late - from) / walkValues.length;
    return walkValues.map((_, i) => from + (i + 0.5) * each);
  }
  if (index === 0 || index === LAST) return [from];
  return [from + (to - WORDS.late - from) * STEP.share];
});

/**
 * The walk a stop a gesture (STEP): wheel, touch and keys caught on their way to Lenis (window,
 * capture), the page glided by Lenis. `getTrigger` gives the walk's ScrollTrigger, which maps its
 * progress onto the page's scroll. Returns its undoing
 */
function createSteps(getTrigger) {
  const state = {
    gliding: false,
    until: 0,
    used: false,
    wheelAt: -Infinity,
    below: false,
    sizes: [],
    sum: 0,
    touch: null,
    touching: false,
    touchedAt: 0,
    pointer: false,
    settle: 0,
    previous: null,
    catching: null,
  };
  const scroller = () => window.lenis;

  /** Each stop's place on the page's scroll — null till the walk's trigger is there */
  const stops = () => {
    const trigger = getTrigger();
    if (!trigger || !scroller()) return null;
    return RESTS.map((rest) => trigger.start + rest * (trigger.end - trigger.start));
  };
  /** Where the page is going (Lenis's target: where it is, when it's still) */
  const where = () => scroller()?.targetScroll ?? window.scrollY;

  /** Still gliding — or a glide cut short (a link's scroll, the menu stopping the page) given up */
  const gliding = () => {
    if (state.gliding && performance.now() > state.until) state.gliding = false;
    return state.gliding;
  };

  /**
   * The stop a gesture `way` (1 down, −1 up) moves to from `y`, or null where the page scrolls as it
   * always does: on down from the last stop (out of the walk), on up from the first, and below the
   * last — unless this `amount` would take it back up past that stop, where it holds
   */
  function stepFor(way, y, amount) {
    const list = stops();
    if (!list) return null;
    const last = list[list.length - 1];
    if (y > last + STEP.near) return way < 0 && y - amount <= last + STEP.near ? last : null;
    if (way > 0) return list.find((at) => at > y + STEP.near) ?? null;
    return list.findLast((at) => at < y - STEP.near) ?? null;
  }

  function glide(to) {
    const lenis = scroller();
    const screens = Math.abs(to - lenis.animatedScroll) / window.innerHeight;
    const duration = Math.min(STEP.max, STEP.base + STEP.perScreen * screens);
    state.gliding = true;
    state.until = performance.now() + duration * 1000 + 250;
    clearTimeout(state.settle);
    // Locked: nothing else moves the page meanwhile. With reduced motion Lenis jumps there at once
    lenis.scrollTo(to, {
      duration,
      easing: glideEase,
      lock: true,
      force: true,
      onComplete: () => {
        state.gliding = false;
      },
    });
  }

  const absorb = (event) => {
    if (event.cancelable) event.preventDefault();
    // Lenis lets an event marked so go by
    event.lenisStopPropagation = true;
  };

  function onWheel(event) {
    const lenis = scroller();
    if (!lenis || lenis.isStopped || event.ctrlKey || !getTrigger()) return;
    if (event.target instanceof Element && event.target.closest("[data-lenis-prevent]")) return;
    const unit = event.deltaMode === 1 ? 100 / 6 : event.deltaMode === 2 ? window.innerHeight : 1;
    const dy = event.deltaY * unit;
    if (Math.abs(dy) <= Math.abs(event.deltaX * unit)) return;
    // When it happened (not when it's handled: a busy frame delivers a gesture's events late, together)
    const now = event.timeStamp;
    const size = Math.abs(dy);
    const busy = gliding();
    const before = Math.max(0, ...state.sizes);
    const latest = state.sizes[state.sizes.length - 1] ?? 0;
    const quiet = now - state.wheelAt;
    const list = stops();
    // A new gesture: after a pause — unless it's an old one's tail going on, smaller still, after a
    // stall of the page's — or a fresh flick in an old one's tail
    if (
      quiet > STEP.pause ||
      (quiet > STEP.gap && size >= latest && size >= STEP.wheelMin) ||
      (!busy && state.used && size >= STEP.spikeMin && size > before * STEP.spike)
    ) {
      // …one that starts while the page glides is spent on that glide
      state.used = busy;
      state.sum = 0;
      state.sizes = [];
      // Begun below the walk's last stop (scrolling as usual), it stops at that stop coming back up
      state.below = Boolean(list) && where() > list[list.length - 1] + STEP.near;
    }
    state.wheelAt = now;
    state.sizes.push(size);
    if (state.sizes.length > 4) state.sizes.shift();
    if (busy || state.used) return absorb(event);
    if (state.below && list && where() <= list[list.length - 1] + STEP.near) {
      state.used = true;
      return absorb(event);
    }
    const to = stepFor(Math.sign(dy), where(), size * (lenis.options.wheelMultiplier ?? 1));
    if (to === null) return;
    absorb(event);
    state.sum += dy;
    if (Math.abs(state.sum) < STEP.wheelMin) return;
    state.used = true;
    glide(to);
  }

  const KEYS = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": 1 };

  function onKey(event) {
    const lenis = scroller();
    const key = KEYS[event.key];
    if (!key || !lenis || lenis.isStopped || event.defaultPrevented || !getTrigger()) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    // Typing, a list or a slider keeps its keys; a button or a link its space
    if (target?.closest("input, textarea, select, [contenteditable], [role='slider'], [role='listbox'], dialog[open]"))
      return;
    if (event.key === " " && target?.closest("button, a, summary, [role='button'], [role='checkbox'], [role='tab']"))
      return;
    if (gliding()) return event.preventDefault();
    const way = event.key === " " && event.shiftKey ? -1 : key;
    const to = stepFor(way, where(), event.key.startsWith("Arrow") ? 40 : window.innerHeight * 0.875);
    if (to === null) return;
    event.preventDefault();
    // A key held down is one press
    if (!event.repeat) glide(to);
  }

  function onTouchStart(event) {
    state.touch = null;
    state.touching = event.touches.length > 0;
    const lenis = scroller();
    const list = stops();
    if (!lenis || lenis.isStopped || !list || event.touches.length !== 1) return;
    if (event.target instanceof Element && event.target.closest("[data-lenis-prevent]")) return;
    // Below the walk's last stop the page scrolls as it always does
    if (where() > list[list.length - 1] + STEP.near) return;
    const { clientX, clientY } = event.touches[0];
    // One that starts while the page glides is spent on that glide
    state.touch = { x: clientX, y: clientY, held: null, moved: gliding() };
  }

  function onTouchMove(event) {
    const { touch } = state;
    if (!touch) return;
    // Two fingers: the browser's zoom
    if (event.touches.length !== 1) {
      state.touch = null;
      return;
    }
    const { clientX, clientY } = event.touches[0];
    const dy = touch.y - clientY;
    const dx = touch.x - clientX;
    if (touch.held === null) {
      if (!dx && !dy) return;
      // Its first move decides: where a swipe that way wouldn't move a stop (the first stop pulled
      // down — the browser's pull to refresh —, the last pushed on, out of the walk; sideways) the
      // browser scrolls as it always does
      const way = Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy);
      touch.held = gliding() || (way !== 0 && stepFor(way, where(), Math.abs(dy)) !== null);
      if (!touch.held) {
        state.touch = null;
        return;
      }
    }
    absorb(event);
    if (touch.moved || gliding() || Math.abs(dy) < STEP.swipe || Math.abs(dy) < Math.abs(dx)) return;
    touch.moved = true;
    const to = stepFor(Math.sign(dy), where(), Math.abs(dy));
    if (to !== null) glide(to);
  }

  function onTouchEnd(event) {
    if (state.touch?.held) absorb(event);
    if (event.touches.length) return;
    state.touch = null;
    state.touching = false;
    state.touchedAt = performance.now();
    if (state.catching !== null) {
      const to = state.catching;
      state.catching = null;
      catchAt(to);
    }
  }

  // A pointer held down (the scrollbar's thumb, dragged): no settling till it's let go
  const onPointerDown = (event) => {
    if (event.pointerType === "mouse") state.pointer = true;
  };
  const onPointerUp = () => {
    if (!state.pointer) return;
    state.pointer = false;
    clearTimeout(state.settle);
    state.settle = setTimeout(settle, STEP.settle);
  };

  /** A swipe's fling carrying the page back up past the last stop: stopped, and held at that stop */
  function catchAt(to) {
    const lenis = scroller();
    // Stopping Lenis clips the page's overflow, which ends the browser's fling
    lenis.stop();
    requestAnimationFrame(() => {
      lenis.start();
      glide(to);
    });
  }

  function onScroll() {
    const lenis = scroller();
    const list = stops();
    if (!lenis || !list) return;
    const y = lenis.animatedScroll;
    const last = list[list.length - 1];
    const fling = lenis.isScrolling === "native" && (state.touching || performance.now() - state.touchedAt < 3000);
    if (!gliding() && fling && state.previous !== null && state.previous > last + STEP.near && y < last - STEP.near) {
      if (state.touching) state.catching = last;
      else catchAt(last);
    }
    state.previous = y;
    clearTimeout(state.settle);
    state.settle = setTimeout(settle, STEP.settle);
  }

  /** Still, between stops (scrolled there some other way): on to the nearest — at once if `jump` */
  function settle(jump = false) {
    const lenis = scroller();
    const list = stops();
    if (!lenis || !list || lenis.isStopped || gliding()) return;
    if (state.touching || state.pointer || (lenis.isScrolling && !jump)) {
      state.settle = setTimeout(settle, STEP.settle);
      return;
    }
    const y = lenis.animatedScroll;
    if (y > list[list.length - 1] + STEP.near || list.some((at) => Math.abs(at - y) <= STEP.near)) return;
    const nearest = list.reduce((best, at) => (Math.abs(at - y) < Math.abs(best - y) ? at : best));
    if (jump) lenis.scrollTo(nearest, { immediate: true, force: true });
    else glide(nearest);
  }

  // The page's size changed: the stops moved with it
  const onRefresh = () => {
    clearTimeout(state.settle);
    state.settle = setTimeout(() => settle(true), 60);
  };

  const active = { capture: true, passive: false };
  const passive = { capture: true, passive: true };
  window.addEventListener("wheel", onWheel, active);
  window.addEventListener("keydown", onKey, true);
  window.addEventListener("touchstart", onTouchStart, passive);
  window.addEventListener("touchmove", onTouchMove, active);
  window.addEventListener("touchend", onTouchEnd, active);
  window.addEventListener("touchcancel", onTouchEnd, active);
  window.addEventListener("pointerdown", onPointerDown, passive);
  window.addEventListener("pointerup", onPointerUp, passive);
  window.addEventListener("scroll", onScroll, { passive: true });
  ScrollTrigger.addEventListener("refresh", onRefresh);

  return () => {
    clearTimeout(state.settle);
    window.removeEventListener("wheel", onWheel, active);
    window.removeEventListener("keydown", onKey, true);
    window.removeEventListener("touchstart", onTouchStart, passive);
    window.removeEventListener("touchmove", onTouchMove, active);
    window.removeEventListener("touchend", onTouchEnd, active);
    window.removeEventListener("touchcancel", onTouchEnd, active);
    window.removeEventListener("pointerdown", onPointerDown, passive);
    window.removeEventListener("pointerup", onPointerUp, passive);
    window.removeEventListener("scroll", onScroll);
    ScrollTrigger.removeEventListener("refresh", onRefresh);
  };
}

/**
 * About's planet (docs/about-copy-deck.md, "The planet walk"), live — the page's one world
 * (src/lib/webgl/about-world.js, held behind the whole page by AboutStage): the studio room, across to
 * the table, out through the arched door, down to the lake where the four values stand in the water
 * together, then up into the universe — scrubbed by the scroll. At each stop the camera holds and the
 * words scramble in, then scramble away as it moves on. At the lake the values wait, dim: the scroll
 * lights each in turn, its name, line and paragraph under the label (VALUE_WORDS).
 *
 * Each scroll gesture glides the page one stop on or back and holds it there (STEP) — the camera
 * gliding with it on its one smooth path (about-world.js), slowing into each stop. The last stop's
 * words — who we build for — stay to the walk's end and go up the screen with its last screen, no
 * transition (the user, 2026-12-15), as the page scrolls on, the camera climbs into the stars and the
 * team comes up over them (AboutStage). Without WebGL the designer's frames stand in; with reduced
 * motion the camera cuts from stop to stop and the words are simply there.
 */
export default function AboutWalk() {
  const rootRef = useRef(null);
  const { world, failed } = useAboutWorld();
  const progressRef = useRef(0);
  const [still, setStill] = useState(walkStops[0].still);
  // The value the scroll's on at the lake (a quarter of the stop each)
  const [active, setActive] = useState(null);
  // Plays a value's name and line in, the others' out (set up with the motion, below)
  const showValueRef = useRef(null);
  const activeRef = useRef(null);
  // The values' words, under the lake's label
  const valueWordsRef = useRef(null);
  // The walk's ScrollTrigger: where each stop is on the page's scroll (STEP)
  const triggerRef = useRef(null);

  // The value the scroll is on glows, its name and line under the label
  useEffect(() => {
    activeRef.current = active;
    world.setHover(active);
    showValueRef.current?.(active);
  }, [active, world]);

  // A stop a gesture
  useEffect(() => createSteps(() => triggerRef.current), []);

  useGSAP(
    () => {
      const copies = gsap.utils.toArray("[data-copy]");
      const labels = gsap.utils.toArray("[data-label]");
      const mm = gsap.matchMedia();

      mm.add(
        { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
        (context) => {
          const { motion } = context.conditions;
          const timeline = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: rootRef.current,
              start: "top top",
              end: "bottom bottom",
              // Straight with the scroll: the page's own smoothing (Lenis) is the camera's only
              // easing, so the world and the words move in step with the page (the user, 2026-12-15)
              scrub: true,
            },
            // The world follows the walk as the timeline plays it
            onUpdate() {
              const progress = this.progress();
              progressRef.current = progress;
              world.setProgress(progress);
              setStill(stillAt(progress));
            },
          });
          triggerRef.current = timeline.scrollTrigger;
          // The walk runs 0 → 1 on the timeline, as on the scroll
          timeline.set({}, {}, 1);

          // Each stop's words and each block's label: before (waiting), in, or after (gone) — by where
          // the walk is; each change plays in time, whole, however fast the scroll goes. The words
          // scramble in and out (text-scramble.js); a label fades. Coming in, a label that's hidden
          // starts again from below (one still half there goes on from where it is, without a jump)
          const below = (targets, from) =>
            gsap.utils.toArray(targets).forEach((target) => {
              if (Number(gsap.getProperty(target, "opacity")) < 0.5) gsap.set(target, from);
            });
          const partIn = (targets, delay = 0.15) => {
            below(targets, { autoAlpha: 0, y: 16 });
            gsap.to(targets, {
              autoAlpha: 1,
              y: 0,
              duration: WORDS.part.in,
              delay,
              ease: "power2.out",
              overwrite: true,
            });
          };
          const partOut = (targets) =>
            gsap.to(targets, { autoAlpha: 0, y: -16, duration: WORDS.part.out, ease: "power2.in", overwrite: true });

          // Every scramble made here, put back (hidden) when the motion setting changes
          const scrambles = [];
          const scramble = (element) => {
            const made = createScramble(element);
            scrambles.push(made);
            return made;
          };

          // The page's door (the loading screen): the room's words wait behind it till the visitor
          // enters, or they'd have scrambled in unseen
          const door = { open: false, waiting: null };
          whenEntered().then(() => {
            door.open = true;
            door.waiting?.();
            door.waiting = null;
          });

          const players = [];
          const place = (progress) => {
            if (VALUES) {
              const [from, to] = VALUES.at;
              const into = (progress - from) / (to - WORDS.late - from);
              const at = Math.min(walkValues.length - 1, Math.max(0, Math.floor(into * walkValues.length)));
              setActive(progress >= from - WORDS.early && progress < to - WORDS.late ? walkValues[at].key : null);
            }
            players.forEach((player) => {
              const state = progress < player.from ? "before" : player.stays || progress < player.to ? "in" : "after";
              if (state === player.state) return;
              player.state = state;
              player.play(state);
            });
          };

          copies.forEach((copy) => {
            const index = Number(copy.dataset.copy);
            const [from, to] = walkStops[index].at;
            const words = copy.querySelector("[data-words]");
            const line = copy.querySelector("[data-line]");
            const first = from === 0;
            // The last stop's words stay, going up the screen with the walk's last screen
            const stays = index === LAST;
            const arrive = first ? -Infinity : from - WORDS.early;
            const leave = to - WORDS.late;
            const heading = words && scramble(words);
            const after = line && scramble(line);
            // On phones, the shade under its paragraph at the foot of the screen, with its words
            const scrim = rootRef.current.querySelector(`[data-scrim="${index}"]`);
            const shade = (state) =>
              scrim &&
              (motion
                ? gsap.to(scrim, {
                    autoAlpha: state === "in" ? 1 : 0,
                    duration: state === "in" ? 0.6 : 0.4,
                    overwrite: true,
                  })
                : gsap.set(scrim, { autoAlpha: state === "in" ? 1 : 0 }));
            if (!motion || !heading) {
              heading?.set(true);
              after?.set(true);
              if (first) shade("in");
              players.push({
                from: arrive,
                to: leave,
                stays,
                state: first ? "in" : "before",
                play: (state) => {
                  gsap.set(copy, { autoAlpha: state === "in" ? 1 : 0 });
                  shade(state);
                },
              });
              return;
            }
            gsap.set(copy, { autoAlpha: 1 });
            players.push({
              from: arrive,
              to: leave,
              stays,
              state: "before",
              play(state) {
                shade(state);
                if (state === "in") {
                  if (first && !door.open) {
                    door.waiting = () => this.state === "in" && this.play("in");
                    return;
                  }
                  // The page opens on the room's line: it waits a moment for the page
                  const delay = first && !this.played ? 0.6 : 0;
                  this.played = true;
                  heading.show({ delay, scale: WORDS.scale, onStart: () => siteSound.play("manifesto") });
                  after?.show({ delay: delay + WORDS.line, scale: WORDS.scale });
                  return;
                }
                heading.hide({ scale: WORDS.outScale });
                after?.hide({ scale: WORDS.outScale });
              },
            });
          });

          // A block's label: in with its first stop, out with its last — the last block's staying
          labels.forEach((label) => {
            const until = Number(label.dataset.until);
            const from = walkStops[Number(label.dataset.label)].at[0];
            players.push({
              from: from === 0 ? -Infinity : from - WORDS.early,
              to: walkStops[until].at[1] - WORDS.late,
              stays: until === LAST,
              state: "before",
              play: (state) =>
                motion
                  ? state === "in"
                    ? partIn(label, 0)
                    : partOut(label)
                  : gsap.set(label, { autoAlpha: state === "in" ? 1 : 0 }),
            });
          });
          labels.forEach((label) => gsap.set(label, { autoAlpha: 0, y: motion ? 16 : 0 }));

          // The values' words: one value's name, line and paragraph at a time, scrambling in under
          // the label — with the words' sound, as every heading's; on to another, the old words
          // scramble away first
          const wordsBox = valueWordsRef.current;
          const values = walkValues.map(({ key }) => {
            const copy = wordsBox.querySelector(`[data-value-copy="${key}"]`);
            return {
              key,
              parts: ["title", "line", "text"].map((part) => scramble(copy.querySelector(`[data-value-${part}]`))),
            };
          });
          const setParts = (value, shown) => value.parts.forEach((part) => part.set(shown));
          let current = null;
          let entering = null;
          showValueRef.current = (key) => {
            if (key === current) return;
            const previous = values.find((value) => value.key === current);
            const next = values.find((value) => value.key === key);
            current = key;
            entering?.kill();
            const enter = () => {
              values.forEach((value) => value !== next && setParts(value, false));
              if (!motion) {
                setParts(next, true);
                return;
              }
              const [title, line, text] = next.parts;
              title.show({ scale: WORDS.scale });
              line.show({ delay: VALUE_WORDS.line, scale: WORDS.scale });
              text.show({ delay: VALUE_WORDS.line + VALUE_WORDS.text, scale: WORDS.scale });
            };
            if (!motion || !previous) {
              if (next) enter();
              else values.forEach((value) => setParts(value, false));
              return;
            }
            previous.parts.forEach((part) => part.hide({ scale: WORDS.outScale }));
            if (next) entering = gsap.delayedCall(VALUE_WORDS.out, enter);
          };
          showValueRef.current(activeRef.current);
          place(progressRef.current);
          timeline.eventCallback("onUpdate", function update() {
            const progress = this.progress();
            progressRef.current = progress;
            world.setProgress(progress);
            setStill(stillAt(progress));
            place(progress);
          });
          return () => {
            entering?.kill();
            door.waiting = null;
            showValueRef.current = null;
            triggerRef.current = null;
            scrambles.forEach((made) => made.set(false));
          };
        },
      );
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      data-about-walk
      aria-label={`About ${siteConfig.name}`}
      className="relative h-walk text-paper"
    >
      {/*
        The words, held on the screen while the walk plays, over the page's world (AboutStage). The
        screen's small height (svh, which never changes): on a phone it ends above the address bar,
        so the words at its foot clear the sound toggle there too
      */}
      <div className="sticky top-0 h-svh overflow-hidden">
        {/* The designer's frames where WebGL can't run, the words */}
        <div className="pointer-events-none absolute inset-0">
          {failed &&
            walkStills.map(({ id, alt }) => (
              <Image
                key={id}
                src={`/images/about/walk/${id}.jpg`}
                alt={alt}
                fill
                sizes="100vw"
                className={cn(
                  "object-cover transition-opacity duration-700",
                  still === id ? "opacity-100" : "opacity-0",
                )}
              />
            ))}

          {/* On phones, a soft shade under the paragraphs at the foot of the screen (PHONE: split) */}
          {walkStops.map((stop, index) =>
            isSplit(stop.phone ?? "top") ? (
              <div
                key={`shade-${stop.id}`}
                data-scrim={index}
                className="invisible absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-void/70 to-transparent md:hidden"
              />
            ) : null,
          )}

          {blocks.map(({ label, place, phone, stops }) => {
            const titled = stops.some((index) => walkStops[index].heading);
            const split = isSplit(phone);
            return (
              <div
                key={stops[0]}
                className={cn(
                  "absolute flex flex-col gap-5 drop-shadow-lg md:max-w-4xl md:gap-6",
                  PLACES[place].box,
                  PHONE[phone],
                )}
              >
                {label && (
                  <Eyebrow
                    as={titled ? "p" : "h2"}
                    data-label={stops[0]}
                    data-until={stops[stops.length - 1]}
                    className="invisible -mb-1"
                  >
                    {label}
                  </Eyebrow>
                )}
                <div className={cn("grid", split && "max-md:flex-1")}>
                  {stops.map((index) => {
                    const stop = walkStops[index];
                    const Title = index === 0 ? "h1" : "h2";
                    return (
                      <div
                        key={stop.id}
                        data-copy={index}
                        className={cn(
                          "col-start-1 row-start-1 flex flex-col gap-5",
                          index > 0 && "invisible",
                          split && "max-md:h-full",
                        )}
                      >
                        {stop.heading ? (
                          // Wrapped as it comes (not balanced: balancing counts the scramble's glyphs, a line too many)
                          <Title className="text-h2 leading-none text-wrap">
                            {index === 0 && <span className="sr-only">About {siteConfig.name}: </span>}
                            <span data-words className="block">
                              <ScrambleText
                                lines={stop.heading}
                                accent={stop.accent}
                                accentClassName="secondary-font italic"
                              />
                            </span>
                          </Title>
                        ) : (
                          // The lake: the lit value's name, line and paragraph, one value at a time (VALUE_WORDS)
                          <ul ref={valueWordsRef} className="grid">
                            {walkValues.map(({ key, title, line, text }) => (
                              <li
                                key={key}
                                data-value-copy={key}
                                aria-current={active === key || undefined}
                                className="col-start-1 row-start-1 flex flex-col gap-4 md:gap-5"
                              >
                                <h3 data-value-title className="text-h2 leading-none text-wrap">
                                  <ScrambleText lines={[title]} />
                                </h3>
                                <div className={cn("flex flex-col gap-1.5", PLACES[place].measure)}>
                                  <p data-value-line className="text-body font-semibold text-paper">
                                    <ScrambleText lines={[line]} />
                                  </p>
                                  <p data-value-text className="text-body text-balance text-mist">
                                    <ScrambleText lines={[text]} />
                                  </p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        )}
                        {stop.line && (
                          // The paragraph, in the body size — at the foot of a phone's screen where the
                          // stop's words are split
                          <p
                            data-line
                            className={cn(
                              "text-body text-balance text-mist",
                              PLACES[place].measure,
                              split && "max-md:mt-auto",
                            )}
                          >
                            <ScrambleText lines={[stop.line]} />
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
