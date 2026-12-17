"use client";

import { createContext, use, useRef, useState } from "react";
import ParticleVolume from "@/components/ui/ParticleVolume";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/**
 * Where the gear sits behind a section marked data-shape: a part of the screen's width, its size
 * there, its turn about its upright axis (radians) — on either side it faces the section's text —
 * whether it's there at all (`presence` 0: the backdrop shows on its own), and how far it's come
 * down onto a landing's platform (`land`). On either side it's big, its middle a fifth in from the
 * screen's edge, so the edge crops it (Why custom, How we build)
 */
const PLACES = {
  center: { left: 0, width: 1, scale: 1, turn: 0, presence: 1, land: 0 },
  right: { left: 0.42, width: 0.76, scale: 1.4, turn: -0.5, presence: 1, land: 0 },
  left: { left: -0.18, width: 0.76, scale: 1.4, turn: 0.5, presence: 1, land: 0 },
  // Small in the middle, then gone once it's tucked away behind what fills it (See one in action's
  // sample dashboard) — so nothing peeks out as that scrolls on
  behind: { left: 0, width: 1, scale: 0.3, turn: 0, presence: 0, land: 0 },
  // No gear, only the backdrop: the footer, Selected work
  none: { left: 0, width: 1, scale: 0.3, turn: 0, presence: 0, land: 0 },
  // Other services: whole in the middle, a little smaller — it fits the section there — from where
  // it splits into the shapes of the section's data-split-target elements (SPLIT_RANGE, SPLIT_PLAY)
  split: { left: 0, width: 1, scale: 0.55, turn: 0, presence: 1, land: 0 },
  // A landing (every expertise hero, ExpertiseHero): turned three-quarters to face the screen's
  // right, at its landing size, standing in its room on the hero's platform and riding it away
  // (particle-volume.js, updateLanding)
  land: { left: 0, width: 1, scale: 1, turn: 0.45, presence: 1, land: 1 },
};

/**
 * How the shape lands (particle-volume.js LAND, as view.landing): in the same room as Home's What we
 * do (its LANDING) — the IGLOO clone's footer floor (`platform`) at its own size (`podium` 1), its
 * forcefield and ring of light (`room`), seen face level (`tilt` 0) through the clone's lens (`fov`
 * 30°), the floor under the shape's middle as the clone has it — and, as the hero cuts away to its
 * reel, the camera pulling away with the cut as the clone's does out of its links room (`pull`,
 * view.pull: the user, 2026-12-14). On phones (`phone`) the shape spans `phoneWidth` of the screen's
 * width, the room scaled with it — 20% more than the default 0.55 (the user, 2026-12-17: "more
 * bigger") — and stands `at` a little lower, so its ring of light clears the hero's intro line
 */
const ROOM_LANDING = {
  fov: 30,
  tilt: 0,
  podium: 1,
  platform: "floor",
  room: true,
  pull: true,
  phone: { phoneWidth: 0.66, at: 0.53 },
};

/**
 * The stage a section stands on, for one that directs the shape itself while it's on screen:
 * `take(direct, shapes)` hands it `direct(view)`, run every frame after the shape's place for the
 * scroll is worked out — it changes what it wants of the view (left, width, scale, turn, presence,
 * land, `drop`: the share of the screen's height it sits below the middle, and `shape`: one of
 * `shapes`, which are baked ahead so each change is instant) and leaves the rest; what it leaves
 * alone is the page's again the next frame. Returns how to give the shape back. `set(values)` hands
 * the view what a section drives itself, outside the places — the hero going on to its reel
 * (`footAt`, `pull`, `pullTo`). Null off a stage.
 */
const StageContext = createContext(null);

/**
 * The hero's room blending into the night above its foot as it goes (particle-volume.js view.edges,
 * as Home's What we do): fading, and blurring up to `blur` px, over the last `foot` of the screen —
 * none at its top, which is the page's
 */
export const EDGES = { head: 0, foot: 0.3, blur: 10 };
export const useStage = () => use(StageContext);

/**
 * From a side into a section with no shape (presence 0: See one in action, How it usually runs), it
 * doesn't come back to the middle: as that section scrolls in over it, it slides out past its own
 * edge of the screen — this share of the screen's width, at its size, enough to clear it — and goes
 */
const EXIT = 0.65;

/** A side place's way off the screen: further out on its own side */
const offScreen = (place) => ({ ...place, left: place.left + (place.left + place.width / 2 < 0.5 ? -EXIT : EXIT) });

/**
 * Phones: once the hero has scrolled off the screen (its foot at the screen's top), the stage is
 * switched off — nothing simulated or drawn, the canvas hidden over the night's CSS haze — till the
 * hero comes back (the user, 2026-12-17: on phones the particles aren't wanted behind the sections
 * after the hero, and drawing them there lagged)
 */
const PHONE_OFF = { start: "bottom top", end: "max" };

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

/** How the night goes black under the split section as it comes in, and back as it leaves */
const BLACKOUT = { duration: 0.6, ease: "power1.out" };

/** Whether anything comes between two see-through sections — then, for a while, it covers the backdrop */
const apart = (above, below) => below.getBoundingClientRect().top - above.getBoundingClientRect().bottom > 1;

/**
 * A page's backdrop: its hero's particle `shape` (shapes.js: the gear, the browser …) and its
 * drifting night gradient, fixed behind the whole page. Sections with a background slide over it;
 * sections marked data-shape="center" | "right" | "left" | "behind" are see-through and show it —
 * and so does the site's footer (data-shape="none": the backdrop alone, see on-backdrop in
 * globals.css). From md up the gear glides and turns to each section's place as it scrolls in,
 * fading in or out where it comes or goes (with reduced motion it jumps there) — from beside a
 * section's words into one with no shape, it slides out past its own edge instead (EXIT); phones
 * keep it centred. While only covering sections fill the screen, it pauses.
 *
 * data-shape="split" (Other services) brings it back to the middle as that section scrolls in, and
 * once the section's far enough in, parts it into the shapes of its data-split-target elements (the
 * cards' pictures) — played out on its own, not with the scroll, and back the other way when the
 * page is scrolled back above that: each particle flies to one of them, and they stay with their
 * cards as the page scrolls on. The section is black: under it the backdrop's night goes black
 * outside the cards' pictures (BLACKOUT). With reduced motion it doesn't split — the cards draw
 * their own shapes (OtherServices) on that black.
 *
 * data-shape="land" (every expertise hero, ExpertiseHero) brings it down onto a platform in Home's
 * What we do room (ROOM_LANDING, unless `landing` asks for another) — standing in the section's box
 * marked data-land-target, or in the section's own: it shrinks and turns as that section scrolls in
 * (landed from the first when it opens the page), waits in the middle while the platform comes up
 * with it, lands, and leaves with it; sections after it only fade it out, till one sends it away
 * (data-shape="none") — after that it's back, unlanded, as on any other page. With reduced motion
 * it's landed at once.
 *
 * A section can direct the shape itself (useStage): what it sets holds for the frame.
 */
export default function ParticleStage({ shape = "gear", landing = ROOM_LANDING, children }) {
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  // The hero going on to its reel (ExpertiseHero) as Home's What we do to Clients (the user,
  // 2026-12-16): the room fading and blurring into the night above the hero's foot (`edges`, `footAt`
  // — 2 when it's not on the screen: no fade) as the camera pulls away, evenly, no further than
  // `pullTo` of the clone's pull (`pull`)
  const [view] = useState(() => ({
    ...PLACES.center,
    landing,
    hidden: false,
    split: 0,
    targets: [],
    blackout: 0,
    edges: EDGES,
    headAt: -1,
    footAt: 2,
    pull: 0,
    // The room's particles' sound, as Home's What we do plays it (particle-volume.js ROOM_SOUND):
    // as loud as the hero says its room is in view (soundStrength, ExpertiseHero)
    sound: true,
    soundStrength: 0,
  }));
  const [stage] = useState(() => ({
    set(values) {
      Object.assign(view, values);
    },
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

      // The section it lands in: the platform comes up with it — with its box marked
      // data-land-target if it has one (the hero's, held while it cuts away)
      const landIndex = sections.findIndex((section) => section.dataset.shape === "land");
      const landSection = sections[landIndex];
      const landTarget = landSection?.querySelector("[data-land-target]") ?? landSection;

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

      // The split section is black (the user, 2026-12-14) but see-through, for the split: as it comes
      // in, the backdrop's night outside its cards' pictures goes black under it (view.blackout)
      if (splitSection) {
        ScrollTrigger.create({
          trigger: splitSection,
          start: "top bottom",
          end: "max",
          animation: gsap.to(view, { blackout: 1, ...BLACKOUT, paused: true }),
          toggleActions: "play none none reverse",
        });
      }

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
          compact: "(max-width: 63.99rem)",
        },
        ({ conditions }) => {
          view.landTarget = landTarget;
          // With reduced motion, or on phones, there's no split: its section shows the backdrop alone
          // and the cards draw their own shapes (OtherServices). Phones and tablets have no shape
          // beside a section's words (FeatureList stacks there): the backdrop alone
          const kind = ({ dataset: { shape } }) => {
            if (shape === "split" && (conditions.reduce || conditions.phone)) return "none";
            if ((shape === "left" || shape === "right") && conditions.compact) return "none";
            return shape;
          };
          // Past a landing the shape has gone with its platform: what comes next only fades it out,
          // up to the first section that wants it elsewhere — one that sends it away (presence 0),
          // where it's unlanded unseen, or one with a place of its own (beside its words, the split),
          // which it fades in at afresh — after that it's back as on any other page
          const sentAway = sections.findIndex(
            (section, index) => landIndex >= 0 && index > landIndex && kind(section) !== "center",
          );
          const landedUntil = sentAway < 0 ? sections.length : sentAway;
          const pastLanding = (section) => {
            const index = sections.indexOf(section);
            if (landIndex < 0 || index <= landIndex) return false;
            return index < landedUntil || (index === landedUntil && PLACES[kind(section)]?.presence === 0);
          };
          const place = (section) => {
            const at = PLACES[kind(section)] ?? PLACES.center;
            return pastLanding(section) ? { ...PLACES.land, presence: at.presence } : at;
          };
          const reset = () => Object.assign(view, PLACES.center, { split: 0, targets: [], drop: 0 });
          // With motion, the split plays once its section is far enough in — and back the other way
          // when it's scrolled back above that
          if (splitSection && !conditions.reduce && !conditions.phone) {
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
            const off = ScrollTrigger.create({
              trigger: landSection ?? sections[0],
              ...PHONE_OFF,
              onToggle: ({ isActive }) => {
                view.off = isActive;
                canvasRef.current?.classList.toggle("invisible", isActive);
              },
            });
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
            // Into a section with a place of its own rather than away, it fades in there afresh
            const back =
              sendAway &&
              PLACES[kind(sendAway)]?.presence !== 0 &&
              ScrollTrigger.create({ trigger: sendAway, start: "top center", end: "top top" });
            const landing = () => {
              const eased = !range ? 0 : conditions.reduce ? Math.round(range.progress) : ease(range.progress);
              const progress = gone?.progress > 0 ? 0 : eased;
              const fade = back && gone.progress > 0 ? back.progress : 1;
              Object.assign(view, PLACES.center, {
                presence: base.presence * fade,
                land: progress,
                turn: PLACES.land.turn * progress,
              });
              direct();
            };
            gsap.ticker.add(landing);
            return () => {
              gsap.ticker.remove(landing);
              off.kill();
              view.off = false;
              canvasRef.current?.classList.remove("invisible");
              reset();
            };
          }

          // Each section after the first, and how the gear gets there from the one before — the
          // ScrollTriggers only keep where in the scroll that happens
          const stops = sections.slice(1).map((section, index) => {
            const previous = sections[index];
            const placed = afterSplit(index + 1) ? { ...place(section), presence: 1 } : place(section);
            // Gone with its landing's platform, into a place of its own: it fades in there
            const from = pastLanding(previous) && !pastLanding(section) ? { ...placed, presence: 0 } : place(previous);
            // From a side into no shape: out past that side, whole till it's off the screen (EXIT)
            const exit = ["left", "right"].includes(kind(previous)) && placed.presence === 0;
            const to = exit ? { ...offScreen(from), presence: 0 } : placed;
            // Into a section with no shape at all (data-shape="none") after others have covered the
            // backdrop: gone the moment its top comes in, while they still fill the middle of the
            // screen — a glide would leave it in view till the end. Otherwise it glides over the
            // section's way in (with reduced motion, it jumps halfway): into the backdrop alone,
            // done by the time the section's top is halfway up — the footer's text would sit over it
            // all the way in — and by the end of the page at the latest (clamp). ("behind" glides
            // on: the gear tucks itself away behind that one.) Into the split, over SPLIT_RANGE's
            // appear → whole, before it parts. Into a landing, by the time the section's top is
            // halfway up too: shrunk and turned before its platform comes into view. Sliding out
            // (exit), over the whole way in, as the section comes up over it.
            const away = kind(section) === "none" && from.presence !== 0 && apart(previous, section);
            const split = kind(section) === "split";
            const halfway = !exit && (kind(section) === "none" || kind(section) === "land");
            const range = ScrollTrigger.create({
              trigger: section,
              start: split ? SPLIT_RANGE.appear : away || conditions.glide ? "top bottom" : "clamp(top center)",
              end: split ? SPLIT_RANGE.whole : halfway ? "clamp(top center)" : "clamp(top top)",
            });
            return { from, to, range, exit, instant: away || !conditions.glide };
          });

          // Where the gear is for a point in the scroll, the glides read at `smooth` (which trails
          // it) — worked out afresh, so however fast or far the page jumps, it lands where the
          // section wants it
          const placeAt = (scroll, smooth) => {
            let at = place(sections[0]);
            for (const { from, to, range, exit, instant } of stops) {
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
                // Coming back from a landing it was sent away from: unlanded at once, while it's unseen;
                // sliding out (exit), it stays whole till it's off the screen
                const at = (key) => {
                  if (key === "presence" && exit) return from[key];
                  if (key === "land" && from.presence === 0) return to[key];
                  return from[key] + (to[key] - from[key]) * eased;
                };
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
      {/* 100vh, not inset-0: a phone's address bar coming and going never resizes the canvas (that redrew it — a flicker) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-screen bg-night-haze">
        <div ref={canvasRef} className="absolute inset-0">
          <ParticleVolume shape={shape} view={view} surfaceRef={stageRef} className="absolute inset-0" />
        </div>
      </div>
      <StageContext value={stage}>{children}</StageContext>
    </div>
  );
}
