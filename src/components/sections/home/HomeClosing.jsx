"use client";

import Image from "next/image";
import { useRef } from "react";
import Button from "@/components/ui/Button";
import NightWorld from "@/components/ui/NightWorld";
import ScrambleText from "@/components/ui/ScrambleText";
import usePrefersReducedMotion from "@/hooks/usePrefersReducedMotion";
import { siteSound } from "@/lib/audio/site-sound";
import { createGlitch, GLITCH_SCALE } from "@/lib/glitch";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { createScramble } from "@/lib/text-scramble";
import { climbSky } from "@/lib/page-sky";

/**
 * The sentence's four pictures, in reading order — each falls onto the footer letter that names it
 * (Footer.jsx: data-tile) on its own curve: bowed `bow` px to one side at its height, turning up to
 * `turn`° on the way, leaving `start` of the way into the scroll. They split both ways (the design
 * team, 2026-12-18): the sphere and the pencil to the e and the z on the left, the browser and the
 * rocket out to the o and the last r on the right
 */
const TILES = [
  { name: "idea", label: "A brick sphere", bow: -60, turn: -12, start: 0 },
  { name: "design", label: "A pencil", bow: -90, turn: 16, start: 0.04 },
  { name: "build", label: "A browser window", bow: 120, turn: -10, start: 0.08 },
  { name: "launch", label: "A rocket", bow: 150, turn: 14, start: 0.12 },
];

/**
 * The fall (Closing → Footer slider), in shares of the scroll from the sentence in the middle of the
 * screen to the footer filling it: the words fade back to `dim` over `fade`; the pictures grow, rise
 * `lift` px out of the sentence and fall, all down by `land` — square, still, each `size` times its
 * letter's height across. The sentence and the letters scroll up together, so a picture only drops
 * on screen while it outruns the page: `ease` sends it off fast (below the sentence while that's
 * still in view, as the slider's 02 · Falling) and lets it settle as its letter comes up under it.
 */
const FALL = { fade: [0, 0.25], dim: 0.3, lift: 40, land: 0.97, size: 1.45, ease: "power2.out" };

/**
 * Once down, each glitches into its letter (src/lib/glitch.js), `stagger` ms after the one before it
 * in reading order: a frame every `frame` ms with that much of the letter in it, then the letter
 */
const GLITCH = { frame: 80, stagger: 90, mixes: [0.3, 0.55, 0.8] };

/**
 * The sentence scrambles in (text-scramble.js, fading as it comes — the user, 2026-12-14: "add my
 * text scramble animation here as well, with opacity"), the clone's timings × `scale` and the
 * manifesto cue with it, once its top is `start` down the screen; out again if scrolled back above
 */
const SCRAMBLE_IN = { start: "top 80%", scale: 1.2, outScale: 0.6 };

/** Only where the footer shows its letters (md up), and for those who don't mind motion */
const MOTION = "(min-width: 48rem) and (prefers-reduced-motion: no-preference)";

/** For those who don't mind motion */
const MOVING = "(prefers-reduced-motion: no-preference)";

const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A picture inside the sentence, the height of its line (TILES[index]) */
function Tile({ index }) {
  const { name, label } = TILES[index];
  return (
    <Image
      src={`/images/home/closing/${name}.png`}
      alt={label}
      width={160}
      height={160}
      sizes="10rem"
      className="mx-1 inline-block h-lh w-auto align-top"
    />
  );
}

/**
 * The closing call (Home chapter 06): one sentence with its four pictures inline — the sphere, the
 * pencil, the browser, the rocket — over the planet at night, and the page's one primary button. The
 * planet is live (NightWorld): the hero's land without its gate, solid blue crystals on the snow —
 * made as the page loads, behind the hero's black curtain, so it's in long before anyone scrolls to
 * it. Over it the page's one sky (page-sky.js — the user, 2026-12-15: the same stars behind every
 * section): no background of its own, its world leaving its sky out.
 *
 * It comes up after Clients as the page scrolls — no cut between them (the user, 2026-12-10: Home's
 * only cut is What we do → Clients). Past the hero the page's view has been climbing up into the
 * stars; as the call comes up it comes back down with the call's own view, out of the night onto
 * the snow (climbSky, night-world.js RISE).
 *
 * Then the page's end (Closing → Footer slider), scrubbed by the scroll: the words fade back while
 * the pictures grow, lift out of the sentence and fall, each on its own curve, onto the footer's
 * letter it stands for — the sphere on the e, the pencil on the z, the browser on the o and the
 * rocket on the last r — and land square in its cell. Down, they glitch into their letters one after another, and
 * the footer ends as it always does. From md up, without reduced motion; elsewhere the pictures
 * stay in the sentence and the footer is as ever.
 */
export default function HomeClosing() {
  const sectionRef = useRef(null);
  const wordsRef = useRef(null);
  // The sentence: its pictures are its images, in reading order
  const sentenceRef = useRef(null);
  const fallingRefs = useRef([]);
  const glitchRefs = useRef([]);
  const calm = usePrefersReducedMotion();

  useGSAP(
    () => {
      const scramble = createScramble(sentenceRef.current, { fades: true });
      const show = () =>
        calm
          ? scramble.set(true)
          : scramble.show({ scale: SCRAMBLE_IN.scale, onStart: () => siteSound.play("manifesto") });
      const hide = () => (calm ? scramble.set(false) : scramble.hide({ scale: SCRAMBLE_IN.outScale }));
      ScrollTrigger.create({
        trigger: sentenceRef.current,
        start: SCRAMBLE_IN.start,
        onEnter: show,
        onLeaveBack: hide,
      });
      return () => scramble.set(false);
    },
    { scope: sectionRef, dependencies: [calm], revertOnUpdate: true },
  );

  // The page's sky climbs up into the stars from the hero's foot, and comes back down as the call
  // comes up — none with reduced motion, as the call's view doesn't come down either
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOVING, () => {
        const hero = document.querySelector("[data-sky-climb]");
        return hero ? climbSky(hero, sectionRef.current) : undefined;
      });
    },
    { scope: sectionRef },
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION, () => {
        const letters = TILES.map(({ name }) => document.querySelector(`footer [data-tile="${name}"]`));
        const footer = letters[0]?.closest("footer");
        const inlines = [...sentenceRef.current.querySelectorAll("img")];
        if (!footer || letters.some((letter) => !letter) || inlines.length !== TILES.length) return undefined;

        const ease = gsap.parseEase(FALL.ease);
        const clamp = gsap.utils.clamp(0, 1);
        const colors = { brand: cssColor("--color-brand"), glint: cssColor("--color-glint") };
        // Down (and glitching or done), and each picture's glitch under way
        const state = { down: false, glitching: TILES.map(() => false), timers: [] };

        // The letters wait for their pictures
        letters.forEach((letter) => (letter.style.visibility = "hidden"));

        /** Where a picture lands: square on its letter, `size` times its height across (viewport px) */
        const landing = (letter) => {
          const box = letter.getBoundingClientRect();
          return { x: box.left + box.width / 2, y: box.top + box.height / 2, side: box.height * FALL.size };
        };

        // A picture down: it breaks into slices of itself and its letter, and the letter wins
        const glitch = (index) => {
          const letter = letters[index];
          const cell = letter.parentElement.getBoundingClientRect();
          const to = landing(letter);
          const glyph = letter.getBoundingClientRect();
          const canvas = glitchRefs.current[index];
          canvas.width = Math.round(cell.width * GLITCH_SCALE);
          canvas.height = Math.round(cell.height * GLITCH_SCALE);
          Object.assign(canvas.style, {
            left: `${cell.left}px`,
            top: `${cell.top}px`,
            width: `${cell.width}px`,
            height: `${cell.height}px`,
          });
          const draw = createGlitch({
            tile: fallingRefs.current[index].querySelector("img"),
            tileBox: {
              left: to.x - to.side / 2 - cell.left,
              top: to.y - to.side / 2 - cell.top,
              width: to.side,
              height: to.side,
            },
            letter,
            letterBox: {
              left: glyph.left - cell.left,
              top: glyph.top - cell.top,
              width: glyph.width,
              height: glyph.height,
            },
            cell,
            colors,
          });
          const context = canvas.getContext("2d");
          state.glitching[index] = true;
          fallingRefs.current[index].style.visibility = "hidden";
          canvas.style.visibility = "visible";
          GLITCH.mixes.forEach((mix, frame) => {
            const show = () => draw(context, mix, index * 16 + frame + 1);
            if (frame === 0) show();
            else state.timers.push(window.setTimeout(show, frame * GLITCH.frame));
          });
          state.timers.push(
            window.setTimeout(() => {
              canvas.style.visibility = "hidden";
              letter.style.visibility = "";
            }, GLITCH.mixes.length * GLITCH.frame),
          );
        };

        const land = () => {
          state.down = true;
          TILES.forEach((_, index) => {
            state.timers.push(window.setTimeout(() => glitch(index), index * GLITCH.stagger));
          });
        };

        // Back up the page: the letters hide again for their pictures to fall once more
        const lift = () => {
          state.down = false;
          state.timers.forEach((timer) => window.clearTimeout(timer));
          state.timers = [];
          state.glitching.fill(false);
          glitchRefs.current.forEach((canvas) => (canvas.style.visibility = "hidden"));
          letters.forEach((letter) => (letter.style.visibility = "hidden"));
        };

        const place = (progress) => {
          const down = progress >= FALL.land;
          if (down && !state.down) land();
          else if (!down && state.down) lift();

          const flying = progress > 0;
          wordsRef.current.style.opacity = String(
            1 - (1 - FALL.dim) * clamp((progress - FALL.fade[0]) / (FALL.fade[1] - FALL.fade[0])),
          );

          TILES.forEach((tile, index) => {
            const inline = inlines[index];
            const falling = fallingRefs.current[index];
            inline.style.visibility = flying ? "hidden" : "";
            falling.style.visibility = flying && !state.glitching[index] ? "visible" : "hidden";
            if (!flying) return;

            // From its place in the sentence — up and to its side, then down onto its letter
            const from = inline.getBoundingClientRect();
            const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
            const bend = { x: start.x + tile.bow, y: start.y - FALL.lift };
            const to = landing(letters[index]);
            const t = ease(clamp((progress - tile.start) / (FALL.land - tile.start)));
            const x = (1 - t) ** 2 * start.x + 2 * (1 - t) * t * bend.x + t ** 2 * to.x;
            const y = (1 - t) ** 2 * start.y + 2 * (1 - t) * t * bend.y + t ** 2 * to.y;
            const size = from.height + (to.side - from.height) * t;
            const box = falling.offsetWidth;
            falling.style.transform = `translate(${x - box / 2}px, ${y - box / 2}px) rotate(${Math.sin(Math.PI * t) * tile.turn}deg) scale(${size / box})`;
          });
        };

        ScrollTrigger.create({
          trigger: sectionRef.current,
          start: "top top",
          endTrigger: footer,
          end: "bottom bottom",
          onUpdate: (self) => place(self.progress),
          onRefresh: (self) => place(self.progress),
        });

        return () => {
          lift();
          letters.forEach((letter) => (letter.style.visibility = ""));
          if (wordsRef.current) wordsRef.current.style.opacity = "";
          inlines.forEach((inline) => (inline.style.visibility = ""));
          fallingRefs.current.forEach((falling) => falling && (falling.style.visibility = "hidden"));
        };
      });
    },
    { scope: sectionRef },
  );

  return (
    <>
      <section
        ref={sectionRef}
        aria-labelledby="closing-title"
        className="relative isolate flex min-h-screen items-center overflow-hidden text-paper"
      >
        <NightWorld rise sky className="-z-10" />
        <div ref={wordsRef} className="container flex flex-col items-center gap-stack py-section text-center">
          <h2 ref={sentenceRef} id="closing-title" className="text-h2 leading-tight md:text-h1">
            <ScrambleText
              lines={[
                ["Bring us an idea ", <Tile key="idea" index={0} />],
                ["We design it ", <Tile key="design" index={1} />, " build it ", <Tile key="build" index={2} />],
                ["and launch it, with intent. ", <Tile key="launch" index={3} />],
              ]}
              accent="intent."
              accentClassName="secondary-font"
            />
          </h2>
          <div data-reveal="fade">
            <Button href="/contact">Tell us about your project</Button>
          </div>
        </div>
      </section>

      {/* The falling pictures and their glitches, over the page and the footer (never in the way of a click) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden max-md:hidden">
        {TILES.map((item, index) => (
          <div
            key={item.name}
            ref={(element) => {
              fallingRefs.current[index] = element;
            }}
            className="invisible absolute top-0 left-0 size-40 will-change-transform"
          >
            <Image src={`/images/home/closing/${item.name}.png`} alt="" fill sizes="10rem" />
          </div>
        ))}
        {TILES.map((item, index) => (
          <canvas
            key={item.name}
            ref={(element) => {
              glitchRefs.current[index] = element;
            }}
            className="invisible absolute"
          />
        ))}
      </div>
    </>
  );
}
