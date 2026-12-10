"use client";

import { createContext, use, useRef, useState } from "react";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";

/**
 * Where the gear sits behind a section marked data-shape: a part of the screen's width, its size
 * there, its turn about its upright axis (radians) — on either side it faces the section's text —
 * whether it's there at all (`presence` 0: the backdrop shows on its own), and how far it's come
 * down onto a landing's platform (`land`)
 */
const PLACES = {
  center: { left: 0, width: 1, scale: 1, turn: 0, presence: 1, land: 0 },
  right: { left: 0.5, width: 0.5, scale: 1.25, turn: -0.5, presence: 1, land: 0 },
  left: { left: 0, width: 0.5, scale: 1.25, turn: 0.5, presence: 1, land: 0 },
  // Small in the middle, then gone once it's tucked away behind what fills it (See one in action's
  // sample dashboard) — so nothing peeks out as that scrolls on
  behind: { left: 0, width: 1, scale: 0.3, turn: 0, presence: 0, land: 0 },
  // No gear, only the backdrop: the footer, Selected work
  none: { left: 0, width: 1, scale: 0.3, turn: 0, presence: 0, land: 0 },
  // Other services: whole in the middle, a little smaller — it fits the section there — from where
  // it splits into the shapes of the section's data-split-target elements (SPLIT_RANGE, SPLIT_PLAY)
  split: { left: 0, width: 1, scale: 0.55, turn: 0, presence: 1, land: 0 },
  // A landing (the eCommerce page's foundation): turned three-quarters to face the screen's right,
  // it shrinks to its landing size over the section's way in, then waits in the middle while the
  // platform comes up with the section, and rides it away (particle-volume.js, updateLanding)
  land: { left: 0, width: 1, scale: 1, turn: 0.45, presence: 1, land: 1 },
};

/**
 * The stage a section stands on, for one that directs the shape itself while it's on screen:
 * `take(direct, shapes)` hands it `direct(view)`, run every frame after the shape's place for the
 * scroll is worked out — it changes what it wants of the view (left, width, scale, turn, presence,
 * land, `drop`: the share of the screen's height it sits below the middle, and `shape`: one of
 * `shapes`, which are baked ahead so each change is instant) and leaves the rest; what it leaves
 * alone is the page's again the next frame. Returns how to give the shape back. Null off a stage.
 */
const StageContext = createContext(null);
export const useStage = () => use(StageContext);

/** Seconds the gear takes to catch up with the scroll — what makes its glide soft */
const CATCH_UP = 1.2;

/**
 * The split section's way in (ScrollTrigger positions): the shape comes back to the middle as the
 * section's top rises from `appear` to `whole` — clear of what covered the screen above it by then
 * — and there it parts into its targets (SPLIT_PLAY)
 */
const SPLIT_RANGE = { appear: "top 60%", whole: "clamp(top 30%)" };

/** The split plays out on its own once triggered, not with the scroll: this long, eased so */
const SPLIT_PLAY = { duration: 2.2, ease: "power1.inOut" };

/**
 * The hero's heading (StageHeading), played before the particles: its lines rise in as the site's
 * headings do (GlobalAnimations), hold `hold` seconds, then rise away in `out` — and only then do the
 * particles gather into the shape
 */
const HEADING = { hold: 1.4, out: 0.8 };

/** Whether anything comes between two see-through sections — then, for a while, it covers the backdrop */
const apart = (above, below) => below.getBoundingClientRect().top - above.getBoundingClientRect().bottom > 1;

/**
 * A page's backdrop: its hero's particle `shape` (shapes.js: the gear, the browser …) and its
 * drifting night gradient, fixed behind the whole page. Sections with a background slide over it;
 * sections marked data-shape="center" | "right" | "left" | "behind" are see-through and show it —
 * and so does the site's footer (data-shape="none": the backdrop alone, see on-backdrop in
 * globals.css). From md up the gear glides and turns to each section's place as it scrolls in,
 * fading in or out where it comes or goes (with reduced motion it jumps there); phones keep it
 * centred. While only covering sections fill the screen, it pauses.
 *
 * data-shape="split" (Other services) brings it back to the middle as that section scrolls in, and
 * once the section's far enough in, parts it into the shapes of its data-split-target elements (the
 * cards' pictures) — played out on its own, not with the scroll, and back the other way when the
 * page is scrolled back above that: each particle flies to one of them, and they stay with their
 * cards as the page scrolls on. With
 * reduced motion it doesn't split — that section shows the backdrop alone, and the cards draw
 * their own shapes (OtherServices).
 *
 * data-shape="land" (the eCommerce page's foundation) brings it down onto a platform (the Igloo's
 * ice bricks, unless `landing` asks for another): it shrinks and turns as that section scrolls in — on phones too — waits in the middle
 * while the platform comes up with the section, lands, and leaves with it; sections after it only
 * fade it out, till one sends it away (data-shape="none") — after that it's back, unlanded, as on
 * any other page. With reduced motion it's landed at once. `landing` changes how it lands
 * (particle-volume.js LAND, as view.landing) — the eCommerce page's lands in Home's What we do room.
 *
 * A section can direct the shape itself (useStage — the eCommerce page's three problems, where it
 * turns into each one's shape on the left as the scroll goes): what it sets holds for the frame.
 *
 * A hero heading (StageHeading, data-stage-intro) goes first: it plays in the middle of the screen
 * and leaves, and the particles wait for it (view.holdIntro). With reduced motion, or when the page
 * opens further down, the shape shows straight away and the heading only reads to screen readers.
 */
export default function ParticleStage({ shape = "gear", landing = null, children }) {
  const stageRef = useRef(null);
  const [view] = useState(() => ({ ...PLACES.center, landing, hidden: false, split: 0, targets: [], holdIntro: false }));
  const [stage] = useState(() => ({
    take(direct, shapes = []) {
      view.direct = direct;
      view.shapes = [...new Set([...(view.shapes ?? []), ...shapes])];
      return () => {
        if (view.direct === direct) view.direct = null;
      };
    },
  }));

  useGSAP(
    () => {
      const heading = stageRef.current.querySelector("[data-stage-intro]");
      if (heading) {
        const lines = heading.querySelectorAll("[data-line]");
        const atTop = window.scrollY < window.innerHeight / 2;
        gsap
          .matchMedia()
          .add(
            { motion: "(prefers-reduced-motion: no-preference)", reduce: "(prefers-reduced-motion: reduce)" },
            (context) => {
              if (context.conditions.reduce || !atTop) {
                gsap.set(lines, { opacity: 0 });
                heading.setAttribute("data-animated", "");
                return;
              }
              view.holdIntro = true;
              // Split once the brand font is in, or the lines break in the wrong places
              document.fonts.ready.then(() =>
                context.add(() => {
                  const split = SplitText.create(lines, { type: "lines", mask: "lines" });
                  // A little bleed so descenders aren't cropped by the masks
                  split.masks.forEach((mask) =>
                    Object.assign(mask.style, { paddingBottom: "0.1em", marginBottom: "-0.1em" }),
                  );
                  heading.setAttribute("data-animated", "");
                  gsap
                    .timeline({ delay: 0.2, onComplete: () => (view.holdIntro = false) })
                    .from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.1, ease: "expo.out" })
                    .to(
                      split.lines,
                      { yPercent: -110, duration: HEADING.out, stagger: 0.06, ease: "expo.in" },
                      `+=${HEADING.hold}`,
                    );
                }),
              );
              return () => (view.holdIntro = false);
            },
          );
      }

      // Every see-through section on the page, in order: the stage's, then the footer
      const sections = [...document.querySelectorAll("[data-shape]")];
      const ease = gsap.parseEase("power2.inOut");

      // The section the shape splits in, and what it splits into: each target's shape and scale
      const splitSection = sections.find((section) => section.dataset.shape === "split");
      const targets = [...(splitSection?.querySelectorAll("[data-split-target]") ?? [])].map((element) => ({
        shape: element.dataset.splitTarget,
        scale: Number(element.dataset.splitScale) || 1,
        element,
      }));

      // The section it lands in: the platform comes up with it
      const landIndex = sections.findIndex((section) => section.dataset.shape === "land");
      const landSection = sections[landIndex];

      // Covered from where one see-through section leaves to where the next comes in, if others fill the gap
      sections.slice(1).forEach((section, index) => {
        const previous = sections[index];
        if (!apart(previous, section)) return;
        ScrollTrigger.create({
          trigger: previous,
          start: "bottom top",
          endTrigger: section,
          end: "top bottom",
          onToggle: ({ isActive }) => (view.hidden = isActive),
        });
      });

      // The page's own shape, level with the middle — then whatever a section directing it wants (useStage)
      const direct = () => {
        view.drop = 0;
        view.shape = shape;
        view.direct?.(view);
      };

      const mm = gsap.matchMedia();
      mm.add(
        {
          glide: "(min-width: 48rem) and (prefers-reduced-motion: no-preference)",
          jump: "(min-width: 48rem) and (prefers-reduced-motion: reduce)",
          phone: "(max-width: 47.99rem)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        ({ conditions }) => {
          view.landTarget = landSection;
          // With reduced motion there's no split: its section shows the backdrop alone
          const kind = (section) =>
            section.dataset.shape === "split" && conditions.reduce ? "none" : section.dataset.shape;
          // Past a landing the shape has gone with its platform: what comes next only fades it out,
          // up to the first section that sends it away (presence 0) — after that it's back as on any
          // other page (and Other services can split it)
          const sentAway = sections.findIndex(
            (section, index) => landIndex >= 0 && index > landIndex && PLACES[kind(section)]?.presence === 0,
          );
          const landedUntil = sentAway < 0 ? sections.length : sentAway;
          const pastLanding = (section) => {
            const index = sections.indexOf(section);
            return landIndex >= 0 && index > landIndex && index <= landedUntil;
          };
          const place = (section) => {
            const at = PLACES[kind(section)] ?? PLACES.center;
            return pastLanding(section) ? { ...PLACES.land, presence: at.presence } : at;
          };
          const reset = () => Object.assign(view, PLACES.center, { split: 0, targets: [], drop: 0 });
          // With motion, the split plays once its section is far enough in — and back the other way
          // when it's scrolled back above that
          if (splitSection && !conditions.reduce) {
            view.targets = targets;
            ScrollTrigger.create({
              trigger: splitSection,
              start: SPLIT_RANGE.whole,
              end: "max",
              animation: gsap.to(view, { split: 1, ...SPLIT_PLAY, paused: true }),
              toggleActions: "play none none reverse",
            });
          }

          // Split, the shape's in the cards: it leaves with them, so what comes next doesn't send it away
          const afterSplit = (index) => index > 0 && kind(sections[index - 1]) === "split";

          // Phones keep it centred — only the footer sends it away, while it's in view — but still
          // land it: it shrinks and turns over the landing section's way in (with reduced motion, at
          // once halfway), and its platform does the rest. Landed, it leaves with the platform: the
          // footer sends it away only once it's halfway up, by when the two have gone
          if (conditions.phone) {
            const base = { presence: 1 };
            sections
              .filter((section, index) => kind(section) === "none" && !afterSplit(index))
              .forEach((section) =>
                ScrollTrigger.create({
                  trigger: section,
                  start: landIndex >= 0 && sections.indexOf(section) > landIndex ? "top center" : "top bottom",
                  onToggle: ({ isActive }) => (base.presence = isActive ? 0 : 1),
                }),
              );
            const range =
              landSection &&
              ScrollTrigger.create({ trigger: landSection, start: "top bottom", end: "clamp(top center)" });
            // Sent away after it (hidden from that section's top halfway up, above), it's unlanded
            const sendAway = sections[landedUntil];
            const gone = sendAway && ScrollTrigger.create({ trigger: sendAway, start: "top center", end: "max" });
            const landing = () => {
              const eased = !range ? 0 : conditions.reduce ? Math.round(range.progress) : ease(range.progress);
              const progress = gone?.progress > 0 ? 0 : eased;
              Object.assign(view, PLACES.center, {
                presence: base.presence,
                land: progress,
                turn: PLACES.land.turn * progress,
              });
              direct();
            };
            gsap.ticker.add(landing);
            return () => {
              gsap.ticker.remove(landing);
              reset();
            };
          }

          // Each section after the first, and how the gear gets there from the one before — the
          // ScrollTriggers only keep where in the scroll that happens
          const stops = sections.slice(1).map((section, index) => {
            const previous = sections[index];
            const from = place(previous);
            const to = afterSplit(index + 1) ? { ...place(section), presence: 1 } : place(section);
            // Into a section with no shape at all (data-shape="none") after others have covered the
            // backdrop: gone the moment its top comes in, while they still fill the middle of the
            // screen — a glide would leave it in view till the end. Otherwise it glides over the
            // section's way in (with reduced motion, it jumps halfway): into the backdrop alone,
            // done by the time the section's top is halfway up — the footer's text would sit over it
            // all the way in — and by the end of the page at the latest (clamp). ("behind" glides
            // on: the gear tucks itself away behind that one.) Into the split, over SPLIT_RANGE's
            // appear → whole, before it parts. Into a landing, by the time the section's top is
            // halfway up too: shrunk and turned before its platform comes into view.
            const away = kind(section) === "none" && from.presence !== 0 && apart(previous, section);
            const split = kind(section) === "split";
            const halfway = kind(section) === "none" || kind(section) === "land";
            const range = ScrollTrigger.create({
              trigger: section,
              start: split ? SPLIT_RANGE.appear : away || conditions.glide ? "top bottom" : "clamp(top center)",
              end: split ? SPLIT_RANGE.whole : halfway ? "clamp(top center)" : "clamp(top top)",
            });
            return { from, to, range, instant: away || !conditions.glide };
          });

          // Where the gear is for a point in the scroll, the glides read at `smooth` (which trails
          // it) — worked out afresh, so however fast or far the page jumps, it lands where the
          // section wants it
          const placeAt = (scroll, smooth) => {
            let at = place(sections[0]);
            for (const { from, to, range, instant } of stops) {
              if (instant) {
                if (scroll < range.start) break;
                at = to;
                continue;
              }
              const length = range.end - range.start;
              const progress = length > 0 ? (smooth - range.start) / length : Number(smooth >= range.start);
              if (progress <= 0) break;
              if (progress < 1) {
                const eased = ease(progress);
                // Coming back from a landing it was sent away from: unlanded at once, while it's unseen
                const at = (key) =>
                  key === "land" && from.presence === 0 ? to[key] : from[key] + (to[key] - from[key]) * eased;
                return Object.fromEntries(Object.keys(from).map((key) => [key, at(key)]));
              }
              at = to;
            }
            return at;
          };

          // Eased at both ends, and trailing the scroll a little (CATCH_UP) so it never jerks
          let smooth = window.scrollY;
          const follow = (_time, deltaTime) => {
            const scroll = window.scrollY;
            smooth = scroll + (smooth - scroll) * Math.exp((-deltaTime / 1000) * (4 / CATCH_UP));
            if (Math.abs(smooth - scroll) < 0.5) smooth = scroll;
            Object.assign(view, placeAt(scroll, smooth));
            direct();
          };
          gsap.ticker.add(follow);
          return () => {
            gsap.ticker.remove(follow);
            reset();
          };
        },
      );
    },
    { scope: stageRef },
  );

  return (
    <div ref={stageRef} data-stage className="relative overflow-clip">
      {/* Fixed behind the whole page, taking no room: every section runs over it */}
      <div className="pointer-events-none fixed inset-0 -z-10 bg-night-haze">
        <ParticleVolume shape={shape} view={view} surfaceRef={stageRef} className="absolute inset-0" />
      </div>
      <StageContext value={stage}>{children}</StageContext>
    </div>
  );
}
